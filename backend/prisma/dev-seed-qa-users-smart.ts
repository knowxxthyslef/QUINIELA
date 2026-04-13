import 'dotenv/config';
import {
  PrismaClient,
  PhaseCode,
  SubmissionStatus,
  UserRole,
} from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const QA_PASSWORD = 'Qa123456*';

const qaUsers = [
  { fullName: 'Ana López', email: 'ana.lopez.qa@imss.gob.mx', tier: 'elite' },
  { fullName: 'Luis Martínez', email: 'luis.martinez.qa@imss.gob.mx', tier: 'elite' },
  { fullName: 'María Hernández', email: 'maria.hernandez.qa@imss.gob.mx', tier: 'elite' },
  { fullName: 'Carlos Ramírez', email: 'carlos.ramirez.qa@imss.gob.mx', tier: 'good' },
  { fullName: 'Fernanda Gómez', email: 'fernanda.gomez.qa@imss.gob.mx', tier: 'good' },
  { fullName: 'Jorge Castillo', email: 'jorge.castillo.qa@imss.gob.mx', tier: 'good' },
  { fullName: 'Patricia Sánchez', email: 'patricia.sanchez.qa@imss.gob.mx', tier: 'good' },
  { fullName: 'Diego Flores', email: 'diego.flores.qa@imss.gob.mx', tier: 'good' },
  { fullName: 'Daniela Cruz', email: 'daniela.cruz.qa@imss.gob.mx', tier: 'good' },
  { fullName: 'Miguel Torres', email: 'miguel.torres.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Andrea Morales', email: 'andrea.morales.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Ricardo Navarro', email: 'ricardo.navarro.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Paola Reyes', email: 'paola.reyes.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Hugo Vargas', email: 'hugo.vargas.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Karla Medina', email: 'karla.medina.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Sergio Ortega', email: 'sergio.ortega.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Valeria Rojas', email: 'valeria.rojas.qa@imss.gob.mx', tier: 'mid' },
  { fullName: 'Emilio Guerrero', email: 'emilio.guerrero.qa@imss.gob.mx', tier: 'risky' },
  { fullName: 'Alejandra Peña', email: 'alejandra.pena.qa@imss.gob.mx', tier: 'risky' },
  { fullName: 'Roberto Salazar', email: 'roberto.salazar.qa@imss.gob.mx', tier: 'risky' },
  { fullName: 'Camila Núñez', email: 'camila.nunez.qa@imss.gob.mx', tier: 'risky' },
  { fullName: 'Fernando Vega', email: 'fernando.vega.qa@imss.gob.mx', tier: 'risky' },
  { fullName: 'Ximena Cabrera', email: 'ximena.cabrera.qa@imss.gob.mx', tier: 'risky' },
  { fullName: 'Alonso Pineda', email: 'alonso.pineda.qa@imss.gob.mx', tier: 'chaos' },
  { fullName: 'Regina Campos', email: 'regina.campos.qa@imss.gob.mx', tier: 'chaos' },
  { fullName: 'Iván Mendoza', email: 'ivan.mendoza.qa@imss.gob.mx', tier: 'chaos' },
  { fullName: 'Natalia Silva', email: 'natalia.silva.qa@imss.gob.mx', tier: 'chaos' },
  { fullName: 'Óscar Cárdenas', email: 'oscar.cardenas.qa@imss.gob.mx', tier: 'chaos' },
  { fullName: 'Sofía Delgado', email: 'sofia.delgado.qa@imss.gob.mx', tier: 'chaos' },
  { fullName: 'Bruno Herrera', email: 'bruno.herrera.qa@imss.gob.mx', tier: 'chaos' },
] as const;

type Tier = (typeof qaUsers)[number]['tier'];

