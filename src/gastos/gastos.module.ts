import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gasto } from './gasto.entity';
import { GastosService } from './gastos.service';
import { GastosController } from './gastos.controller';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [TypeOrmModule.forFeature([Gasto]), RealtimeModule],
  controllers: [GastosController],
  providers: [GastosService],
})
export class GastosModule {}
