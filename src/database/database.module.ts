import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from '../usuarios/usuario.entity';
import { Categoria } from '../catalogo/categoria.entity';
import { Producto } from '../catalogo/producto.entity';
import { Configuracion } from '../config/configuracion.entity';
import { ApiToken } from '../config/api-token.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [TypeOrmModule.forFeature([Usuario, Categoria, Producto, Configuracion, ApiToken])],
  providers: [SeedService],
})
export class DatabaseModule {}
