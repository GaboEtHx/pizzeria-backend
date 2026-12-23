import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Gasto } from './gasto.entity';
import { CreateGastoDto, UpdateGastoDto } from './dto/gasto.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class GastosService {
  constructor(
    @InjectRepository(Gasto) private repo: Repository<Gasto>,
    private realtime: RealtimeGateway,
  ) {}

  all() {
    return this.repo.find({ order: { createdAt: 'ASC' } });
  }

  async add(dto: CreateGastoDto, registradoPorDefault: string) {
    const now = new Date();
    const gasto = this.repo.create({
      id: uuid(),
      fecha: dto.fecha || now.toISOString().slice(0, 10),
      insumo: dto.insumo,
      cantidad: dto.cantidad,
      monto: dto.monto,
      hora: dto.hora || now.toTimeString().slice(0, 5),
      registradoPor: dto.registradoPor || registradoPorDefault,
    });
    await this.repo.save(gasto);
    this.realtime.broadcast('nuevo_gasto', gasto as any);
    return { ok: true, id: gasto.id };
  }

  async update(id: string, dto: UpdateGastoDto) {
    await this.repo.update({ id }, dto as any);
    this.realtime.broadcast('gasto_actualizado', { id });
    return { ok: true };
  }

  async remove(id: string) {
    await this.repo.delete({ id });
    this.realtime.broadcast('gasto_eliminado', { id });
    return { ok: true };
  }
}
