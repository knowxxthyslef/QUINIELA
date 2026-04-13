import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const POINTS_PER_CORRECT_KNOCKOUT_PICK = 10;

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.ROUND_OF_32 },
    select: {
      id: true,
      code: true,
      name: true,
    },
  });

  if (!phase) {
    throw new Error('No existe la fase ROUND_OF_32');
  }

  const officialResults = await prisma.phaseResultKnockout.findMany({
    where: {
      phaseId: phase.id,
    },
    select: {
      matchId: true,
      winnerTeamId: true,
    },
  });

  if (!officialResults.length) {
    throw new Error('No hay resultados oficiales cargados para ROUND_OF_32');
  }

  const officialResultsMap = new Map(
    officialResults.map((result) => [result.matchId, result.winnerTeamId]),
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
        },
      },
      knockoutPredictions: {
        select: {
          matchId: true,
          predictedTeamId: true,
        },
      },
    },
  });

  console.log(`📦 Submissions encontradas: ${submissions.length}`);

  for (const submission of submissions) {
    let totalPoints = 0;

    for (const prediction of submission.knockoutPredictions) {
      const officialWinnerTeamId = officialResultsMap.get(prediction.matchId);

      if (!officialWinnerTeamId) {
        continue;
      }

      if (prediction.predictedTeamId === officialWinnerTeamId) {
        totalPoints += POINTS_PER_CORRECT_KNOCKOUT_PICK;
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
      `✅ ${submission.user.email}: ${totalPoints} puntos en ROUND_OF_32`,
    );
  }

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

  console.log('\n🏆 Puntajes de ROUND_OF_32 calculados');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error calculando scores de ROUND_OF_32:', error);
    await prisma.$disconnect();
    process.exit(1);
  });