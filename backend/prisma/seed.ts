import 'dotenv/config';
import { PrismaClient, PhaseCode, PhaseStatus, UserRole } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const phases = [
  {
    code: PhaseCode.GROUP_STAGE,
    name: 'Fase de grupos',
    submissionOpenAt: new Date('2026-05-01T00:00:00Z'),
    submissionCloseAt: new Date('2026-06-10T23:59:59Z'),
    status: PhaseStatus.DRAFT,
    sortOrder: 1,
  },
  {
    code: PhaseCode.ROUND_OF_32,
    name: 'Dieciseisavos de final',
    submissionOpenAt: new Date('2026-06-11T00:00:00Z'),
    submissionCloseAt: new Date('2026-06-21T23:59:59Z'),
    status: PhaseStatus.DRAFT,
    sortOrder: 2,
  },
  {
    code: PhaseCode.ROUND_OF_16,
    name: 'Octavos de final',
    submissionOpenAt: new Date('2026-06-22T00:00:00Z'),
    submissionCloseAt: new Date('2026-06-28T23:59:59Z'),
    status: PhaseStatus.DRAFT,
    sortOrder: 3,
  },
  {
    code: PhaseCode.QUARTERS,
    name: 'Cuartos de final',
    submissionOpenAt: new Date('2026-06-29T00:00:00Z'),
    submissionCloseAt: new Date('2026-07-03T23:59:59Z'),
    status: PhaseStatus.DRAFT,
    sortOrder: 4,
  },
  {
    code: PhaseCode.SEMIS,
    name: 'Semifinales',
    submissionOpenAt: new Date('2026-07-04T00:00:00Z'),
    submissionCloseAt: new Date('2026-07-08T23:59:59Z'),
    status: PhaseStatus.DRAFT,
    sortOrder: 5,
  },
  {
    code: PhaseCode.FINAL,
    name: 'Final',
    submissionOpenAt: new Date('2026-07-09T00:00:00Z'),
    submissionCloseAt: new Date('2026-07-12T23:59:59Z'),
    status: PhaseStatus.DRAFT,
    sortOrder: 6,
  },
];

