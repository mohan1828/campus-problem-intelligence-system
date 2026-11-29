import '../src/env';
import { PrismaClient } from '@prisma/client';
import { runSeed } from '../src/seedCore';

const prisma = new PrismaClient();

async function main() {
  const reset = process.argv.includes('--reset');
  await runSeed(prisma, { reset });
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
