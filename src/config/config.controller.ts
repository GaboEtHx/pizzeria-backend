import { Body, Controller, Get, NotFoundException, Param, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { ConfigService } from './config.service';

const TIPOS_VALIDOS = ['boleta', 'factura', 'sistema'];

@Controller('config')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ConfigController {
  constructor(private cfg: ConfigService) {}

  @Get('auth')
  @Roles(Rol.ADMIN)
  getAuth() {
    return this.cfg.get('auth');
  }

  @Put('auth')
  @Roles(Rol.ADMIN)
  setAuth(@Body() data: Record<string, any>) {
    return this.cfg.set('auth', data);
  }

  @Get(':tipo')
  getTipo(@Param('tipo') tipo: string) {
    if (!TIPOS_VALIDOS.includes(tipo)) throw new NotFoundException();
    return this.cfg.get(tipo);
  }

  @Put(':tipo')
  @Roles(Rol.ADMIN)
  setTipo(@Param('tipo') tipo: string, @Body() data: Record<string, any>) {
    if (!TIPOS_VALIDOS.includes(tipo)) throw new NotFoundException();
    return this.cfg.set(tipo, data);
  }

  @Put(':tipo/next-correlativo')
  nextCorrelativo(@Param('tipo') tipo: 'boleta' | 'factura') {
    return this.cfg.nextCorrelativo(tipo).then((n) => ({ correlativo: n }));
  }
}

@Controller('tokens-api')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ApiTokensController {
  constructor(private cfg: ConfigService) {}

  @Get()
  all() {
    return this.cfg.allTokens();
  }

  @Put()
  @Roles(Rol.ADMIN)
  saveAll(@Body() tokens: any[]) {
    return this.cfg.saveAllTokens(tokens);
  }
}

@Controller('cliente-cache')
@UseGuards(JwtAuthGuard)
export class ClienteCacheController {
  constructor(private cfg: ConfigService) {}

  @Get(':docKey')
  get(@Param('docKey') docKey: string) {
    return this.cfg.getCliente(docKey);
  }

  @Put(':docKey')
  set(@Param('docKey') docKey: string, @Body() datos: Record<string, any>) {
    return this.cfg.setCliente(docKey, datos);
  }
}
