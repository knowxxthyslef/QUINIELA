import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const roundOf16Matches = [
  { code: 'R16-01', name: 'Octavos 1', sortOrder: 1, teamCodes: ['MEX', 'CAN'] },
  { code: 'R16-02', name: 'Octavos 2', sortOrder: 2, teamCodes: ['BRA', 'USA'] },
  { code: 'R16-03', name: 'Octavos 3', sortOrder: 3, teamCodes: ['GER', 'NED'] },
  { code: 'R16-04', name: 'Octavos 4', sortOrder: 4, teamCodes: ['BEL', 'ESP'] },
  { code: 'R16-05', name: 'Octavos 5', sortOrder: 5, teamCodes: ['FRA', 'ARG'] },
  { code: 'R16-06', name: 'Octavos 6', sortOrder: 6, teamCodes: ['POR', 'ENG'] },
  { code: 'R16-07', name: 'Octavos 7', sortOrder: 7, teamCodes: ['KOR', 'SUI'] },
  { code: 'R16-08', name: 'Octavos 8', sortOrder: 8, teamCodes: ['MAR', 'CRO'] },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.ROUND_OF_16 },
    select: { id: true, code: true, name: true },
  });

  if (!phase) {
    throw new Error('No existe la fase ROUND_OF_16');
  }

  const existingMatches = await prisma.knockoutMatch.findMany({
    where: { phaseId: phase.id },
    select: { id: true },
  });

  const existingMatchIds = existingMatches.map((m) => m.id);

  if (existingMatchIds.length) {
    await prisma.knockoutMatchTeam.deleteMany({
      where: {
        matchId: { in: existingMatchIds },
      },
    });

    await prisma.userPhaseKnockoutPrediction.deleteMany({
      where: {
        matchId: { in: existingMatchIds },
      },
    });

    await prisma.phaseResultKnockout.deleteMany({
      where: {
        matchId: { in: existingMatchIds },
      },
    });

    await prisma.knockoutMatch.deleteMany({
      where: {
        phaseId: phase.id,
      },
    });
  }

  for (const item of roundOf16Matches) {
    const teams = await prisma.team.findMany({
      where: {
        code: {
          in: item.teamCodes,
        },
        isActive: true,
      },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });

    if (teams.length !== 2) {
      throw new Error(`No se pudieron resolver los equipos de ${item.code}`);
    }

    const match = await prisma.knockoutMatch.create({
      data: {
        phaseId: phase.id,
        code: item.code,
        name: item.name,
        matchDate: null,
        sortOrder: item.sortOrder,
      },
      select: {
        id: true,
        code: true,
      },
    });

    for (let i = 0; i < item.teamCodes.length; i++) {
      const code = item.teamCodes[i];
      const team = teams.find((t) => t.code === code);

      if (!team) {
        throw new Error(`No se encontró equipo ${code} para ${item.code}`);
      }

      await prisma.knockoutMatchTeam.create({
        data: {
          matchId: match.id,
          teamId: team.id,
          sortOrder: i + 1,
        },
      });
    }

    console.log(`✅ ${item.code}: ${item.teamCodes.join(' vs ')}`);
  }

  console.log('\n🏁 ROUND_OF_16 sembrado correctamente');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error sembrando ROUND_OF_16:', error);
    await prisma.$disconnect();
    process.exit(1);
  });