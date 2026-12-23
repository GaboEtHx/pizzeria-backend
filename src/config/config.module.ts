import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Configuracion } from './configuracion.entity';
import { ApiToken, ClienteCache } from './api-token.entity';
import { ConfigService } from './config.service';
import { ConfigController, ApiTokensController, ClienteCacheController } from './config.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Configuracion, ApiToken, ClienteCache])],
  controllers: [ConfigController, ApiTokensController, ClienteCacheController],
  providers: [ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
