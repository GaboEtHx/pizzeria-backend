import {
  BadRequestException,
  Controller,
  Get,
  Logger,
  NotFoundException,
  Param,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { ConfigService } from '../config/config.service';

const APIS_PERU_BASE = 'https://dniruc.apisperu.com/api/v1';

/**
 * Consulta de DNI/RUC en ApisPerú. El token lo pone el servidor: el navegador
 * manda solo el número y recibe solo el nombre.
 */
@Controller('proxy')
@UseGuards(JwtAuthGuard)
export class ProxyController {
  private readonly logger = new Logger(ProxyController.name);

  constructor(private cfg: ConfigService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'Sistema Pizzeria API (NestJS)' };
  }

  @Get('dni/:numero')
  async dni(@Param('numero') numero: string) {
    if (!/^\d{8}$/.test(numero)) throw new BadRequestException('DNI debe tener 8 dígitos');
    return this.buscar('dni', numero, 'nombre', (r) =>
      [r?.nombres, r?.apellidoPaterno, r?.apellidoMaterno].filter(Boolean).join(' '),
    );
  }

  @Get('ruc/:numero')
  async ruc(@Param('numero') numero: string) {
    if (!/^\d{11}$/.test(numero)) throw new BadRequestException('RUC debe tener 11 dígitos');
    return this.buscar('ruc', numero, 'razonSocial', (r) => r?.razonSocial);
  }

  private async buscar(tipo: 'dni' | 'ruc', numero: string, campo: string, extraer: (r: any) => string) {
    const clave = `${tipo}-${numero}`;
    const guardado = await this.cfg.getCliente(clave);
    if (guardado?.[campo]) return { [campo]: guardado[campo] };

    const valor = extraer(await this.consultar(tipo, numero));
    if (!valor) throw new NotFoundException(`No se encontró el ${tipo.toUpperCase()}`);
    await this.cfg.setCliente(clave, { [campo]: valor });
    return { [campo]: valor };
  }

  private async consultar(tipo: 'dni' | 'ruc', numero: string) {
    const token = await this.cfg.tokenApisPeru();
    if (!token) throw new ServiceUnavailableException('Falta el token de ApisPerú. El administrador lo pone en Configuración');

    let res: Response;
    try {
      res = await fetch(`${APIS_PERU_BASE}/${tipo}/${numero}?token=${encodeURIComponent(token)}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new ServiceUnavailableException('Sin conexión con ApisPerú');
    }
    if (res.ok) return res.json().catch(() => null);
    if (res.status === 404 || res.status === 422) return null;
    // No se reenvía el 401 de ApisPerú: el frontend creería que venció la sesión del cajero
    this.logger.warn(`ApisPerú respondió ${res.status}`);
    throw new ServiceUnavailableException(
      res.status === 401 || res.status === 403 ? 'ApisPerú rechazó el token. Revísalo en Configuración' : 'ApisPerú no está disponible',
    );
  }
}
