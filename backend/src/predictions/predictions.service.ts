import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PhaseCode,
  PhaseStatus,
  SubmissionStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PhasesService } from '../phases/phases.service';
import { SaveTop3Dto } from './dto/save-top3.dto';
import { SaveGroupPredictionsDto } from './dto/save-group-predictions.dto';
import { SaveKnockoutPredictionsDto } from './dto/save-knockout-predictions.dto';

@Injectable()
export class PredictionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly phasesService: PhasesService,
  ) {}

  async saveTop3(userId: string, dto: SaveTop3Dto) {
    const { championTeamId, runnerUpTeamId, thirdPlaceTeamId } = dto;

    const uniqueIds = new Set([championTeamId, runnerUpTeamId, thirdPlaceTeamId]);

    if (uniqueIds.size !== 3) {
      throw new BadRequestException('No puedes repetir equipos en el top 3');
    }

    const currentPhase = await this.phasesService.getCurrentPhase();

    if (!currentPhase || currentPhase.code !== PhaseCode.GROUP_STAGE) {
      throw new ForbiddenException(
        'El top 3 solo se puede capturar durante la fase de grupos',
      );
    }

    if (currentPhase.resolvedStatus !== PhaseStatus.OPEN) {
      throw new ForbiddenException('La fase actual no está abierta para captura');
    }

    const teams = await this.prisma.team.findMany({
      where: {
        id: {
          in: [championTeamId, runnerUpTeamId, thirdPlaceTeamId],
        },
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (teams.length !== 3) {
      throw new NotFoundException('Uno o más equipos no son válidos');
    }

    const submission = await this.prisma.userPhaseSubmission.upsert({
      where: {
        userId_phaseId: {
          userId,
          phaseId: currentPhase.id,
        },
      },
      update: {
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
      create: {
        userId,
        phaseId: currentPhase.id,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
    });

    const top3 = await this.prisma.userPhaseTop3Prediction.upsert({
      where: {
        submissionId: submission.id,
      },
      update: {
        championTeamId,
        runnerUpTeamId,
        thirdPlaceTeamId,
      },
      create: {
        submissionId: submission.id,
        championTeamId,
        runnerUpTeamId,
        thirdPlaceTeamId,
      },
      include: {
        championTeam: {
          select: { id: true, code: true, name: true, imagePath: true },
        },
        runnerUpTeam: {
          select: { id: true, code: true, name: true, imagePath: true },
        },
        thirdPlaceTeam: {
          select: { id: true, code: true, name: true, imagePath: true },
        },
      },
    });

    return {
      message: 'Top 3 guardado correctamente',
      submissionId: submission.id,
      top3,
    };
  }

  async saveGroupPredictions(userId: string, dto: SaveGroupPredictionsDto) {
    const currentPhase = await this.phasesService.getCurrentPhase();

    if (!currentPhase || currentPhase.code !== PhaseCode.GROUP_STAGE) {
        throw new ForbiddenException(
        'Los clasificados solo se pueden capturar durante la fase de grupos',
        );
    }

    if (currentPhase.resolvedStatus !== PhaseStatus.OPEN) {
        throw new ForbiddenException('La fase actual no está abierta para captura');
    }

    const totalGroups = await this.prisma.group.count();

    if (dto.predictions.length > totalGroups) {
        throw new BadRequestException('Se enviaron más grupos de los permitidos');
    }

    const groupIds = dto.predictions.map((p) => p.groupId);
    const uniqueGroupIds = new Set(groupIds);

    if (uniqueGroupIds.size !== groupIds.length) {
        throw new BadRequestException('No puedes repetir grupos en la misma solicitud');
    }

    for (const prediction of dto.predictions) {
        if (prediction.teamIds.length !== 2) {
            throw new BadRequestException(
            'Debes seleccionar exactamente 2 equipos por grupo',
            );
        }

        const uniqueTeamIds = new Set(prediction.teamIds);

        if (uniqueTeamIds.size !== 2) {
            throw new BadRequestException(
            'No puedes repetir equipos dentro del mismo grupo',
            );
        }
    }

    const groups = await this.prisma.group.findMany({
        where: {
        id: {
            in: [...uniqueGroupIds],
        },
        },
        include: {
        teams: {
            include: {
            team: {
                select: {
                id: true,
                code: true,
                name: true,
                imagePath: true,
                groupCode: true,
                isActive: true,
                },
            },
            },
        },
        },
    });

    if (groups.length !== uniqueGroupIds.size) {
        throw new NotFoundException('Uno o más grupos no son válidos');
    }

    const groupsMap = new Map(groups.map((group) => [group.id, group]));

    for (const prediction of dto.predictions) {
        const group = groupsMap.get(prediction.groupId);

        if (!group) {
        throw new NotFoundException(`Grupo no válido: ${prediction.groupId}`);
        }

        const validTeamIds = group.teams
        .map((groupTeam) => groupTeam.team)
        .filter((team) => team.isActive)
        .map((team) => team.id);

      const allTeamsAreValid = prediction.teamIds.every((teamId) =>
        validTeamIds.includes(teamId),
      );

      if (!allTeamsAreValid) {
        throw new BadRequestException(
          `Los equipos seleccionados no pertenecen al grupo ${group.code}`,
        );
      }

    }

    // Aquí va la validación de TOP3
    const submissionWithTop3 = await this.prisma.userPhaseSubmission.findUnique({
        where: {
        userId_phaseId: {
            userId,
            phaseId: currentPhase.id,
        },
        },
        include: {
        top3Prediction: true,
        },
    });

    if (!submissionWithTop3?.top3Prediction) {
        throw new BadRequestException(
        'Debes guardar tu top 3 antes de seleccionar clasificados por grupo',
        );
    }

    const submission = await this.prisma.userPhaseSubmission.upsert({
        where: {
        userId_phaseId: {
            userId,
            phaseId: currentPhase.id,
        },
        },
        update: {
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
        },
        create: {
        userId,
        phaseId: currentPhase.id,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
        },
    });

    await this.prisma.$transaction(
    dto.predictions.map((prediction) => {
        const [teamA, teamB] = [...prediction.teamIds].sort();

        return this.prisma.userPhaseGroupPrediction.upsert({
        where: {
            submissionId_groupId: {
            submissionId: submission.id,
            groupId: prediction.groupId,
            },
        },
        update: {
            firstTeamId: teamA,
            secondTeamId: teamB,
        },
        create: {
            submissionId: submission.id,
            groupId: prediction.groupId,
            firstTeamId: teamA,
            secondTeamId: teamB,
        },
        });
    }),
    );

    const savedPredictions = await this.prisma.userPhaseGroupPrediction.findMany({
        where: {
        submissionId: submission.id,
        },
        include: {
        group: {
            select: {
            id: true,
            code: true,
            name: true,
            },
        },
        firstTeam: {
            select: {
            id: true,
            code: true,
            name: true,
            imagePath: true,
            },
        },
        secondTeam: {
            select: {
            id: true,
            code: true,
            name: true,
            imagePath: true,
            },
        },
        },
        orderBy: {
        group: {
            code: 'asc',
        },
        },
    });

    const isComplete = savedPredictions.length === totalGroups;

    return {
    message: isComplete
        ? 'Clasificados de grupos guardados correctamente'
        : 'Selección parcial de grupos guardada correctamente',
    submissionId: submission.id,
    isComplete,
    totalGroups,
    completedGroups: savedPredictions.length,
    predictions: savedPredictions.map((prediction) => ({
        group: prediction.group,
        teams: [prediction.firstTeam, prediction.secondTeam],
    })),
    };
    }

  async getMyGroupPredictions(userId: string) {
    const groupStagePhase = await this.prisma.phase.findUnique({
      where: {
        code: PhaseCode.GROUP_STAGE,
      },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });

    if (!groupStagePhase) {
      throw new NotFoundException('No existe la fase de grupos');
    }

    const submission = await this.prisma.userPhaseSubmission.findUnique({
      where: {
        userId_phaseId: {
          userId,
          phaseId: groupStagePhase.id,
        },
      },
      select: {
        id: true,
      },
    });

    if (!submission) {
      return {
        submissionId: null,
        totalGroups: await this.prisma.group.count(),
        completedGroups: 0,
        predictions: [],
      };
    }

    const predictions = await this.prisma.userPhaseGroupPrediction.findMany({
      where: {
        submissionId: submission.id,
      },
      include: {
        group: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        firstTeam: {
          select: {
            id: true,
            code: true,
            name: true,
            imagePath: true,
          },
        },
        secondTeam: {
          select: {
            id: true,
            code: true,
            name: true,
            imagePath: true,
          },
        },
      },
      orderBy: {
        group: {
          code: 'asc',
        },
      },
    });

    return {
      submissionId: submission.id,
      totalGroups: await this.prisma.group.count(),
      completedGroups: predictions.length,
      predictions: predictions.map((prediction) => ({
        group: prediction.group,
        teams: [prediction.firstTeam, prediction.secondTeam],
      })),
    };
  }

  async getMyTop3(userId: string) {
    const groupStagePhase = await this.prisma.phase.findUnique({
        where: {
        code: PhaseCode.GROUP_STAGE,
        },
        select: {
        id: true,
        code: true,
        name: true,
        },
    });

    if (!groupStagePhase) {
        throw new NotFoundException('No existe la fase de grupos');
    }

    const submission = await this.prisma.userPhaseSubmission.findUnique({
        where: {
        userId_phaseId: {
            userId,
            phaseId: groupStagePhase.id,
        },
        },
        include: {
        top3Prediction: {
            include: {
            championTeam: {
                select: {
                id: true,
                code: true,
                name: true,
                imagePath: true,
                },
            },
            runnerUpTeam: {
                select: {
                id: true,
                code: true,
                name: true,
                imagePath: true,
                },
            },
            thirdPlaceTeam: {
                select: {
                id: true,
                code: true,
                name: true,
                imagePath: true,
                },
            },
            },
        },
        },
    });

    return {
        submissionId: submission?.id ?? null,
        top3: submission?.top3Prediction ?? null,
    };
    }

  async saveKnockoutPredictions(
    userId: string,
    dto: SaveKnockoutPredictionsDto,
  ) {
    const currentPhase = await this.phasesService.getCurrentPhase();

    if (
      !currentPhase ||
      (currentPhase.code !== PhaseCode.ROUND_OF_32 &&
        currentPhase.code !== PhaseCode.ROUND_OF_16 &&
        currentPhase.code !== PhaseCode.QUARTERS &&
        currentPhase.code !== PhaseCode.SEMIS &&
        currentPhase.code !== PhaseCode.FINAL)
    ) {
      throw new ForbiddenException(
        'Las predicciones knockout solo se pueden capturar en fases eliminatorias',
      );
    }

    if (currentPhase.resolvedStatus !== PhaseStatus.OPEN) {
      throw new ForbiddenException('La fase actual no está abierta para captura');
    }

    const matchIds = dto.predictions.map((p) => p.matchId);
    const uniqueMatchIds = new Set(matchIds);

    if (uniqueMatchIds.size !== matchIds.length) {
      throw new BadRequestException('No puedes repetir partidos en la misma solicitud');
    }

    const matches = await this.prisma.knockoutMatch.findMany({
      where: {
        id: {
          in: Array.from(uniqueMatchIds),
        },
        phaseId: currentPhase.id,
      },
      include: {
        participants: {
          include: {
            team: {
              select: {
                id: true,
                code: true,
                name: true,
                imagePath: true,
                isActive: true,
              },
            },
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });

    if (matches.length !== uniqueMatchIds.size) {
      throw new NotFoundException(
        'Uno o más partidos no son válidos para la fase actual',
      );
    }

    const matchesMap = new Map(matches.map((match) => [match.id, match]));

    for (const prediction of dto.predictions) {
      const match = matchesMap.get(prediction.matchId);

      if (!match) {
        throw new NotFoundException(`Partido no válido: ${prediction.matchId}`);
      }

      const validTeamIds = match.participants
        .map((participant) => participant.team)
        .filter((team) => team.isActive)
        .map((team) => team.id);

      if (!validTeamIds.includes(prediction.predictedTeamId)) {
        throw new BadRequestException(
          `El equipo seleccionado no participa en el partido ${match.code}`,
        );
      }
    }

    const submission = await this.prisma.userPhaseSubmission.upsert({
      where: {
        userId_phaseId: {
          userId,
          phaseId: currentPhase.id,
        },
      },
      update: {
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
      create: {
        userId,
        phaseId: currentPhase.id,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
    });

    await this.prisma.$transaction(
      dto.predictions.map((prediction) =>
        this.prisma.userPhaseKnockoutPrediction.upsert({
          where: {
            submissionId_matchId: {
              submissionId: submission.id,
              matchId: prediction.matchId,
            },
          },
          update: {
            predictedTeamId: prediction.predictedTeamId,
          },
          create: {
            submissionId: submission.id,
            matchId: prediction.matchId,
            predictedTeamId: prediction.predictedTeamId,
          },
        }),
      ),
    );

    const savedPredictions = await this.prisma.userPhaseKnockoutPrediction.findMany({
      where: {
        submissionId: submission.id,
      },
      include: {
        match: {
          include: {
            participants: {
              include: {
                team: {
                  select: {
                    id: true,
                    code: true,
                    name: true,
                    imagePath: true,
                  },
                },
              },
              orderBy: {
                sortOrder: 'asc',
              },
            },
          },
        },
        predictedTeam: {
          select: {
            id: true,
            code: true,
            name: true,
            imagePath: true,
          },
        },
      },
      orderBy: {
        match: {
          sortOrder: 'asc',
        },
      },
    });

    const totalMatches = await this.prisma.knockoutMatch.count({
      where: {
        phaseId: currentPhase.id,
      },
    });

    return {
      message: 'Predicciones knockout guardadas correctamente',
      submissionId: submission.id,
      isComplete: savedPredictions.length === totalMatches,
      totalMatches,
      completedMatches: savedPredictions.length,
      predictions: savedPredictions.map((prediction) => ({
        match: {
          id: prediction.match.id,
          code: prediction.match.code,
          name: prediction.match.name,
          matchDate: prediction.match.matchDate,
          teams: prediction.match.participants.map((participant) => participant.team),
        },
        predictedTeam: prediction.predictedTeam,
      })),
    };
  }

  async getMyKnockoutPredictions(userId: string) {
    const currentPhase = await this.phasesService.getCurrentPhase();

    if (
      !currentPhase ||
      (currentPhase.code !== PhaseCode.ROUND_OF_32 &&
        currentPhase.code !== PhaseCode.ROUND_OF_16 &&
        currentPhase.code !== PhaseCode.QUARTERS &&
        currentPhase.code !== PhaseCode.SEMIS &&
        currentPhase.code !== PhaseCode.FINAL)
    ) {
      return {
        currentPhase: null,
        submissionId: null,
        totalMatches: 0,
        completedMatches: 0,
        predictions: [],
      };
    }

    const submission = await this.prisma.userPhaseSubmission.findUnique({
      where: {
        userId_phaseId: {
          userId,
          phaseId: currentPhase.id,
        },
      },
      select: {
        id: true,
      },
    });

    const totalMatches = await this.prisma.knockoutMatch.count({
      where: {
        phaseId: currentPhase.id,
      },
    });

    if (!submission) {
      const matches = await this.prisma.knockoutMatch.findMany({
        where: {
          phaseId: currentPhase.id,
        },
        include: {
          participants: {
            include: {
              team: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  imagePath: true,
                },
              },
            },
            orderBy: {
              sortOrder: 'asc',
            },
          },
        },
        orderBy: {
          sortOrder: 'asc',
        },
      });

      return {
        currentPhase: {
          id: currentPhase.id,
          code: currentPhase.code,
          name: currentPhase.name,
          status: currentPhase.resolvedStatus,
        },
        submissionId: null,
        totalMatches,
        completedMatches: 0,
        predictions: matches.map((match) => ({
          match: {
            id: match.id,
            code: match.code,
            name: match.name,
            matchDate: match.matchDate,
            teams: match.participants.map((participant) => participant.team),
          },
          predictedTeam: null,
        })),
      };
    }

    const predictions = await this.prisma.userPhaseKnockoutPrediction.findMany({
      where: {
        submissionId: submission.id,
      },
      include: {
        match: {
          include: {
            participants: {
              include: {
                team: {
                  select: {
                    id: true,
                    code: true,
                    name: true,
                    imagePath: true,
                  },
                },
              },
              orderBy: {
                sortOrder: 'asc',
              },
            },
          },
        },
        predictedTeam: {
          select: {
            id: true,
            code: true,
            name: true,
            imagePath: true,
          },
        },
      },
      orderBy: {
        match: {
          sortOrder: 'asc',
        },
      },
    });

    return {
      currentPhase: {
        id: currentPhase.id,
        code: currentPhase.code,
        name: currentPhase.name,
        status: currentPhase.resolvedStatus,
      },
      submissionId: submission.id,
      totalMatches,
      completedMatches: predictions.length,
      predictions: predictions.map((prediction) => ({
        match: {
          id: prediction.match.id,
          code: prediction.match.code,
          name: prediction.match.name,
          matchDate: prediction.match.matchDate,
          teams: prediction.match.participants.map((participant) => participant.team),
        },
        predictedTeam: prediction.predictedTeam,
      })),
    };
  }
}