import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID as uuid } from 'crypto';
import { Configuracion } from './configuracion.entity';
import type { TipoComprobante } from '../ventas/venta.entity';
import { ApiToken, ClienteCache } from './api-token.entity';

const COMPROBANTE = ['ruc', 'razonSocial', 'direccion', 'telefono', 'email', 'serie', 'correlativo', 'leyenda'];
/** Únicos datos que se guardan y se devuelven de cada tipo. No agregar secretos: los lee cualquier rol. */
const CAMPOS: Record<string, string[]> = {
  boleta: COMPROBANTE,
  factura: COMPROBANTE,
  simple: ['serie', 'correlativo'], // el resto sale de la boleta
  sistema: ['pdfFolder', 'autoPrint', 'printerName', 'currency', 'igv'],
};

const soloCampos = (clave: string, valor: Record<string, any>) =>
  Object.fromEntries(CAMPOS[clave].filter((k) => valor?.[k] !== undefined).map((k) => [k, valor[k]]));

@Injectable()
export class ConfigService {
  constructor(
    @InjectRepository(Configuracion) private cfgRepo: Repository<Configuracion>,
    @InjectRepository(ApiToken) private tokenRepo: Repository<ApiToken>,
    @InjectRepository(ClienteCache) private cacheRepo: Repository<ClienteCache>,
  ) {}

  // ── Configuración clave-valor (boleta/factura/sistema) ──
  async get(clave: string): Promise<Record<string, any>> {
    if (!CAMPOS[clave]) throw new NotFoundException();
    const row = await this.cfgRepo.findOne({ where: { clave } });
    return soloCampos(clave, row?.valor);
  }

  async set(clave: string, datos: Record<string, any>) {
    if (!CAMPOS[clave]) throw new NotFoundException();
    const valor = soloCampos(clave, datos);
    if (clave === 'sistema' && !(Number(valor.igv) >= 0 && Number(valor.igv) < 100)) {
      throw new BadRequestException('El IGV debe estar entre 0 y 99');
    }
    await this.cfgRepo.manager.transaction(async (trx) => {
      if (clave !== 'sistema') {
        // Si se vendió mientras el admin editaba, no retroceder la numeración de la misma serie
        const row = await trx.findOne(Configuracion, { where: { clave }, lock: { mode: 'pessimistic_write' } });
        const actual = Number(row?.valor?.correlativo || 1);
        const nuevo = Math.floor(Number(valor.correlativo) || 1);
        valor.correlativo = row?.valor?.serie === valor.serie ? Math.max(actual, nuevo) : Math.max(1, nuevo);
      }
      await trx.save(Configuracion, { clave, valor });
    });
    return { ok: true };
  }

  /** Avanza y retorna el correlativo de boleta/factura de forma atómica (equivalente a ConfigDB.next_correlativo). */
  async nextCorrelativo(tipo: TipoComprobante): Promise<number> {
    return this.cfgRepo.manager.transaction(async (trx) => {
      const row = await trx.findOne(Configuracion, {
        where: { clave: tipo },
        lock: { mode: 'pessimistic_write' }, // dos cajas a la vez nunca repiten número
      });
      const cfg = row?.valor || {};
      const n = Number(cfg.correlativo || 1);
      cfg.correlativo = n + 1;
      await trx.save(Configuracion, { clave: tipo, valor: cfg });
      return n;
    });
  }

  /** Arma "SERIE-000123" para el número de comprobante de una venta nueva. */
  async nextNumeroComprobante(tipo: TipoComprobante): Promise<string> {
    const cfg = await this.get(tipo);
    const n = await this.nextCorrelativo(tipo);
    const serie = cfg.serie || { boleta: 'B001', factura: 'F001', simple: 'P001' }[tipo];
    return `${serie}-${String(n).padStart(6, '0')}`;
  }

  // ── Token de ApisPerú (DNI/RUC). Nunca sale del servidor. ──
  async tokenApisPeru(): Promise<string> {
    const row = await this.tokenRepo.findOne({ where: { proveedor: 'apisperu', activo: true }, order: { createdAt: 'ASC' } });
    return row?.token || process.env.APISPERU_TOKEN || '';
  }

  async guardarTokenApisPeru(token: string) {
    const row = await this.tokenRepo.findOne({ where: { proveedor: 'apisperu' }, order: { createdAt: 'ASC' } });
    await this.tokenRepo.save({
      ...(row || { id: uuid(), proveedor: 'apisperu', nombre: 'ApisPerú Principal' }),
      token: token.trim(),
      activo: true,
    });
    return { ok: true };
  }

  // ── Clientes ya consultados, para no gastar consultas repetidas ──
  async getCliente(docKey: string) {
    const row = await this.cacheRepo.findOne({ where: { docKey } });
    return row?.datos || null;
  }

  async setCliente(docKey: string, datos: Record<string, any>) {
    await this.cacheRepo.save({ docKey, datos, updatedAt: new Date() });
  }
}
