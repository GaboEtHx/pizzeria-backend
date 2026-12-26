import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Producto } from '../catalogo/producto.entity';
import { PedidosModule } from '../pedidos/pedidos.module';
import { Usuario } from '../usuarios/usuario.entity';
import { TelegramChat } from './telegram-chat.entity';
import { TelegramController } from './telegram.controller';
import { TelegramService } from './telegram.service';

@Module({
  imports: [TypeOrmModule.forFeature([TelegramChat, Usuario, Producto]), PedidosModule],
  controllers: [TelegramController],
  providers: [TelegramService],
})
export class TelegramModule {}
