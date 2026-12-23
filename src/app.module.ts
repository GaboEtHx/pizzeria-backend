import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule, ConfigService as NestConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Usuario } from './usuarios/usuario.entity';
import { Categoria } from './catalogo/categoria.entity';
import { Producto } from './catalogo/producto.entity';
import { Venta } from './ventas/venta.entity';
import { Gasto } from './gastos/gasto.entity';
import { Jornada } from './jornadas/jornada.entity';
import { Configuracion } from './config/configuracion.entity';
import { ApiToken, ClienteCache } from './config/api-token.entity';

import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { CatalogoModule } from './catalogo/catalogo.module';
import { VentasModule } from './ventas/ventas.module';
import { GastosModule } from './gastos/gastos.module';
import { JornadasModule } from './jornadas/jornadas.module';
import { ConfigModule as PizzeriaConfigModule } from './config/config.module';
import { ProxyModule } from './proxy/proxy.module';
import { RealtimeModule } from './realtime/realtime.module';
import { DatabaseModule } from './database/database.module';

@Module({
  imports: [
    NestConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [NestConfigModule],
      inject: [NestConfigService],
      useFactory: (config: NestConfigService) => ({
        type: 'mysql',
        host: config.get<string>('DB_HOST', 'localhost'),
        port: config.get<number>('DB_PORT', 3306),
        username: config.get<string>('DB_USERNAME', 'pizzeria'),
        password: config.get<string>('DB_PASSWORD', ''),
        database: config.get<string>('DB_DATABASE', 'pizzeria_gabriel'),
        entities: [Usuario, Categoria, Producto, Venta, Gasto, Jornada, Configuracion, ApiToken, ClienteCache],
        synchronize: true, // Crea/actualiza tablas automáticamente (ideal para esta escala de proyecto)
        charset: 'utf8mb4_unicode_ci',
      }),
    }),
    AuthModule,
    UsuariosModule,
    CatalogoModule,
    VentasModule,
    GastosModule,
    JornadasModule,
    PizzeriaConfigModule,
    ProxyModule,
    RealtimeModule,
    DatabaseModule,
  ],
})
export class AppModule {}
