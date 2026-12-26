import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ROLES_CAJA, Rol } from '../common/enums/rol.enum';
import { CurrentUser, JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { VentasService } from './ventas.service';
import { AnularVentaDto, CobrarVentaDto, CreateVentaDto } from './dto/venta.dto';

@Controller('ventas')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ROLES_CAJA)
export class VentasController {
  constructor(private ventas: VentasService) {}

  @Get()
  all() {
    return this.ventas.all();
  }

  @Get('anuladas')
  @Roles(Rol.ADMIN, Rol.JEFE)
  anuladas() {
    return this.ventas.anuladas();
  }

  @Post()
  add(@Body() dto: CreateVentaDto, @CurrentUser() user: JwtPayloadUser) {
    return this.ventas.add(dto, user.username);
  }

  @Put(':id')
  editar(@Param('id') id: string, @Body() dto: CreateVentaDto, @CurrentUser() user: JwtPayloadUser) {
    return this.ventas.editar(id, dto, user.username);
  }

  @Post(':id/cobro')
  @HttpCode(200)
  cobrar(@Param('id') id: string, @Body() dto: CobrarVentaDto, @CurrentUser() user: JwtPayloadUser) {
    return this.ventas.cobrar(id, dto.pagos, user.username);
  }

  @Delete(':id/cobro')
  quitarCobro(@Param('id') id: string) {
    return this.ventas.quitarCobro(id);
  }

  @Post(':id/salio')
  @HttpCode(200)
  salio(@Param('id') id: string, @CurrentUser() user: JwtPayloadUser) {
    return this.ventas.salio(id, user.username);
  }

  @Post(':id/anular')
  @Roles(Rol.ADMIN, Rol.JEFE)
  anular(@Param('id') id: string, @Body() dto: AnularVentaDto, @CurrentUser() user: JwtPayloadUser) {
    return this.ventas.anular(id, dto.motivo, user.username);
  }
}
