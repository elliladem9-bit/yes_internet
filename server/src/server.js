import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { runSafeMigrations } from './config/migrations.js';
import { env, isLlmConfigured } from './config/env.js';

const startServer = async () => {
  try {
    await connectDB();
    console.log(`[MongoDB] Connected successfully`);
    const migration = await runSafeMigrations();
    if (migration.normalized || migration.primariesRepaired) {
      console.log(
        `[Migrations] Hotel images normalized: ${migration.normalized}, primary photos repaired: ${migration.primariesRepaired}`
      );
    }

    const server = app.listen(env.PORT, () => {
      console.log(`[API] YES INTERNET Travel Agency listening on http://localhost:${env.PORT}`);
      console.log(
        `[AI] Provider: ${isLlmConfigured() ? `${env.LLM_PROVIDER} (${env.LLM_MODEL || 'default'})` : 'Not configured — using grounded MongoDB fallback'}`
      );
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] ${signal} received, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[Startup Error] Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
