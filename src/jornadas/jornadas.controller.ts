import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { CurrentUser, JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { JornadasService } from './jornadas.service';
import { CerrarJornadaDto } from './dto/jornada.dto';

@Controller('jornadas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class JornadasController {
  constructor(private jornadas: JornadasService) {}

  @Get()
  all() {
    return this.jornadas.all();
  }

  /** Totales del día en vivo + el cierre guardado, si existe. */
  @Get(':fecha')
  get(@Param('fecha') fecha: string) {
    return this.jornadas.get(fecha);
  }

  @Post(':fecha/cerrar')
  cerrar(@Param('fecha') fecha: string, @Body() dto: CerrarJornadaDto, @CurrentUser() user: JwtPayloadUser) {
    return this.jornadas.cerrar(fecha, dto, user.nombre);
  }

  @Post(':fecha/reabrir')
  @Roles(Rol.ADMIN, Rol.JEFE) // El cajero cierra, pero no puede reabrir
  reabrir(@Param('fecha') fecha: string, @CurrentUser() user: JwtPayloadUser) {
    return this.jornadas.reabrir(fecha, user.nombre);
  }
}
