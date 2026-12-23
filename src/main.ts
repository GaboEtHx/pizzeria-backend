import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  const config = app.get(ConfigService);

  app.enableCors({
    origin: config.get('CORS_ORIGIN', 'http://localhost:5173'),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  app.setGlobalPrefix('api');

  const port = config.get<number>('PORT', 3000);
  await app.listen(port, '0.0.0.0');

  console.log('');
  console.log('  =========================================');
  console.log('   PIZZERÍA GABRIEL — API NestJS');
  console.log('  =========================================');
  console.log(`  🌐 Escuchando en  → http://localhost:${port}/api`);
  console.log(`  🔌 WebSocket      → ws://localhost:${port}`);
  console.log('  =========================================');
  console.log('');
}
bootstrap();
