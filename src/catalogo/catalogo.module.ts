import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Categoria } from './categoria.entity';
import { Producto } from './producto.entity';
import { CatalogoService } from './catalogo.service';
import { CatalogoController } from './catalogo.controller';
import { CartaPublicaController } from './carta-publica.controller';
import { RealtimeModule } from '../realtime/realtime.module';

@Module({
  imports: [TypeOrmModule.forFeature([Categoria, Producto]), RealtimeModule],
  controllers: [CatalogoController, CartaPublicaController],
  providers: [CatalogoService],
})
export class CatalogoModule {}
