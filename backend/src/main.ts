import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from './app.module';

/**
 * Bootstrap the NestJS application
 */
async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const port = process.env.PORT || 3001;

  // Create the NestJS application with CORS enabled
  const app = await NestFactory.create(AppModule, {
    cors: true,
    logger: ['log', 'error', 'warn', 'debug', 'verbose'],
  });

  // Start listening
  await app.listen(port);

  logger.log(`🚀 Game server running on http://localhost:${port}`);
  logger.log(`📡 WebSocket server ready for connections`);
}

bootstrap().catch((error) => {
  console.error('Failed to start application:', error);
  process.exit(1);
});
