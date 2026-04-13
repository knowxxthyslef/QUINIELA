import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const quarterResults = [
  { matchCode: 'QF1', winnerTeamCode: 'BRA' },
  { matchCode: 'QF2', winnerTeamCode: 'ESP' },
  { matchCode: 'QF3', winnerTeamCode: 'ARG' },
  { matchCode: 'QF4', winnerTeamCode: 'MAR' },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.QUARTERS },
    select: { id: true },
  });

  if (!phase) {
    throw new Error('No existe la fase QUARTERS');
  }

  for (const item of quarterResults) {
    const match = await prisma.knockoutMatch.findUnique({
      where: { code: item.matchCode },
      include: {
        participants: {
          include: {
            team: {
              select: { id: true, code: true },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!match) {
      throw new Error(`No existe el partido ${item.matchCode}`);
    }

    if (match.phaseId !== phase.id) {
      throw new Error(`El partido ${item.matchCode} no pertenece a QUARTERS`);
    }

    const winner = match.participants
      .map((participant) => participant.team)
      .find((team) => team.code === item.winnerTeamCode);

    if (!winner) {
      throw new Error(
        `El equipo ${item.winnerTeamCode} no participa en el partido ${item.matchCode}`,
      );
    }

    await prisma.phaseResultKnockout.upsert({
      where: {
        phaseId_matchId: {
          phaseId: phase.id,
          matchId: match.id,
        },
      },
      update: {
        winnerTeamId: winner.id,
        publishedAt: new Date(),
      },
      create: {
        phaseId: phase.id,
        matchId: match.id,
        winnerTeamId: winner.id,
        publishedAt: new Date(),
      },
    });

    console.log(`✅ ${item.matchCode}: ganador ${winner.code}`);
  }

  console.log('\n🏁 Resultados oficiales de QUARTERS cargados');
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error('❌ Error cargando resultados de QUARTERS:', error);
    await prisma.$disconnect();
    process.exit(1);
  });