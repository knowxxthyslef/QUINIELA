import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const quarterMatches = [
  {
    code: 'QF1',
    name: 'Cuartos de final 1',
    sortOrder: 1,
    matchDate: new Date('2026-06-25T18:00:00Z'),
    teamCodes: ['MEX', 'CAN'],
  },
  {
    code: 'QF2',
    name: 'Cuartos de final 2',
    sortOrder: 2,
    matchDate: new Date('2026-06-25T21:00:00Z'),
    teamCodes: ['BRA', 'USA'],
  },
  {
    code: 'QF3',
    name: 'Cuartos de final 3',
    sortOrder: 3,
    matchDate: new Date('2026-06-26T18:00:00Z'),
    teamCodes: ['GER', 'NED'],
  },
  {
    code: 'QF4',
    name: 'Cuartos de final 4',
    sortOrder: 4,
    matchDate: new Date('2026-06-26T21:00:00Z'),
    teamCodes: ['ESP', 'ARG'],
  },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.QUARTERS },
    select: { id: true, code: true, name: true },
  });

  if (!phase) {
    throw new Error('No existe la fase QUARTERS');
  }

  for (const item of quarterMatches) {
    const teams = await prisma.team.findMany({
      where: {
        code: { in: item.teamCodes },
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

    const match = await prisma.knockoutMatch.upsert({
      where: { code: item.code },
      update: {
        phaseId: phase.id,
        name: item.name,
        matchDate: item.matchDate,
        sortOrder: item.sortOrder,
      },
      create: {
        phaseId: phase.id,
        code: item.code,
        name: item.name,
        matchDate: item.matchDate,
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

      await prisma.knockoutMatchTeam.upsert({
        where: {
          matchId_teamId: {
            matchId: match.id,
            teamId: team.id,
          },
        },
        update: {
          sortOrder: i + 1,
        },
        create: {
          matchId: match.id,
          teamId: team.id,
          sortOrder: i + 1,
        },
      });
    }

    console.log(`✅ ${item.code}: ${item.teamCodes.join(' vs ')}`);
  }

  console.log('\n🏁 Cuartos sembrados correctamente');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error sembrando cuartos:', error);
    await prisma.$disconnect();
    process.exit(1);
  });