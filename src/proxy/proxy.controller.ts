import {
  BadRequestException,
  Controller,
  Get,
  HttpException,
  Param,
  Query,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

const APIS_PERU_BASE = 'https://dniruc.apisperu.com/api/v1';

/**
 * Proxy para la consulta de DNI/RUC vía ApisPerú (equivalente a /proxy/dni y
 * /proxy/ruc del servidor Python original). El frontend nunca llama directo
 * a ApisPerú para no exponer el token en el navegador.
 */
@Controller('proxy')
@UseGuards(JwtAuthGuard)
export class ProxyController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'Sistema Pizzeria API (NestJS)' };
  }

  @Get('dni/:numero')
  dni(@Param('numero') numero: string, @Query('token') token: string) {
    return this.consultar('dni', numero, token);
  }

  @Get('ruc/:numero')
  ruc(@Param('numero') numero: string, @Query('token') token: string) {
    return this.consultar('ruc', numero, token);
  }

  private async consultar(tipo: 'dni' | 'ruc', numero: string, token: string) {
    if (!token) throw new BadRequestException('Token requerido');
    if (tipo === 'dni' && numero.length !== 8) throw new BadRequestException('DNI debe tener 8 dígitos');
    if (tipo === 'ruc' && numero.length !== 11) throw new BadRequestException('RUC debe tener 11 dígitos');

    const url = `${APIS_PERU_BASE}/${tipo}/${numero}?token=${encodeURIComponent(token)}`;
    try {
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'User-Agent': 'SistemaPizzeria/3.0-NestJS',
          Accept: 'application/json',
        },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new HttpException(body, res.status);
      return body;
    } catch (e) {
      if (e instanceof HttpException) throw e;
      throw new ServiceUnavailableException(`Sin conexión a ApisPerú: ${e.message}`);
    }
  }
}
