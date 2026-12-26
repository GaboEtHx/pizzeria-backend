import { Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule, ConfigService as NestConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Usuario } from './usuarios/usuario.entity';
import { Categoria } from './catalogo/categoria.entity';
import { Producto } from './catalogo/producto.entity';
import { Venta } from './ventas/venta.entity';
import { Pedido } from './pedidos/pedido.entity';
import { TelegramChat } from './telegram/telegram-chat.entity';
import { Gasto } from './gastos/gasto.entity';
import { Jornada } from './jornadas/jornada.entity';
import { StockIngreso } from './jornadas/stock-ingreso.entity';
import { Configuracion } from './config/configuracion.entity';
import { ApiToken, ClienteCache } from './config/api-token.entity';

import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { CatalogoModule } from './catalogo/catalogo.module';
import { VentasModule } from './ventas/ventas.module';
import { PedidosModule } from './pedidos/pedidos.module';
import { TelegramModule } from './telegram/telegram.module';
import { GastosModule } from './gastos/gastos.module';
import { JornadasModule } from './jornadas/jornadas.module';
import { ConfigModule as PizzeriaConfigModule } from './config/config.module';
import { ProxyModule } from './proxy/proxy.module';
import { RealtimeModule } from './realtime/realtime.module';
import { DatabaseModule } from './database/database.module';
import { MIGRACIONES } from './database/migrations';
import { seguridadMysql, validarEnv } from './common/env';

@Module({
  imports: [
    NestConfigModule.forRoot({ isGlobal: true, validate: validarEnv }),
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
        entities: [Usuario, Categoria, Producto, Venta, Pedido, TelegramChat, Gasto, Jornada, StockIngreso, Configuracion, ApiToken, ClienteCache],
        // Las tablas solo cambian con migraciones revisadas (src/database/migrations).
        // No volver a activar synchronize: puede borrar columnas con datos.
        synchronize: false,
        migrations: MIGRACIONES,
        migrationsRun: true,
        charset: 'utf8mb4_unicode_ci',
        ...seguridadMysql(config.get<string>('DB_HOST', 'localhost')),
      }),
    }),
    AuthModule,
    UsuariosModule,
    CatalogoModule,
    VentasModule,
    PedidosModule,
    TelegramModule,
    GastosModule,
    JornadasModule,
    PizzeriaConfigModule,
    ProxyModule,
    RealtimeModule,
    DatabaseModule,
  ],
})
export class AppModule {}