const top3Pools = {
  elite: ['BRA', 'ESP', 'MEX', 'ARG', 'FRA', 'ENG'],
  good: ['BRA', 'ARG', 'ESP', 'FRA', 'POR', 'ENG', 'COL', 'MEX'],
  mid: ['BRA', 'ARG', 'ESP', 'POR', 'COL', 'GER', 'USA', 'MEX', 'URU'],
  risky: ['MEX', 'USA', 'COL', 'URU', 'SEN', 'JPN', 'MAR', 'POR', 'GER'],
  chaos: ['MAR', 'JPN', 'SEN', 'USA', 'COL', 'URU', 'AUT', 'IRN', 'CRO'],
} satisfies Record<Tier, string[]>;

function pickTop3Codes(tier: Tier, userIndex: number): [string, string, string] {
  const pool = top3Pools[tier];
  const a = pool[userIndex % pool.length];
  const b = pool[(userIndex + 2) % pool.length];
  const c = pool[(userIndex + 4) % pool.length];

  const unique = Array.from(new Set([a, b, c]));

  while (unique.length < 3) {
    const candidate = pool[(userIndex + unique.length + 5) % pool.length];
    if (!unique.includes(candidate)) {
      unique.push(candidate);
    }
  }

  return [unique[0], unique[1], unique[2]];
}

function getTargetCorrectGroups(tier: Tier, userIndex: number): number {
  switch (tier) {
    case 'elite':
      return 9 + (userIndex % 3); // 9-11
    case 'good':
      return 7 + (userIndex % 3); // 7-9
    case 'mid':
      return 4 + (userIndex % 3); // 4-6
    case 'risky':
      return 2 + (userIndex % 2); // 2-3
    case 'chaos':
      return userIndex % 2; // 0-1
    default:
      return 4;
  }
}

