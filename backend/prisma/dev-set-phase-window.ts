import 'dotenv/config';
import { PrismaClient, PhaseCode, PhaseStatus } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const phaseOrder: PhaseCode[] = [
  PhaseCode.GROUP_STAGE,
  PhaseCode.ROUND_OF_32,
  PhaseCode.ROUND_OF_16,
  PhaseCode.QUARTERS,
  PhaseCode.SEMIS,
  PhaseCode.FINAL,
];

function getArg(name: string): string | undefined {
  const arg = process.argv.find((item) => item.startsWith(`--${name}=`));
  return arg?.split('=')[1];
}

function daysAgo(base: Date, days: number) {
  return new Date(base.getTime() - days * 24 * 60 * 60 * 1000);
}

function daysFromNow(base: Date, days: number) {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

async function main() {
  const phaseArg = getArg('phase') as PhaseCode | undefined;

  if (!phaseArg || !phaseOrder.includes(phaseArg)) {
    throw new Error(
      'Debes indicar una fase válida con --phase=GROUP_STAGE|ROUND_OF_32|ROUND_OF_16|QUARTERS|SEMIS|FINAL',
    );
  }

  const now = new Date();
  const activeIndex = phaseOrder.indexOf(phaseArg);

  for (let i = 0; i < phaseOrder.length; i++) {
    const code = phaseOrder[i];

    let submissionOpenAt: Date;
    let submissionCloseAt: Date;
    let status: PhaseStatus;

    if (i < activeIndex) {
      submissionOpenAt = daysAgo(now, 30 + (activeIndex - i) * 10);
      submissionCloseAt = daysAgo(now, 15 + (activeIndex - i) * 5);
      status = PhaseStatus.CLOSED;
    } else if (i === activeIndex) {
      submissionOpenAt = daysAgo(now, 2);
      submissionCloseAt = daysFromNow(now, 15);
      status = PhaseStatus.OPEN;
    } else {
      submissionOpenAt = daysFromNow(now, (i - activeIndex) * 20);
      submissionCloseAt = daysFromNow(now, (i - activeIndex) * 20 + 7);
      status = PhaseStatus.DRAFT;
    }

    await prisma.phase.update({
      where: { code },
      data: {
        submissionOpenAt,
        submissionCloseAt,
        status,
      },
    });

    console.log(
      `✅ ${code}: ${submissionOpenAt.toISOString()} -> ${submissionCloseAt.toISOString()} (${status})`,
    );
  }

  console.log(`\n🎯 Fase activa para QA: ${phaseArg}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error al actualizar fases:', error);
    await prisma.$disconnect();
    process.exit(1);
  });

  /* INTRUCCIONES:
  
  npx tsx prisma/dev-set-phase-window.ts --phase=GROUP_STAGE
  npx tsx prisma/dev-set-phase-window.ts --phase=QUARTERS
  npx tsx prisma/dev-set-phase-window.ts --phase=SEMIS
  npx tsx prisma/dev-set-phase-window.ts --phase=FINAL
  
  */