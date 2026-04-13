import { Injectable, NotFoundException } from '@nestjs/common';
import { PhaseCode } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PhasesService } from '../phases/phases.service';

type DashboardSelectionTeam = {
  id: string;
  code: string;
  name: string;
  imagePath: string | null;
};

type DashboardSelectionKnockoutItem = {
  match: {
    id: string;
    code: string;
    name: string;
    matchDate: Date | null;
    teams: DashboardSelectionTeam[];
  };
  predictedTeam: DashboardSelectionTeam;
};

type DashboardSelectionKnockoutPhase = {
  phase: {
    id: string;
    code: PhaseCode;
    name: string;
    sortOrder: number;
  };
  matches: DashboardSelectionKnockoutItem[];
};

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly phasesService: PhasesService,
  ) {}

  async getMyScore(userId: string) {
    const [totalScore, phaseScores] = await Promise.all([
      this.prisma.userTotalScore.findUnique({
        where: { userId },
        select: {
          totalPoints: true,
          updatedAt: true,
        },
      }),
      this.prisma.userPhaseScore.findMany({
        where: { userId },
        include: {
          phase: {
            select: {
              id: true,
              code: true,
              name: true,
            },
          },
        },
        orderBy: {
          phase: {
            sortOrder: 'asc',
          },
        },
      }),
    ]);

    return {
      totalPoints: totalScore?.totalPoints ?? 0,
      updatedAt: totalScore?.updatedAt ?? null,
      phases: phaseScores.map((item) => ({
        phase: item.phase,
        points: item.points,
        calculatedAt: item.calculatedAt,
      })),
    };
  }

  async getTop10() {
    const leaderboard = await this.prisma.userTotalScore.findMany({
      orderBy: [
        { totalPoints: 'desc' },
        { updatedAt: 'asc' },
      ],
      take: 10,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    return {
      top10: leaderboard.map((item, index) => ({
        rank: index + 1,
        user: item.user,
        totalPoints: item.totalPoints,
        updatedAt: item.updatedAt,
      })),
    };
  }

  async getSummary(userId: string) {
    const currentPhase = await this.phasesService.getCurrentPhase();

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
      },
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const groupStagePhase = await this.prisma.phase.findUnique({
      where: { code: PhaseCode.GROUP_STAGE },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });

    const totalScore = await this.prisma.userTotalScore.findUnique({
      where: { userId },
      select: {
        totalPoints: true,
        updatedAt: true,
      },
    });

    let top3: any = null;
    let groupsCompleted = 0;
    let totalGroups = 0;

    if (groupStagePhase) {
      totalGroups = await this.prisma.group.count();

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
          groupPredictions: {
            select: {
              id: true,
            },
          },
        },
      });

      top3 = submission?.top3Prediction ?? null;
      groupsCompleted = submission?.groupPredictions?.length ?? 0;
    }

    const currentPhaseScore = currentPhase
      ? await this.prisma.userPhaseScore.findUnique({
          where: {
            userId_phaseId: {
              userId,
              phaseId: currentPhase.id,
            },
          },
          select: {
            points: true,
            calculatedAt: true,
          },
        })
      : null;

    return {
      user,
      currentPhase: currentPhase
        ? {
            id: currentPhase.id,
            code: currentPhase.code,
            name: currentPhase.name,
            status: currentPhase.resolvedStatus,
            submissionOpenAt: currentPhase.submissionOpenAt,
            submissionCloseAt: currentPhase.submissionCloseAt,
          }
        : null,
      score: {
        totalPoints: totalScore?.totalPoints ?? 0,
        updatedAt: totalScore?.updatedAt ?? null,
        currentPhasePoints: currentPhaseScore?.points ?? 0,
        currentPhaseCalculatedAt: currentPhaseScore?.calculatedAt ?? null,
      },
      top3,
      groups: {
        completed: groupsCompleted,
        total: totalGroups,
        isComplete: totalGroups > 0 && groupsCompleted === totalGroups,
      },
    };
  }

  async getMySelections(userId: string) {
    const groupStagePhase = await this.prisma.phase.findUnique({
      where: { code: PhaseCode.GROUP_STAGE },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });

    let top3: any = null;
    let groups: any[] = [];

    if (groupStagePhase) {
      const groupStageSubmission = await this.prisma.userPhaseSubmission.findUnique({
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
          groupPredictions: {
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
          },
        },
      });

      top3 = groupStageSubmission?.top3Prediction ?? null;

      groups =
        groupStageSubmission?.groupPredictions.map((prediction) => ({
          group: prediction.group,
          teams: [prediction.firstTeam, prediction.secondTeam],
        })) ?? [];
    }

    const knockoutPhases = await this.prisma.phase.findMany({
      where: {
        code: {
          in: [
            PhaseCode.ROUND_OF_32,
            PhaseCode.ROUND_OF_16,
            PhaseCode.QUARTERS,
            PhaseCode.SEMIS,
            PhaseCode.FINAL,
          ],
        },
      },
      select: {
        id: true,
        code: true,
        name: true,
        sortOrder: true,
      },
      orderBy: {
        sortOrder: 'asc',
      },
    });

    const knockout: DashboardSelectionKnockoutPhase[] = [];

    for (const phase of knockoutPhases) {
      const submission = await this.prisma.userPhaseSubmission.findUnique({
        where: {
          userId_phaseId: {
            userId,
            phaseId: phase.id,
          },
        },
        select: {
          id: true,
        },
      });

      if (!submission) {
        knockout.push({
          phase,
          matches: [],
        });
        continue;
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

      knockout.push({
        phase,
        matches: predictions.map((prediction) => ({
          match: {
            id: prediction.match.id,
            code: prediction.match.code,
            name: prediction.match.name,
            matchDate: prediction.match.matchDate,
            teams: prediction.match.participants.map((participant) => participant.team),
          },
          predictedTeam: prediction.predictedTeam,
        })),
      });
    }

    return {
      top3,
      groups,
      knockout,
    };
  }
}