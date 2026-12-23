import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { CurrentUser, JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { VentasService } from './ventas.service';
import { CreateVentaDto } from './dto/venta.dto';

@Controller('ventas')
@UseGuards(JwtAuthGuard, RolesGuard)
export class VentasController {
  constructor(private ventas: VentasService) {}

  @Get()
  all() {
    return this.ventas.all();
  }

  @Post()
  add(@Body() dto: CreateVentaDto, @CurrentUser() user: JwtPayloadUser) {
    return this.ventas.add(dto, user.nombre);
  }

  @Delete(':id')
  @Roles(Rol.ADMIN, Rol.JEFE) // Solo jefe/admin pueden borrar ventas del historial
  remove(@Param('id') id: string) {
    return this.ventas.remove(id);
  }
}
