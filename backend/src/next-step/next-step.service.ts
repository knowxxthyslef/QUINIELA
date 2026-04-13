import { Injectable } from '@nestjs/common';
import { PhaseCode, PhaseStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PhasesService } from '../phases/phases.service';

export type AppNextStep = 'TOP3' | 'GROUPS' | 'KNOCKOUT' | 'DASHBOARD';

@Injectable()
export class NextStepService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly phasesService: PhasesService,
  ) {}

  async resolve(userId: string) {
    const currentPhase = await this.phasesService.getCurrentPhase();

    if (!currentPhase) {
      return {
        nextStep: 'DASHBOARD' as AppNextStep,
        currentPhase: null,
        phaseClosesAt: null,
        phaseStatus: null,
      };
    }

    const phaseId = currentPhase.id;
    const phaseCode = currentPhase.code;
    const phaseStatus = currentPhase.resolvedStatus;
    const phaseClosesAt = currentPhase.submissionCloseAt;

    if (phaseCode === PhaseCode.GROUP_STAGE) {
      const submission = await this.prisma.userPhaseSubmission.findUnique({
        where: {
          userId_phaseId: {
            userId,
            phaseId,
          },
        },
        include: {
          top3Prediction: true,
          groupPredictions: true,
        },
      });

      const hasTop3 = !!submission?.top3Prediction;
      const totalGroups = await this.prisma.group.count();
      const hasGroups = (submission?.groupPredictions?.length ?? 0) === totalGroups;

      let nextStep: AppNextStep = 'DASHBOARD';

      if (!hasTop3) {
        nextStep = 'TOP3';
      } else if (!hasGroups) {
        nextStep = 'GROUPS';
      }

      return {
        nextStep,
        currentPhase: phaseCode,
        phaseClosesAt,
        phaseStatus,
      };
    }

    if (
      phaseCode === PhaseCode.ROUND_OF_32 ||
      phaseCode === PhaseCode.ROUND_OF_16 ||
      phaseCode === PhaseCode.QUARTERS ||
      phaseCode === PhaseCode.SEMIS ||
      phaseCode === PhaseCode.FINAL
    ) {
      const submission = await this.prisma.userPhaseSubmission.findUnique({
        where: {
          userId_phaseId: {
            userId,
            phaseId,
          },
        },
        include: {
          knockoutPredictions: true,
        },
      });

      const totalMatches = await this.prisma.knockoutMatch.count({
        where: { phaseId },
      });
      const hasKnockoutPicks =
        (submission?.knockoutPredictions?.length ?? 0) === totalMatches;

      const isOpen = phaseStatus === PhaseStatus.OPEN;

      let nextStep: AppNextStep = 'DASHBOARD';

      if (isOpen && !hasKnockoutPicks) {
        nextStep = 'KNOCKOUT';
      }

      return {
        nextStep,
        currentPhase: phaseCode,
        phaseClosesAt,
        phaseStatus,
      };
    }

    return {
      nextStep: 'DASHBOARD' as AppNextStep,
      currentPhase: phaseCode,
      phaseClosesAt,
      phaseStatus,
    };
  }
}