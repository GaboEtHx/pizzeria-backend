import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { JornadasService } from './jornadas.service';

@Controller('jornadas')
@UseGuards(JwtAuthGuard)
export class JornadasController {
  constructor(private jornadas: JornadasService) {}

  @Get()
  all() {
    return this.jornadas.all();
  }

  @Get(':fecha')
  get(@Param('fecha') fecha: string) {
    return this.jornadas.get(fecha);
  }

  @Put(':fecha')
  save(@Param('fecha') fecha: string, @Body() data: Record<string, any>) {
    return this.jornadas.save(fecha, data);
  }
}
