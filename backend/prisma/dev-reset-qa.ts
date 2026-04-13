import 'dotenv/config';
import { PrismaClient, UserRole } from '@prisma/client';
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
  const mode = getArg('mode') ?? 'soft';

  if (!['soft', 'hard'].includes(mode)) {
    throw new Error('Modo inválido. Usa --mode=soft o --mode=hard');
  }

  console.log(`🧹 Iniciando limpieza QA en modo: ${mode}`);

  // Primero borra tablas dependientes
  const deletedTop3 = await prisma.userPhaseTop3Prediction.deleteMany();
  const deletedGroupPredictions = await prisma.userPhaseGroupPrediction.deleteMany();
  const deletedKnockoutPredictions = await prisma.userPhaseKnockoutPrediction.deleteMany();

  const deletedPhaseScores = await prisma.userPhaseScore.deleteMany();
  const deletedTotalScores = await prisma.userTotalScore.deleteMany();

  const deletedSubmissions = await prisma.userPhaseSubmission.deleteMany();

  // Si quieres conservar resultados oficiales, comenta estas líneas.
  const deletedTop3Results = await prisma.phaseResultTop3.deleteMany();
  const deletedGroupResults = await prisma.phaseResultGroup.deleteMany();
  const deletedKnockoutResults = await prisma.phaseResultKnockout.deleteMany();

  let deletedUsers = { count: 0 };

  if (mode === 'hard') {
    deletedUsers = await prisma.user.deleteMany({
      where: {
        role: {
          not: UserRole.ADMIN,
        },
      },
    });
  }

  console.log(`✅ Top3 eliminados: ${deletedTop3.count}`);
  console.log(`✅ Predicciones de grupos eliminadas: ${deletedGroupPredictions.count}`);
  console.log(`✅ Predicciones knockout eliminadas: ${deletedKnockoutPredictions.count}`);
  console.log(`✅ Scores por fase eliminados: ${deletedPhaseScores.count}`);
  console.log(`✅ Scores totales eliminados: ${deletedTotalScores.count}`);
  console.log(`✅ Submissions eliminados: ${deletedSubmissions.count}`);
  console.log(`✅ Resultados top3 eliminados: ${deletedTop3Results.count}`);
  console.log(`✅ Resultados grupos eliminados: ${deletedGroupResults.count}`);
  console.log(`✅ Resultados knockout eliminados: ${deletedKnockoutResults.count}`);

  if (mode === 'hard') {
    console.log(`✅ Usuarios de prueba eliminados: ${deletedUsers.count}`);
  } else {
    console.log('ℹ️ Usuarios conservados (modo soft)');
  }

  console.log('\n🎯 Limpieza QA completada');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error('❌ Error en limpieza QA:', error);
    await prisma.$disconnect();
    process.exit(1);
  });

/*   INTRUCCIONES:

  limpiar solo predicciones, scores y resultados
  npx tsx prisma/dev-reset-qa.ts --mode=soft

  limpiar también usuarios no admin
  npx tsx prisma/dev-reset-qa.ts --mode=hard */
