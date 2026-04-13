import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const semiMatches = [
  { code: 'SF1', name: 'Semifinal 1', sortOrder: 1, teamCodes: ['BRA', 'ESP'] },
  { code: 'SF2', name: 'Semifinal 2', sortOrder: 2, teamCodes: ['ARG', 'MAR'] },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.SEMIS },
    select: { id: true },
  });

  if (!phase) {
    throw new Error('No existe la fase SEMIS');
  }

  const existingMatches = await prisma.knockoutMatch.findMany({
    where: { phaseId: phase.id },
    select: { id: true },
  });

  const existingMatchIds = existingMatches.map((m) => m.id);

  if (existingMatchIds.length) {
    await prisma.knockoutMatchTeam.deleteMany({
      where: { matchId: { in: existingMatchIds } },
    });

    await prisma.userPhaseKnockoutPrediction.deleteMany({
      where: { matchId: { in: existingMatchIds } },
    });

    await prisma.phaseResultKnockout.deleteMany({
      where: { matchId: { in: existingMatchIds } },
    });

    await prisma.knockoutMatch.deleteMany({
      where: { phaseId: phase.id },
    });
  }

  for (const item of semiMatches) {
    const teams = await prisma.team.findMany({
      where: {
        code: { in: item.teamCodes },
        isActive: true,
      },
      select: {
        id: true,
        code: true,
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
      select: { id: true },
    });

    for (let i = 0; i < item.teamCodes.length; i++) {
      const team = teams.find((t) => t.code === item.teamCodes[i]);

      if (!team) {
        throw new Error(`No se encontró equipo ${item.teamCodes[i]} para ${item.code}`);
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

  console.log('\n🏁 SEMIS sembrado correctamente');
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error('❌ Error sembrando SEMIS:', error);
    await prisma.$disconnect();
    process.exit(1);
  });