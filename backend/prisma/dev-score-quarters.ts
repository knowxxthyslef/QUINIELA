import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const POINTS_PER_CORRECT_PICK = 20;

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.QUARTERS },
    select: { id: true },
  });

  if (!phase) {
    throw new Error('No existe la fase QUARTERS');
  }

  const officialResults = await prisma.phaseResultKnockout.findMany({
    where: { phaseId: phase.id },
    select: {
      matchId: true,
      winnerTeamId: true,
    },
  });

  if (!officialResults.length) {
    throw new Error('No hay resultados oficiales cargados para QUARTERS');
  }

  const officialResultsMap = new Map(
    officialResults.map((result) => [result.matchId, result.winnerTeamId]),
  );

  const submissions = await prisma.userPhaseSubmission.findMany({
    where: { phaseId: phase.id },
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

  for (const submission of submissions) {
    let totalPoints = 0;

    for (const prediction of submission.knockoutPredictions) {
      const officialWinner = officialResultsMap.get(prediction.matchId);

      if (officialWinner && prediction.predictedTeamId === officialWinner) {
        totalPoints += POINTS_PER_CORRECT_PICK;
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

    console.log(`✅ ${submission.user.email}: ${totalPoints} puntos en QUARTERS`);
  }

  const phaseScores = await prisma.userPhaseScore.findMany({
    select: {
      userId: true,
      points: true,
    },
  });

  const totalsMap = new Map<string, number>();

  for (const score of phaseScores) {
    totalsMap.set(score.userId, (totalsMap.get(score.userId) ?? 0) + score.points);
  }

  for (const [userId, totalPoints] of totalsMap.entries()) {
    await prisma.userTotalScore.upsert({
      where: { userId },
      update: { totalPoints },
      create: { userId, totalPoints },
    });
  }

  console.log('\n🏆 Puntajes de QUARTERS calculados');
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error('❌ Error calculando scores de QUARTERS:', error);
    await prisma.$disconnect();
    process.exit(1);
  });