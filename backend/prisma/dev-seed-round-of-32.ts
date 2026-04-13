import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const roundOf32Matches = [
  { code: 'R32-01', name: 'Dieciseisavos 1', sortOrder: 1, teamCodes: ['MEX', 'CRO'] },
  { code: 'R32-02', name: 'Dieciseisavos 2', sortOrder: 2, teamCodes: ['CAN', 'COL'] },
  { code: 'R32-03', name: 'Dieciseisavos 3', sortOrder: 3, teamCodes: ['BRA', 'AUT'] },
  { code: 'R32-04', name: 'Dieciseisavos 4', sortOrder: 4, teamCodes: ['USA', 'SEN'] },
  { code: 'R32-05', name: 'Dieciseisavos 5', sortOrder: 5, teamCodes: ['GER', 'URU'] },
  { code: 'R32-06', name: 'Dieciseisavos 6', sortOrder: 6, teamCodes: ['NED', 'JPN'] },
  { code: 'R32-07', name: 'Dieciseisavos 7', sortOrder: 7, teamCodes: ['BEL', 'ECU'] },
  { code: 'R32-08', name: 'Dieciseisavos 8', sortOrder: 8, teamCodes: ['ESP', 'MAR'] },
  { code: 'R32-09', name: 'Dieciseisavos 9', sortOrder: 9, teamCodes: ['FRA', 'KOR'] },
  { code: 'R32-10', name: 'Dieciseisavos 10', sortOrder: 10, teamCodes: ['ARG', 'SUI'] },
  { code: 'R32-11', name: 'Dieciseisavos 11', sortOrder: 11, teamCodes: ['POR', 'PAR'] },
  { code: 'R32-12', name: 'Dieciseisavos 12', sortOrder: 12, teamCodes: ['ENG', 'IRN'] },
  { code: 'R32-13', name: 'Dieciseisavos 13', sortOrder: 13, teamCodes: ['KOR', 'ECU'] },
  { code: 'R32-14', name: 'Dieciseisavos 14', sortOrder: 14, teamCodes: ['SUI', 'URU'] },
  { code: 'R32-15', name: 'Dieciseisavos 15', sortOrder: 15, teamCodes: ['MAR', 'AUT'] },
  { code: 'R32-16', name: 'Dieciseisavos 16', sortOrder: 16, teamCodes: ['CRO', 'JPN'] },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.ROUND_OF_32 },
    select: { id: true, code: true, name: true },
  });

  if (!phase) {
    throw new Error('No existe la fase ROUND_OF_32');
  }

  // limpia ronda anterior si ya existía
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

  for (const item of roundOf32Matches) {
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

  console.log('\n🏁 Round of 32 sembrado correctamente');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error sembrando ROUND_OF_32:', error);
    await prisma.$disconnect();
    process.exit(1);
  });