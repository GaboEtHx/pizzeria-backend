import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Jornada } from './jornada.entity';
import { StockIngreso } from './stock-ingreso.entity';
import { StockService } from './stock.service';
import { Producto } from '../catalogo/producto.entity';
import { JornadasService } from './jornadas.service';
import { JornadasController } from './jornadas.controller';
import { Venta } from '../ventas/venta.entity';
import { Gasto } from '../gastos/gasto.entity';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [TypeOrmModule.forFeature([Jornada, StockIngreso, Venta, Gasto, Producto]), RealtimeModule],
  controllers: [JornadasController],
  providers: [JornadasService, StockService],
  exports: [JornadasService],
})
export class JornadasModule {}
