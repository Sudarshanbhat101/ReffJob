import { createApp } from './app.js';
import { env } from './config/env.js';
import { ensureUploadDir } from './lib/storage.js';
import { prisma } from './lib/prisma.js';

const app = createApp();

async function main() {
  await ensureUploadDir();
  app.listen(env.PORT, () => {
    console.log(`RefJobb API listening on http://localhost:${env.PORT}`);
    console.log(`API docs: http://localhost:${env.PORT}/api/docs`);
  });
}

main().catch(async (err) => {
  console.error('Failed to start server', err);
  await prisma.$disconnect();
  process.exit(1);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
