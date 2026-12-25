import { Body, Controller, Get, HttpCode, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ROLES_CAJA, Rol } from '../common/enums/rol.enum';
import { CurrentUser, JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { CreateVentaDto } from '../ventas/dto/venta.dto';
import { DevolverPedidoDto, GuardarPedidoDto } from './dto/pedido.dto';
import { PedidosService } from './pedidos.service';

@Controller('pedidos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.MOZO)
export class PedidosController {
  constructor(private pedidos: PedidosService) {}

  // ── Mozo: solo sus propios pedidos ──
  @Get('mios')
  mios(@CurrentUser() user: JwtPayloadUser) {
    return this.pedidos.mios(user.sub);
  }

  @Post()
  crear(@Body() dto: GuardarPedidoDto, @CurrentUser() user: JwtPayloadUser) {
    return this.pedidos.crear(dto, user);
  }

  @Put(':id')
  editar(@Param('id') id: string, @Body() dto: GuardarPedidoDto, @CurrentUser() user: JwtPayloadUser) {
    return this.pedidos.editar(id, dto, user);
  }

  @Post(':id/enviar')
  @HttpCode(200)
  enviar(@Param('id') id: string, @CurrentUser() user: JwtPayloadUser) {
    return this.pedidos.enviar(id, user);
  }

  @Post(':id/recuperar')
  @HttpCode(200)
  recuperar(@Param('id') id: string, @CurrentUser() user: JwtPayloadUser) {
    return this.pedidos.recuperar(id, user);
  }

  @Post(':id/cancelar')
  @HttpCode(200)
  cancelar(@Param('id') id: string, @CurrentUser() user: JwtPayloadUser) {
    return this.pedidos.cancelar(id, user);
  }

  // ── Caja ──
  @Get('pendientes')
  @Roles(...ROLES_CAJA)
  pendientes() {
    return this.pedidos.pendientes();
  }

  @Post(':id/aceptar')
  @Roles(...ROLES_CAJA)
  aceptar(@Param('id') id: string, @Body() dto: CreateVentaDto, @CurrentUser() user: JwtPayloadUser) {
    return this.pedidos.aceptar(id, dto, user.username);
  }

  @Post(':id/devolver')
  @HttpCode(200)
  @Roles(...ROLES_CAJA)
  devolver(@Param('id') id: string, @Body() dto: DevolverPedidoDto) {
    return this.pedidos.devolver(id, dto.motivo);
  }
}
