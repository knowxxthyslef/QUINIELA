import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const POINTS_PER_CORRECT_GROUP_TEAM = 5;

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.GROUP_STAGE },
    select: {
      id: true,
      code: true,
      name: true,
    },
  });

  if (!phase) {
    throw new Error('No existe la fase GROUP_STAGE');
  }

  const officialResults = await prisma.phaseResultGroup.findMany({
    where: {
      phaseId: phase.id,
    },
    select: {
      groupId: true,
      firstTeamId: true,
      secondTeamId: true,
    },
  });

  if (!officialResults.length) {
    throw new Error(
      'No hay resultados oficiales cargados para la fase de grupos',
    );
  }

  const officialResultsMap = new Map(
    officialResults.map((result) => [
      result.groupId,
      new Set([result.firstTeamId, result.secondTeamId]),
    ]),
  );

  const submissions = await prisma.userPhaseSubmission.findMany({
    where: {
      phaseId: phase.id,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
        },
      },
      groupPredictions: {
        select: {
          groupId: true,
          firstTeamId: true,
          secondTeamId: true,
        },
      },
    },
  });

  console.log(`📦 Submissions encontradas: ${submissions.length}`);

  for (const submission of submissions) {
    let totalPoints = 0;

    for (const prediction of submission.groupPredictions) {
      const officialSet = officialResultsMap.get(prediction.groupId);

      if (!officialSet) {
        continue;
      }

      if (officialSet.has(prediction.firstTeamId)) {
        totalPoints += POINTS_PER_CORRECT_GROUP_TEAM;
      }

      if (officialSet.has(prediction.secondTeamId)) {
        totalPoints += POINTS_PER_CORRECT_GROUP_TEAM;
      }
    }

    await prisma.userPhaseScore.upsert({
      where: {
        userId_phaseId: {
          userId: submission.userId,
          phaseId: phase.id,
        },
      },
      update: {
        points: totalPoints,
        calculatedAt: new Date(),
      },
      create: {
        userId: submission.userId,
        phaseId: phase.id,
        points: totalPoints,
        calculatedAt: new Date(),
      },
    });

    console.log(
      `✅ ${submission.user.email}: ${totalPoints} puntos en GROUP_STAGE`,
    );
  }

  // Recalcular totales de todos los usuarios con score
  const phaseScores = await prisma.userPhaseScore.findMany({
    select: {
      userId: true,
      points: true,
    },
  });

  const totalsMap = new Map<string, number>();

  for (const score of phaseScores) {
    totalsMap.set(
      score.userId,
      (totalsMap.get(score.userId) ?? 0) + score.points,
    );
  }

  for (const [userId, totalPoints] of totalsMap.entries()) {
    await prisma.userTotalScore.upsert({
      where: { userId },
      update: {
        totalPoints,
      },
      create: {
        userId,
        totalPoints,
      },
    });
  }

  console.log('\n🏆 Puntajes de fase de grupos calculados');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error calculando scores de grupos:', error);
    await prisma.$disconnect();
    process.exit(1);
  });