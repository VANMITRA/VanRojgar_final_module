import { app } from './app.js';
import { config } from './core/config.js';
import { logger } from './core/logger.js';
import { connectDB, disconnectDB } from './core/db.js';
import { RateLimit } from './models/RateLimit.js';

async function bootstrap() {
  try {
    if (process.argv.includes('--embedded-db') || process.env.USE_EMBEDDED_DB === 'true') {
      if (config.NODE_ENV === 'production') throw new Error('Embedded database is for local development only');
      const { startEmbeddedDb } = await import('./core/embeddedDb.js');
      const embedded = await startEmbeddedDb();
      config.MONGODB_URI = embedded.uri;
      process.on('SIGINT', () => embedded.stop().finally(() => process.exit(0)));
    }
    /* The admin login and the demo buyer are checked in the server itself, so the API is still
       worth serving when MongoDB will not connect. Everything that needs the database answers
       with a clear message instead; nothing is silently skipped. On the live site a failed
       connection is still fatal. */
    try {
      await connectDB();
    } catch (err) {
      if (config.NODE_ENV === 'production') throw err;
      logger.warn({ err: err?.message }, 'MongoDB is not connected. Admin and demo-buyer login still work; everything that needs accounts or orders will not.');
    }
    if (config.NODE_ENV === 'development') {
      await RateLimit.deleteMany({ key: /^login:/ }).catch(() => {});
      logger.info('🧹 Cleared development login rate limit locks');
    }
    const server = app.listen(config.PORT, '0.0.0.0', (err) => {
      // e.g. the port is already taken: say so instead of claiming to listen
      if (err) { logger.fatal({ err }, `Cannot listen on port ${config.PORT}`); process.exit(1); }
      logger.info(`🚀 VanRozgar Server listening on port ${config.PORT} [${config.NODE_ENV}]`);
      logger.info(`📡 API endpoint: http://localhost:${config.PORT}/api/v1`);
    });

    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    logger.fatal({ err }, 'Failed to bootstrap server');
    process.exit(1);
  }
}

bootstrap();
