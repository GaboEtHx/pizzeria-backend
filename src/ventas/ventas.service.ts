import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Venta } from './venta.entity';
import { CreateVentaDto } from './dto/venta.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ConfigService as PizzeriaConfigService } from '../config/config.service';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta) private repo: Repository<Venta>,
    private realtime: RealtimeGateway,
    private pizzeriaConfig: PizzeriaConfigService,
  ) {}

  all() {
    return this.repo.find({ order: { createdAt: 'ASC' } });
  }

  async add(dto: CreateVentaDto, cajeroNombre: string) {
    // Correlativo atómico de boleta/factura (igual que ConfigDB.next_correlativo en Python)
    const numeroComprobante =
      dto.numeroComprobante || (await this.pizzeriaConfig.nextNumeroComprobante(dto.tipoComprobante));

    const venta = this.repo.create({
      id: uuid(),
      numeroComprobante,
      tipoComprobante: dto.tipoComprobante,
      metodoPago: dto.metodoPago,
      delivery: !!dto.delivery,
      deliveryDireccion: dto.deliveryDireccion,
      deliveryReferencia: dto.deliveryReferencia,
      deliveryContacto: dto.deliveryContacto,
      deliveryNombre: dto.deliveryNombre,
      clienteDocumento: dto.clienteDocumento,
      clienteNombre: dto.clienteNombre,
      clienteRazonSocial: dto.clienteRazonSocial,
      cajero: dto.cajero || cajeroNombre,
      sunatEstado: 'PENDIENTE',
      items: dto.items,
      total: dto.total,
    });
    await this.repo.save(venta);
    this.realtime.broadcast('nueva_venta', venta as any);
    return { ok: true, id: venta.id, numeroComprobante };
  }

  async remove(id: string) {
    await this.repo.delete({ id });
    this.realtime.broadcast('venta_eliminada', { id });
    return { ok: true };
  }
}
