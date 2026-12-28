import { PrismaClient } from '@prisma/client';
import { scryptSync } from 'node:crypto';

const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });
const initialItems = { seed_corn: 4 };

async function main() {
  const salt = 'colheita-feliz-demo-v1';
  const passwordHash = `scrypt:${salt}:${scryptSync('fazenda123', salt, 64).toString('hex')}`;
  const user = await prisma.user.upsert({
    where: { email: 'demo@colheitafeliz.app' },
    update: {},
    create: { email: 'demo@colheitafeliz.app', name: 'Fazendeira Demo', passwordHash, coins: 0, xp: 0, popularity: 0 },
  });
  for (let plotNumber = 1; plotNumber <= 6; plotNumber++) {
    await prisma.farmPlot.upsert({
      where: { userId_plotNumber: { userId: user.id, plotNumber } }, update: {},
      create: { userId: user.id, plotNumber, soilReady: true },
    });
  }
  for (const [itemKey, quantity] of Object.entries(initialItems)) {
    await prisma.inventoryItem.upsert({
      where: { userId_itemKey: { userId: user.id, itemKey } }, update: {},
      create: { userId: user.id, itemKey, quantity },
    });
  }
  for (const [name, level] of [['Sítio Ipê', 3], ['Fazenda do Vale', 5]] as const) {
    const existing = await prisma.neighborFarm.findFirst({ where: { userId: user.id, name } });
    if (!existing) await prisma.neighborFarm.create({ data: { userId: user.id, name, level } });
  }
  console.log('Seed concluído. Login demo: demo@colheitafeliz.app / fazenda123');
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => { await prisma.$disconnect(); });
