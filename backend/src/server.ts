import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';

async function start(): Promise<void> {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is not set. Copy .env.example to .env and fill it in.');
  }

  await connectDatabase(env.mongoUri);

  createApp().listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
