import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const roundOf32Results = [
  { matchCode: 'R32-01', winnerTeamCode: 'MEX' },
  { matchCode: 'R32-02', winnerTeamCode: 'CAN' },
  { matchCode: 'R32-03', winnerTeamCode: 'BRA' },
  { matchCode: 'R32-04', winnerTeamCode: 'USA' },
  { matchCode: 'R32-05', winnerTeamCode: 'GER' },
  { matchCode: 'R32-06', winnerTeamCode: 'NED' },
  { matchCode: 'R32-07', winnerTeamCode: 'BEL' },
  { matchCode: 'R32-08', winnerTeamCode: 'ESP' },
  { matchCode: 'R32-09', winnerTeamCode: 'FRA' },
  { matchCode: 'R32-10', winnerTeamCode: 'ARG' },
  { matchCode: 'R32-11', winnerTeamCode: 'POR' },
  { matchCode: 'R32-12', winnerTeamCode: 'ENG' },
  { matchCode: 'R32-13', winnerTeamCode: 'KOR' },
  { matchCode: 'R32-14', winnerTeamCode: 'SUI' },
  { matchCode: 'R32-15', winnerTeamCode: 'MAR' },
  { matchCode: 'R32-16', winnerTeamCode: 'CRO' },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.ROUND_OF_32 },
    select: { id: true, code: true, name: true },
  });

  if (!phase) {
    throw new Error('No existe la fase ROUND_OF_32');
  }

  for (const item of roundOf32Results) {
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
      throw new Error(`El partido ${item.matchCode} no pertenece a ROUND_OF_32`);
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

  console.log('\n🏁 Resultados oficiales de ROUND_OF_32 cargados');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error cargando resultados de ROUND_OF_32:', error);
    await prisma.$disconnect();
    process.exit(1);
  });