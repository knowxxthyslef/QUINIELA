import 'dotenv/config';
import { PrismaClient, PhaseCode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

/**
 * Cambia estos códigos por los clasificados reales/oficiales.
 * El orden NO importa para scoring.
 */
const groupResults = [
  { groupCode: 'A', teamCodes: ['MEX', 'KOR'] },
  { groupCode: 'B', teamCodes: ['CAN', 'SUI'] },
  { groupCode: 'C', teamCodes: ['BRA', 'MAR'] },
  { groupCode: 'D', teamCodes: ['USA', 'PAR'] },
  { groupCode: 'E', teamCodes: ['GER', 'ECU'] },
  { groupCode: 'F', teamCodes: ['NED', 'JPN'] },
  { groupCode: 'G', teamCodes: ['BEL', 'IRN'] },
  { groupCode: 'H', teamCodes: ['ESP', 'URU'] },
  { groupCode: 'I', teamCodes: ['FRA', 'SEN'] },
  { groupCode: 'J', teamCodes: ['ARG', 'AUT'] },
  { groupCode: 'K', teamCodes: ['POR', 'COL'] },
  { groupCode: 'L', teamCodes: ['ENG', 'CRO'] },
];

async function main() {
  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.GROUP_STAGE },
    select: { id: true, code: true, name: true },
  });

  if (!phase) {
    throw new Error('No existe la fase GROUP_STAGE');
  }

  for (const item of groupResults) {
    if (item.teamCodes.length !== 2) {
      throw new Error(
        `El grupo ${item.groupCode} debe tener exactamente 2 equipos`,
      );
    }

    const uniqueCodes = new Set(item.teamCodes);
    if (uniqueCodes.size !== 2) {
      throw new Error(
        `El grupo ${item.groupCode} tiene equipos repetidos en resultados`,
      );
    }

    const group = await prisma.group.findUnique({
      where: { code: item.groupCode },
      include: {
        teams: {
          include: {
            team: {
              select: {
                id: true,
                code: true,
                name: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!group) {
      throw new Error(`No existe el grupo ${item.groupCode}`);
    }

    const groupTeams = group.teams
      .map((gt) => gt.team)
      .filter((team) => team.isActive);

    const validTeamMap = new Map(groupTeams.map((team) => [team.code, team]));

    const selectedTeams = item.teamCodes.map((code) => {
      const team = validTeamMap.get(code);
      if (!team) {
        throw new Error(
          `El equipo ${code} no pertenece al grupo ${item.groupCode}`,
        );
      }
      return team;
    });

    // Orden estable para guardar siempre igual.
    const [teamA, teamB] = [...selectedTeams].sort((a, b) =>
      a.id.localeCompare(b.id),
    );

    await prisma.phaseResultGroup.upsert({
      where: {
        phaseId_groupId: {
          phaseId: phase.id,
          groupId: group.id,
        },
      },
      update: {
        firstTeamId: teamA.id,
        secondTeamId: teamB.id,
        publishedAt: new Date(),
      },
      create: {
        phaseId: phase.id,
        groupId: group.id,
        firstTeamId: teamA.id,
        secondTeamId: teamB.id,
        publishedAt: new Date(),
      },
    });

    console.log(
      `✅ Grupo ${group.code}: ${teamA.code} / ${teamB.code}`,
    );
  }

  console.log('\n🏁 Resultados oficiales de fase de grupos cargados');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error cargando resultados de grupos:', error);
    await prisma.$disconnect();
    process.exit(1);
  });