async function main() {
  const passwordHash = await bcrypt.hash(QA_PASSWORD, 10);

  const phase = await prisma.phase.findUnique({
    where: { code: PhaseCode.GROUP_STAGE },
    select: {
      id: true,
      code: true,
      name: true,
    },
  });

  if (!phase) {
    throw new Error('No existe la fase GROUP_STAGE');
  }

  const groups = await prisma.group.findMany({
    orderBy: {
      code: 'asc',
    },
    include: {
      teams: {
        include: {
          team: {
            select: {
              id: true,
              code: true,
              name: true,
              imagePath: true,
              groupCode: true,
              isActive: true,
              sortOrder: true,
            },
          },
        },
        orderBy: {
          team: {
            sortOrder: 'asc',
          },
        },
      },
    },
  });

  const officialResults = await prisma.phaseResultGroup.findMany({
    where: {
      phaseId: phase.id,
    },
    include: {
      group: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
      firstTeam: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
      secondTeam: {
        select: {
          id: true,
          code: true,
          name: true,
        },
      },
    },
    orderBy: {
      group: {
        code: 'asc',
      },
    },
  });

  if (officialResults.length !== groups.length) {
    throw new Error(
      'Debes cargar primero los resultados oficiales de grupos antes del seed inteligente',
    );
  }

  const officialByGroupId = new Map(
    officialResults.map((result) => [
      result.groupId,
      [result.firstTeam, result.secondTeam],
    ]),
  );

  const allTeams = await prisma.team.findMany({
    where: {
      isActive: true,
    },
    select: {
      id: true,
      code: true,
      name: true,
      imagePath: true,
      groupCode: true,
    },
  });

  const teamByCode = new Map(allTeams.map((team) => [team.code, team]));

  for (let userIndex = 0; userIndex < qaUsers.length; userIndex++) {
    const qaUser = qaUsers[userIndex];

    const user = await prisma.user.upsert({
      where: { email: qaUser.email },
      update: {
        fullName: qaUser.fullName,
        passwordHash,
        isVerified: true,
        isActive: true,
        role: UserRole.USER,
        lastLoginAt: new Date(),
      },
      create: {
        email: qaUser.email,
        fullName: qaUser.fullName,
        passwordHash,
        isVerified: true,
        isActive: true,
        role: UserRole.USER,
        lastLoginAt: new Date(),
      },
      select: {
        id: true,
        email: true,
      },
    });

    const submission = await prisma.userPhaseSubmission.upsert({
      where: {
        userId_phaseId: {
          userId: user.id,
          phaseId: phase.id,
        },
      },
      update: {
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
      create: {
        userId: user.id,
        phaseId: phase.id,
        status: SubmissionStatus.SUBMITTED,
        submittedAt: new Date(),
      },
      select: {
        id: true,
      },
    });

    // TOP 3 inteligente por tier
    const [champCode, runnerCode, thirdCode] = pickTop3Codes(
      qaUser.tier,
      userIndex,
    );

    const champion = teamByCode.get(champCode);
    const runnerUp = teamByCode.get(runnerCode);
    const thirdPlace = teamByCode.get(thirdCode);

    if (!champion || !runnerUp || !thirdPlace) {
      throw new Error(
        `No se pudieron resolver equipos del Top 3 para ${qaUser.email}`,
      );
    }

    await prisma.userPhaseTop3Prediction.upsert({
      where: {
        submissionId: submission.id,
      },
      update: {
        championTeamId: champion.id,
        runnerUpTeamId: runnerUp.id,
        thirdPlaceTeamId: thirdPlace.id,
      },
      create: {
        submissionId: submission.id,
        championTeamId: champion.id,
        runnerUpTeamId: runnerUp.id,
        thirdPlaceTeamId: thirdPlace.id,
      },
    });

    // Selección inteligente de grupos según tier
    const targetCorrectGroups = getTargetCorrectGroups(qaUser.tier, userIndex);

    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
      const group = groups[groupIndex];
      const activeTeams = group.teams
        .map((gt) => gt.team)
        .filter((team) => team.isActive);

      if (activeTeams.length < 2) {
        throw new Error(`El grupo ${group.code} no tiene suficientes equipos activos`);
      }

      const officialTeams = officialByGroupId.get(group.id);
      if (!officialTeams) {
        throw new Error(`No hay resultado oficial para grupo ${group.code}`);
      }

      const shouldBeCorrect = groupIndex < targetCorrectGroups;

      let selectedTeams;

      if (shouldBeCorrect) {
        // acierto total del grupo
        selectedTeams = officialTeams;
      } else {
        // mezcla para crear errores realistas
        const officialIds = new Set(officialTeams.map((team) => team.id));

        const outsiders = activeTeams.filter((team) => !officialIds.has(team.id));

        const mode = (userIndex + groupIndex) % 3;

        if (mode === 0 && outsiders.length >= 2) {
          // 0 aciertos
          selectedTeams = [outsiders[0], outsiders[1]];
        } else if (mode === 1 && outsiders.length >= 1) {
          // 1 acierto
          selectedTeams = [officialTeams[0], outsiders[0]];
        } else if (outsiders.length >= 1) {
          // 1 acierto, pero con el otro oficial
          selectedTeams = [officialTeams[1], outsiders[0]];
        } else {
          // fallback improbable
          selectedTeams = officialTeams;
        }
      }

      const orderedTeamIds = selectedTeams
        .map((team) => team.id)
        .sort((a, b) => a.localeCompare(b));

      await prisma.userPhaseGroupPrediction.upsert({
        where: {
          submissionId_groupId: {
            submissionId: submission.id,
            groupId: group.id,
          },
        },
        update: {
          firstTeamId: orderedTeamIds[0],
          secondTeamId: orderedTeamIds[1],
        },
        create: {
          submissionId: submission.id,
          groupId: group.id,
          firstTeamId: orderedTeamIds[0],
          secondTeamId: orderedTeamIds[1],
        },
      });
    }

    console.log(
      `✅ ${user.email} | tier=${qaUser.tier} | grupos-meta=${targetCorrectGroups}`,
    );
  }

  console.log('\n🎯 Seed QA inteligente completado');
  console.log(`👥 Usuarios QA cargados: ${qaUsers.length}`);
  console.log(`🔐 Password QA común: ${QA_PASSWORD}`);
  console.log('💡 Ahora corre el script de scoring para ver un top 10 más real');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error en seed QA inteligente:', error);
    await prisma.$disconnect();
    process.exit(1);
  });