const groups = [
  {
    code: 'A',
    name: 'Grupo A',
    teams: [
      { code: 'MEX', name: 'México', imagePath: 'teams/mex.webp', sortOrder: 1 },
      { code: 'RSA', name: 'Sudáfrica', imagePath: 'teams/rsa.webp', sortOrder: 2 },
      { code: 'KOR', name: 'República de Corea', imagePath: 'teams/kor.webp', sortOrder: 3 },
      { code: 'CZE', name: 'Chequia', imagePath: 'teams/cze.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'B',
    name: 'Grupo B',
    teams: [
      { code: 'CAN', name: 'Canadá', imagePath: 'teams/can.webp', sortOrder: 1 },
      { code: 'BIH', name: 'Bosnia y Herzegovina', imagePath: 'teams/bih.webp', sortOrder: 2 },
      { code: 'QAT', name: 'Catar', imagePath: 'teams/qat.webp', sortOrder: 3 },
      { code: 'SUI', name: 'Suiza', imagePath: 'teams/sui.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'C',
    name: 'Grupo C',
    teams: [
      { code: 'BRA', name: 'Brasil', imagePath: 'teams/bra.webp', sortOrder: 1 },
      { code: 'MAR', name: 'Marruecos', imagePath: 'teams/mar.webp', sortOrder: 2 },
      { code: 'HAI', name: 'Haití', imagePath: 'teams/hai.webp', sortOrder: 3 },
      { code: 'SCO', name: 'Escocia', imagePath: 'teams/sco.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'D',
    name: 'Grupo D',
    teams: [
      { code: 'USA', name: 'EE. UU.', imagePath: 'teams/usa.webp', sortOrder: 1 },
      { code: 'PAR', name: 'Paraguay', imagePath: 'teams/par.webp', sortOrder: 2 },
      { code: 'AUS', name: 'Australia', imagePath: 'teams/aus.webp', sortOrder: 3 },
      { code: 'TUR', name: 'Turquía', imagePath: 'teams/tur.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'E',
    name: 'Grupo E',
    teams: [
      { code: 'GER', name: 'Alemania', imagePath: 'teams/ger.webp', sortOrder: 1 },
      { code: 'CUW', name: 'Curazao', imagePath: 'teams/cuw.webp', sortOrder: 2 },
      { code: 'CIV', name: 'Costa de Marfil', imagePath: 'teams/civ.webp', sortOrder: 3 },
      { code: 'ECU', name: 'Ecuador', imagePath: 'teams/ecu.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'F',
    name: 'Grupo F',
    teams: [
      { code: 'NED', name: 'Países Bajos', imagePath: 'teams/ned.webp', sortOrder: 1 },
      { code: 'JPN', name: 'Japón', imagePath: 'teams/jpn.webp', sortOrder: 2 },
      { code: 'SWE', name: 'Suecia', imagePath: 'teams/swe.webp', sortOrder: 3 },
      { code: 'TUN', name: 'Túnez', imagePath: 'teams/tun.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'G',
    name: 'Grupo G',
    teams: [
      { code: 'BEL', name: 'Bélgica', imagePath: 'teams/bel.webp', sortOrder: 1 },
      { code: 'EGY', name: 'Egipto', imagePath: 'teams/egy.webp', sortOrder: 2 },
      { code: 'IRN', name: 'RI de Irán', imagePath: 'teams/irn.webp', sortOrder: 3 },
      { code: 'NZL', name: 'Nueva Zelanda', imagePath: 'teams/nzl.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'H',
    name: 'Grupo H',
    teams: [
      { code: 'ESP', name: 'España', imagePath: 'teams/esp.webp', sortOrder: 1 },
      { code: 'CPV', name: 'Islas de Cabo Verde', imagePath: 'teams/cpv.webp', sortOrder: 2 },
      { code: 'KSA', name: 'Arabia Saudí', imagePath: 'teams/ksa.webp', sortOrder: 3 },
      { code: 'URU', name: 'Uruguay', imagePath: 'teams/uru.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'I',
    name: 'Grupo I',
    teams: [
      { code: 'FRA', name: 'Francia', imagePath: 'teams/fra.webp', sortOrder: 1 },
      { code: 'SEN', name: 'Senegal', imagePath: 'teams/sen.webp', sortOrder: 2 },
      { code: 'IRQ', name: 'Irak', imagePath: 'teams/irq.webp', sortOrder: 3 },
      { code: 'NOR', name: 'Noruega', imagePath: 'teams/nor.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'J',
    name: 'Grupo J',
    teams: [
      { code: 'ARG', name: 'Argentina', imagePath: 'teams/arg.webp', sortOrder: 1 },
      { code: 'ALG', name: 'Argelia', imagePath: 'teams/alg.webp', sortOrder: 2 },
      { code: 'AUT', name: 'Austria', imagePath: 'teams/aut.webp', sortOrder: 3 },
      { code: 'JOR', name: 'Jordania', imagePath: 'teams/jor.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'K',
    name: 'Grupo K',
    teams: [
      { code: 'POR', name: 'Portugal', imagePath: 'teams/por.webp', sortOrder: 1 },
      { code: 'COD', name: 'RD Congo', imagePath: 'teams/cod.webp', sortOrder: 2 },
      { code: 'UZB', name: 'Uzbekistán', imagePath: 'teams/uzb.webp', sortOrder: 3 },
      { code: 'COL', name: 'Colombia', imagePath: 'teams/col.webp', sortOrder: 4 },
    ],
  },
  {
    code: 'L',
    name: 'Grupo L',
    teams: [
      { code: 'ENG', name: 'Inglaterra', imagePath: 'teams/eng.webp', sortOrder: 1 },
      { code: 'CRO', name: 'Croacia', imagePath: 'teams/cro.webp', sortOrder: 2 },
      { code: 'GHA', name: 'Ghana', imagePath: 'teams/gha.webp', sortOrder: 3 },
      { code: 'PAN', name: 'Panamá', imagePath: 'teams/pan.webp', sortOrder: 4 },
    ],
  },
];

async function seedAdmin() {
  const adminPassword = await bcrypt.hash('Admin123*', 10);

  return prisma.user.upsert({
    where: { email: 'admin@imss.gob.mx' },
    update: {},
    create: {
      email: 'admin@imss.gob.mx',
      fullName: 'Administrador Quiniela',
      passwordHash: adminPassword,
      isVerified: true,
      isActive: true,
      role: UserRole.ADMIN,
    },
  });
}

async function seedPhases() {
  for (const phase of phases) {
    await prisma.phase.upsert({
      where: { code: phase.code },
      update: {
        name: phase.name,
        submissionOpenAt: phase.submissionOpenAt,
        submissionCloseAt: phase.submissionCloseAt,
        status: phase.status,
        sortOrder: phase.sortOrder,
      },
      create: phase,
    });
  }
}

async function seedGroupsAndTeams() {
  for (const group of groups) {
    const dbGroup = await prisma.group.upsert({
      where: { code: group.code },
      update: { name: group.name },
      create: {
        code: group.code,
        name: group.name,
      },
    });

    for (const team of group.teams) {
      const dbTeam = await prisma.team.upsert({
        where: { code: team.code },
        update: {
          name: team.name,
          groupCode: group.code,
          imagePath: team.imagePath,
          sortOrder: team.sortOrder,
          isActive: true,
        },
        create: {
          code: team.code,
          name: team.name,
          groupCode: group.code,
          imagePath: team.imagePath,
          sortOrder: team.sortOrder,
          isActive: true,
        },
      });

      await prisma.groupTeam.upsert({
        where: {
          groupId_teamId: {
            groupId: dbGroup.id,
            teamId: dbTeam.id,
          },
        },
        update: {},
        create: {
          groupId: dbGroup.id,
          teamId: dbTeam.id,
        },
      });
    }
  }
}

async function main() {
  const admin = await seedAdmin();
  await seedPhases();
  await seedGroupsAndTeams();

  console.log('✅ Seed completado');
  console.log(`👤 Admin: ${admin.email}`);
  console.log(`🏆 Grupos cargados: ${groups.length}`);
  console.log(`⚽ Equipos cargados: ${groups.reduce((acc, g) => acc + g.teams.length, 0)}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error en seed:', error);
    await prisma.$disconnect();
    process.exit(1);
  });