import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Jornada } from './jornada.entity';
import { JornadasService } from './jornadas.service';
import { JornadasController } from './jornadas.controller';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [TypeOrmModule.forFeature([Jornada]), RealtimeModule],
  controllers: [JornadasController],
  providers: [JornadasService],
})
export class JornadasModule {}
