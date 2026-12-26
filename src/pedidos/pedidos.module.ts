import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JornadasModule } from '../jornadas/jornadas.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { VentasModule } from '../ventas/ventas.module';
import { Pedido } from './pedido.entity';
import { PedidosController } from './pedidos.controller';
import { PedidosService } from './pedidos.service';

@Module({
  imports: [TypeOrmModule.forFeature([Pedido]), VentasModule, JornadasModule, RealtimeModule],
  controllers: [PedidosController],
  providers: [PedidosService],
  exports: [PedidosService],
})
export class PedidosModule {}
