import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { origenesPermitidos } from './common/env';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.use(helmet());
  app.enableCors({ origin: origenesPermitidos() });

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
