import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { ConfigService } from './config.service';
import { TokenApisPeruDto } from './dto/token.dto';

@Controller('config')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ConfigController {
  constructor(private cfg: ConfigService) {}

  @Get(':tipo')
  getTipo(@Param('tipo') tipo: string) {
    return this.cfg.get(tipo);
  }

  @Put(':tipo')
  @Roles(Rol.ADMIN)
  setTipo(@Param('tipo') tipo: string, @Body() data: Record<string, any>) {
    return this.cfg.set(tipo, data);
  }
}

@Controller('tokens-api')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class ApiTokensController {
  constructor(private cfg: ConfigService) {}

  /** Solo dice si hay token; el valor no se devuelve ni al administrador. */
  @Get()
  async estado() {
    return { configurado: !!(await this.cfg.tokenApisPeru()) };
  }

  @Put()
  guardar(@Body() dto: TokenApisPeruDto) {
    return this.cfg.guardarTokenApisPeru(dto.token);
  }
}
