import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Gasto } from './gasto.entity';
import { CreateGastoDto, UpdateGastoDto } from './dto/gasto.dto';
import { JornadasService } from '../jornadas/jornadas.service';
import { esFechaValida, fechaLima, horaLima } from '../common/fecha-lima';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class GastosService {
  constructor(
    @InjectRepository(Gasto) private repo: Repository<Gasto>,
    private realtime: RealtimeGateway,
    private jornadas: JornadasService,
  ) {}

  all() {
    return this.repo.find({ order: { createdAt: 'ASC' } });
  }

  async add(dto: CreateGastoDto, registradoPorDefault: string) {
    const fecha = dto.fecha || fechaLima();
    if (!esFechaValida(fecha)) throw new BadRequestException('Fecha inválida');
    await this.jornadas.exigirAbierta(fecha);
    const gasto = this.repo.create({
      id: uuid(),
      fecha,
      insumo: dto.insumo,
      cantidad: dto.cantidad,
      monto: dto.monto,
      hora: dto.hora || horaLima(),
      registradoPor: dto.registradoPor || registradoPorDefault,
    });
    await this.repo.save(gasto);
    this.realtime.broadcast('nuevo_gasto', { id: gasto.id });
    return { ok: true, id: gasto.id };
  }

  async update(id: string, dto: UpdateGastoDto) {
    await this.exigirGastoEditable(id);
    await this.repo.update({ id }, dto as any);
    this.realtime.broadcast('gasto_actualizado', { id });
    return { ok: true };
  }

  async remove(id: string) {
    await this.exigirGastoEditable(id);
    await this.repo.delete({ id });
    this.realtime.broadcast('gasto_eliminado', { id });
    return { ok: true };
  }

  private async exigirGastoEditable(id: string) {
    const gasto = await this.repo.findOne({ where: { id } });
    if (!gasto) throw new BadRequestException('El gasto ya no existe');
    await this.jornadas.exigirAbierta(gasto.fecha);
  }
}
