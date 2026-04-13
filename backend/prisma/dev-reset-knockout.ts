import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

function getArg(name: string): string | undefined {
  const arg = process.argv.find((item) => item.startsWith(`--${name}=`));
  return arg?.split('=')[1];
}

async function main() {
  const resetScores = getArg('scores') === 'true';

  console.log('🧹 Limpiando knockout...');

  const deletedKnockoutPredictions =
    await prisma.userPhaseKnockoutPrediction.deleteMany();

  const deletedKnockoutResults =
    await prisma.phaseResultKnockout.deleteMany();

  const deletedKnockoutMatchTeams =
    await prisma.knockoutMatchTeam.deleteMany();

  const deletedKnockoutMatches =
    await prisma.knockoutMatch.deleteMany();

  console.log(
    `✅ Predicciones knockout eliminadas: ${deletedKnockoutPredictions.count}`,
  );
  console.log(
    `✅ Resultados knockout eliminados: ${deletedKnockoutResults.count}`,
  );
  console.log(
    `✅ Participantes de knockout eliminados: ${deletedKnockoutMatchTeams.count}`,
  );
  console.log(
    `✅ Partidos knockout eliminados: ${deletedKnockoutMatches.count}`,
  );

  if (resetScores) {
    const deletedPhaseScores = await prisma.userPhaseScore.deleteMany();
    const deletedTotalScores = await prisma.userTotalScore.deleteMany();

    console.log(`✅ Scores por fase eliminados: ${deletedPhaseScores.count}`);
    console.log(`✅ Scores totales eliminados: ${deletedTotalScores.count}`);
  } else {
    console.log('ℹ️ Scores conservados');
  }

  console.log('\n🏁 Limpieza de knockout completada');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error limpiando knockout:', error);
    await prisma.$disconnect();
    process.exit(1);
  });

/* 
  INTRUCCIONES
  
  limpiar solo knockout
  npx tsx prisma/dev-reset-knockout.ts

  limpiar knockout y también scores
  npx tsx prisma/dev-reset-knockout.ts --scores=true */
