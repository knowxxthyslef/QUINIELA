import 'dotenv/config';
import { PrismaClient, PhaseCode, SubmissionStatus, UserRole } from '@prisma/client';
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
  { fullName: 'Ana López', email: 'ana.lopez.qa@imss.gob.mx' },
  { fullName: 'Luis Martínez', email: 'luis.martinez.qa@imss.gob.mx' },
  { fullName: 'María Hernández', email: 'maria.hernandez.qa@imss.gob.mx' },
  { fullName: 'Carlos Ramírez', email: 'carlos.ramirez.qa@imss.gob.mx' },
  { fullName: 'Fernanda Gómez', email: 'fernanda.gomez.qa@imss.gob.mx' },
  { fullName: 'Jorge Castillo', email: 'jorge.castillo.qa@imss.gob.mx' },
  { fullName: 'Patricia Sánchez', email: 'patricia.sanchez.qa@imss.gob.mx' },
  { fullName: 'Diego Flores', email: 'diego.flores.qa@imss.gob.mx' },
  { fullName: 'Daniela Cruz', email: 'daniela.cruz.qa@imss.gob.mx' },
  { fullName: 'Miguel Torres', email: 'miguel.torres.qa@imss.gob.mx' },
  { fullName: 'Andrea Morales', email: 'andrea.morales.qa@imss.gob.mx' },
  { fullName: 'Ricardo Navarro', email: 'ricardo.navarro.qa@imss.gob.mx' },
  { fullName: 'Paola Reyes', email: 'paola.reyes.qa@imss.gob.mx' },
  { fullName: 'Hugo Vargas', email: 'hugo.vargas.qa@imss.gob.mx' },
  { fullName: 'Karla Medina', email: 'karla.medina.qa@imss.gob.mx' },
  { fullName: 'Sergio Ortega', email: 'sergio.ortega.qa@imss.gob.mx' },
  { fullName: 'Valeria Rojas', email: 'valeria.rojas.qa@imss.gob.mx' },
  { fullName: 'Emilio Guerrero', email: 'emilio.guerrero.qa@imss.gob.mx' },
  { fullName: 'Alejandra Peña', email: 'alejandra.pena.qa@imss.gob.mx' },
  { fullName: 'Roberto Salazar', email: 'roberto.salazar.qa@imss.gob.mx' },
  { fullName: 'Camila Núñez', email: 'camila.nunez.qa@imss.gob.mx' },
  { fullName: 'Fernando Vega', email: 'fernando.vega.qa@imss.gob.mx' },
  { fullName: 'Ximena Cabrera', email: 'ximena.cabrera.qa@imss.gob.mx' },
  { fullName: 'Alonso Pineda', email: 'alonso.pineda.qa@imss.gob.mx' },
  { fullName: 'Regina Campos', email: 'regina.campos.qa@imss.gob.mx' },
  { fullName: 'Iván Mendoza', email: 'ivan.mendoza.qa@imss.gob.mx' },
  { fullName: 'Natalia Silva', email: 'natalia.silva.qa@imss.gob.mx' },
  { fullName: 'Óscar Cárdenas', email: 'oscar.cardenas.qa@imss.gob.mx' },
  { fullName: 'Sofía Delgado', email: 'sofia.delgado.qa@imss.gob.mx' },
  { fullName: 'Bruno Herrera', email: 'bruno.herrera.qa@imss.gob.mx' },
];

function uniqueTeams<T extends { id: string }>(teams: T[], startIndex: number, count: number): T[] {
  const selected: T[] = [];
  let i = startIndex;

  while (selected.length < count) {
    const team = teams[i % teams.length];
    if (!selected.some((item) => item.id === team.id)) {
      selected.push(team);
    }
    i++;
  }

  return selected;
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

  const allTeams = await prisma.team.findMany({
    where: {
      isActive: true,
    },
    orderBy: [
      { groupCode: 'asc' },
      { sortOrder: 'asc' },
      { code: 'asc' },
    ],
    select: {
      id: true,
      code: true,
      name: true,
      imagePath: true,
      groupCode: true,
    },
  });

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

  if (!allTeams.length || !groups.length) {
    throw new Error('No hay equipos o grupos cargados');
  }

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

    const [champion, runnerUp, thirdPlace] = uniqueTeams(allTeams, userIndex * 3, 3);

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

    for (let groupIndex = 0; groupIndex < groups.length; groupIndex++) {
      const group = groups[groupIndex];
      const activeTeams = group.teams
        .map((gt) => gt.team)
        .filter((team) => team.isActive);

      if (activeTeams.length < 2) {
        throw new Error(`El grupo ${group.code} no tiene suficientes equipos activos`);
      }

      // Variación determinística para que no todos queden iguales
      const firstPick = activeTeams[(userIndex + groupIndex) % activeTeams.length];
      let secondPick = activeTeams[(userIndex + groupIndex + 1) % activeTeams.length];

      if (secondPick.id === firstPick.id) {
        secondPick = activeTeams[(userIndex + groupIndex + 2) % activeTeams.length];
      }

      // Orden estable en BD para que semánticamente sea "dos clasificados"
      const orderedTeamIds = [firstPick.id, secondPick.id].sort();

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

    console.log(`✅ Usuario QA listo: ${user.email}`);
  }

  console.log('\n🎯 Seed QA completado');
  console.log(`👥 Usuarios QA cargados: ${qaUsers.length}`);
  console.log(`🔐 Password QA común: ${QA_PASSWORD}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error en seed QA:', error);
    await prisma.$disconnect();
    process.exit(1);
  });