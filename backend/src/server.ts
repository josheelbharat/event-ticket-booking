import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';
import { ensureAdminUser } from './services/admin.service';

async function start(): Promise<void> {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not set. Copy .env.example to .env and fill it in.');
  }

  await connectDatabase(env.mongoUri);

  // Lets you get an admin account on a fresh deployment without running any scripts.
  if (env.adminEmail && env.adminPassword) {
    const result = await ensureAdminUser({
      name: env.adminName,
      email: env.adminEmail,
      password: env.adminPassword,
    });
    console.log(`Admin account ${env.adminEmail}: ${result}`);
  }

  createApp().listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
