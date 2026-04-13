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
 * Ajusta estos códigos según los mejores terceros que quieras usar en QA.
 * El rank sirve solo para dejar orden estable.
 */
const bestThirdTeamCodes = [
  'MAR',
  'ECU',
  'JPN',
  'URU',
  'SEN',
  'AUT',
  'COL',
  'CRO',
];

async function main() {
  const groupStagePhase = await prisma.phase.findUnique({
    where: { code: PhaseCode.GROUP_STAGE },
    select: { id: true, code: true, name: true },
  });

  if (!groupStagePhase) {
    throw new Error('No existe la fase GROUP_STAGE');
  }

  if (bestThirdTeamCodes.length !== 8) {
    throw new Error('Debes indicar exactamente 8 mejores terceros');
  }

  const uniqueCodes = new Set(bestThirdTeamCodes);

  if (uniqueCodes.size !== 8) {
    throw new Error('No puedes repetir equipos en mejores terceros');
  }

  const teams = await prisma.team.findMany({
    where: {
      code: {
        in: bestThirdTeamCodes,
      },
      isActive: true,
    },
    select: {
      id: true,
      code: true,
      name: true,
    },
  });

  if (teams.length !== 8) {
    throw new Error('No se pudieron resolver los 8 equipos de mejores terceros');
  }

  const teamMap = new Map(teams.map((team) => [team.code, team]));

  // limpia los anteriores para resembrar fácil
  await prisma.phaseBestThirdTeam.deleteMany({
    where: {
      phaseId: groupStagePhase.id,
    },
  });

  for (let i = 0; i < bestThirdTeamCodes.length; i++) {
    const code = bestThirdTeamCodes[i];
    const team = teamMap.get(code);

    if (!team) {
      throw new Error(`No se encontró el equipo ${code}`);
    }

    await prisma.phaseBestThirdTeam.create({
      data: {
        phaseId: groupStagePhase.id,
        teamId: team.id,
        rank: i + 1,
      },
    });

    console.log(`✅ #${i + 1} mejor tercero: ${team.code}`);
  }

  console.log('\n🏁 Mejores terceros cargados');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error cargando mejores terceros:', error);
    await prisma.$disconnect();
    process.exit(1);
  });