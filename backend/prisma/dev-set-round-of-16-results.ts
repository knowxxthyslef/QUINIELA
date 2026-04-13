import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const roundOf16Results = [
  { matchCode: 'R16-01', winnerTeamCode: 'MEX' },
  { matchCode: 'R16-02', winnerTeamCode: 'BRA' },
  { matchCode: 'R16-03', winnerTeamCode: 'GER' },
  { matchCode: 'R16-04', winnerTeamCode: 'ESP' },
  { matchCode: 'R16-05', winnerTeamCode: 'ARG' },
  { matchCode: 'R16-06', winnerTeamCode: 'ENG' },
  { matchCode: 'R16-07', winnerTeamCode: 'SUI' },
  { matchCode: 'R16-08', winnerTeamCode: 'MAR' },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.ROUND_OF_16 },
    select: { id: true, code: true, name: true },
  });

  if (!phase) {
    throw new Error('No existe la fase ROUND_OF_16');
  }

  for (const item of roundOf16Results) {
    const match = await prisma.knockoutMatch.findUnique({
      where: { code: item.matchCode },
      include: {
        participants: {
          include: {
            team: {
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });

    if (!match) {
      throw new Error(`No existe el partido ${item.matchCode}`);
    }

    if (match.phaseId !== phase.id) {
      throw new Error(`El partido ${item.matchCode} no pertenece a ROUND_OF_16`);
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

  console.log('\n🏁 Resultados oficiales de ROUND_OF_16 cargados');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error cargando resultados de ROUND_OF_16:', error);
    await prisma.$disconnect();
    process.exit(1);
  });