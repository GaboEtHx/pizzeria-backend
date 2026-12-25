import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Venta } from './venta.entity';
import { Producto } from '../catalogo/producto.entity';
import { VentasService } from './ventas.service';
import { VentasController } from './ventas.controller';
import { RealtimeModule } from '../realtime/realtime.module';
import { ConfigModule as PizzeriaConfigModule } from '../config/config.module';

import { JornadasModule } from '../jornadas/jornadas.module';

@Module({
  imports: [TypeOrmModule.forFeature([Venta, Producto]), RealtimeModule, PizzeriaConfigModule, JornadasModule],
  controllers: [VentasController],
  providers: [VentasService],
  exports: [VentasService],
})
export class VentasModule {}
