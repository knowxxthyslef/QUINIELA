import { Injectable } from '@nestjs/common';
import { Phase, PhaseStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type CurrentPhaseResponse = Phase & {
  resolvedStatus: PhaseStatus;
};

@Injectable()
export class PhasesService {
  constructor(private readonly prisma: PrismaService) {}

  async getCurrentPhase(): Promise<CurrentPhaseResponse | null> {
    const now = new Date();

    const activePhase = await this.prisma.phase.findFirst({
      where: {
        submissionOpenAt: { lte: now },
        submissionCloseAt: { gte: now },
      },
      orderBy: {
        sortOrder: 'asc',
      },
    });

    if (activePhase) {
      return {
        ...activePhase,
        resolvedStatus: PhaseStatus.OPEN,
      };
    }

    const lastPhase = await this.prisma.phase.findFirst({
      where: {
        submissionCloseAt: { lt: now },
      },
      orderBy: {
        sortOrder: 'desc',
      },
    });

    if (lastPhase) {
      return {
        ...lastPhase,
        resolvedStatus: PhaseStatus.CLOSED,
      };
    }

    const nextPhase = await this.prisma.phase.findFirst({
      where: {
        submissionOpenAt: { gt: now },
      },
      orderBy: {
        sortOrder: 'asc',
      },
    });

    if (nextPhase) {
      return {
        ...nextPhase,
        resolvedStatus: PhaseStatus.DRAFT,
      };
    }

    return null;
  }
}
