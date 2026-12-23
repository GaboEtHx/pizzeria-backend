import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Jornada } from './jornada.entity';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class JornadasService {
  constructor(
    @InjectRepository(Jornada) private repo: Repository<Jornada>,
    private realtime: RealtimeGateway,
  ) {}

  async all() {
    const rows = await this.repo.find();
    const map: Record<string, any> = {};
    for (const r of rows) map[r.fecha] = r;
    return map;
  }

  async get(fecha: string) {
    const r = await this.repo.findOne({ where: { fecha } });
    return r || {};
  }

  async save(fecha: string, data: Record<string, any>) {
    const estado = data.estado || 'abierta';
    const finalizadoAt = data.finalizadoAt || (estado === 'finalizada' ? new Date().toISOString() : undefined);
    const { estado: _e, finalizadoAt: _f, reabiertoAt, reabiertoPor, ...extra } = data;

    await this.repo.save({
      fecha,
      estado,
      finalizadoAt,
      reabiertoAt,
      reabiertoPor,
      datos: extra,
    });
    this.realtime.broadcast('jornada_actualizada', { fecha });
    return { ok: true };
  }
}
