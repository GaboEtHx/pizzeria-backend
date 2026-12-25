import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ROLES_CAJA, Rol } from '../common/enums/rol.enum';
import { CurrentUser, JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { GastosService } from './gastos.service';
import { CreateGastoDto, UpdateGastoDto } from './dto/gasto.dto';

@Controller('gastos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(...ROLES_CAJA)
export class GastosController {
  constructor(private gastos: GastosService) {}

  @Get()
  all() {
    return this.gastos.all();
  }

  @Post()
  add(@Body() dto: CreateGastoDto, @CurrentUser() user: JwtPayloadUser) {
    return this.gastos.add(dto, user.username);
  }

  @Put(':id')
  @Roles(Rol.ADMIN, Rol.JEFE)
  update(@Param('id') id: string, @Body() dto: UpdateGastoDto) {
    return this.gastos.update(id, dto);
  }

  @Delete(':id')
  @Roles(Rol.ADMIN, Rol.JEFE)
  remove(@Param('id') id: string) {
    return this.gastos.remove(id);
  }
}
