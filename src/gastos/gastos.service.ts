import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID as uuid } from 'crypto';
import { Gasto } from './gasto.entity';
import { Producto } from '../catalogo/producto.entity';
import { esBebida } from '../catalogo/control-stock';
import { CreateGastoDto, UpdateGastoDto } from './dto/gasto.dto';
import { JornadasService } from '../jornadas/jornadas.service';
import { esFechaValida, fechaLima, horaLima } from '../common/fecha-lima';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class GastosService {
  constructor(
    @InjectRepository(Gasto) private repo: Repository<Gasto>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    private realtime: RealtimeGateway,
    private jornadas: JornadasService,
  ) {}

  all() {
    return this.repo.find({ order: { createdAt: 'ASC' } });
  }

  async add(dto: CreateGastoDto, registradoPor: string) {
    const fecha = dto.fecha || fechaLima();
    if (!esFechaValida(fecha)) throw new BadRequestException('Fecha inválida');
    await this.jornadas.exigirAbierta(fecha);
    if (dto.productoId) {
      const p = await this.productos.findOne({ where: { id: dto.productoId } });
      if (!esBebida(p?.control)) throw new BadRequestException('Ese producto ya no lleva control de stock. Recarga la página');
    }
    const gasto = this.repo.create({
      id: uuid(),
      fecha,
      insumo: dto.insumo,
      cantidad: dto.cantidad,
      monto: dto.monto,
      hora: dto.hora || horaLima(),
      productoId: dto.productoId || null,
      unidades: dto.productoId ? dto.unidades : null,
      registradoPor,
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
