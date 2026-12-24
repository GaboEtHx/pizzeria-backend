import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Configuracion } from './configuracion.entity';
import { ApiToken, ClienteCache } from './api-token.entity';

const TIPOS_VALIDOS = ['boleta', 'factura', 'sistema'];

@Injectable()
export class ConfigService {
  constructor(
    @InjectRepository(Configuracion) private cfgRepo: Repository<Configuracion>,
    @InjectRepository(ApiToken) private tokenRepo: Repository<ApiToken>,
    @InjectRepository(ClienteCache) private cacheRepo: Repository<ClienteCache>,
  ) {}

  // ── Configuración clave-valor (auth/boleta/factura/sistema) ──
  async get(clave: string) {
    const row = await this.cfgRepo.findOne({ where: { clave } });
    return row?.valor || {};
  }

  async set(clave: string, valor: Record<string, any>) {
    if (clave !== 'auth' && !TIPOS_VALIDOS.includes(clave)) throw new NotFoundException();
    await this.cfgRepo.manager.transaction(async (trx) => {
      if (clave === 'boleta' || clave === 'factura') {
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
  async nextCorrelativo(tipo: 'boleta' | 'factura'): Promise<number> {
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
  async nextNumeroComprobante(tipo: 'boleta' | 'factura'): Promise<string> {
    const cfg = await this.get(tipo);
    const n = await this.nextCorrelativo(tipo);
    const serie = cfg.serie || (tipo === 'boleta' ? 'B001' : 'F001');
    return `${serie}-${String(n).padStart(6, '0')}`;
  }

  // ── Tokens de API (DNI/RUC) ──
  allTokens() {
    return this.tokenRepo.find({ order: { createdAt: 'ASC' } });
  }

  async saveAllTokens(tokens: Array<Partial<ApiToken>>) {
    await this.tokenRepo.clear();
    const entities = tokens.map((t) =>
      this.tokenRepo.create({
        id: t.id || uuid(),
        proveedor: t.proveedor || 'apisperu',
        nombre: t.nombre || '',
        token: t.token || '',
        activo: t.activo ?? true,
      }),
    );
    await this.tokenRepo.save(entities);
    return { ok: true };
  }

  // ── Caché de clientes (DNI/RUC consultados) ──
  async getCliente(docKey: string) {
    const row = await this.cacheRepo.findOne({ where: { docKey } });
    return row?.datos || {};
  }

  async setCliente(docKey: string, datos: Record<string, any>) {
    await this.cacheRepo.save({ docKey, datos, updatedAt: new Date() });
    return { ok: true };
  }
}
