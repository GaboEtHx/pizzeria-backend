import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gasto } from './gasto.entity';
import { Producto } from '../catalogo/producto.entity';
import { GastosService } from './gastos.service';
import { GastosController } from './gastos.controller';
import { RealtimeModule } from '../realtime/realtime.module';

import { JornadasModule } from '../jornadas/jornadas.module';

@Module({
  imports: [TypeOrmModule.forFeature([Gasto, Producto]), RealtimeModule, JornadasModule],
  controllers: [GastosController],
  providers: [GastosService],
})
export class GastosModule {}
