import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Venta } from './venta.entity';
import { CreateVentaDto } from './dto/venta.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { JornadasService } from '../jornadas/jornadas.service';
import { fechaLima, redondear } from '../common/fecha-lima';
import { ConfigService as PizzeriaConfigService } from '../config/config.service';

@Injectable()
export class VentasService {
  constructor(
    @InjectRepository(Venta) private repo: Repository<Venta>,
    private realtime: RealtimeGateway,
    private pizzeriaConfig: PizzeriaConfigService,
    private jornadas: JornadasService,
  ) {}

  all() {
    return this.repo.find({ order: { createdAt: 'ASC' } });
  }

  async add(dto: CreateVentaDto, cajeroNombre: string) {
    // Se valida todo ANTES de pedir el correlativo para no dejar saltos en la numeración
    await this.jornadas.exigirAbierta(fechaLima());
    const total = redondear(dto.items.reduce((s, i) => s + i.precio * i.cantidad, 0));
    const pagos = this.validarPagos(dto, total);
    if (dto.tipoComprobante === 'factura' && (!/^\d{11}$/.test(dto.clienteDocumento || '') || !dto.clienteNombre?.trim())) {
      throw new BadRequestException('La factura necesita un RUC de 11 dígitos y la razón social');
    }
    const sistema = await this.pizzeriaConfig.get('sistema');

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
      pagos,
      total,
      igv: Number(sistema.igv ?? 18),
    });
    await this.repo.save(venta);
    this.realtime.broadcast('nueva_venta', { id: venta.id });
    return { ok: true, id: venta.id, numeroComprobante, venta };
  }

  private validarPagos(dto: CreateVentaDto, total: number) {
    if (dto.metodoPago !== 'mixto') return null;
    const pagos = dto.pagos || [];
    if (pagos.length < 2 || new Set(pagos.map((p) => p.metodo)).size !== pagos.length) {
      throw new BadRequestException('Un pago mixto necesita al menos dos métodos distintos');
    }
    const suma = redondear(pagos.reduce((s, p) => s + p.monto, 0));
    if (suma !== total) {
      throw new BadRequestException(`Los pagos suman ${suma.toFixed(2)} y el total es ${total.toFixed(2)}`);
    }
    return pagos.map((p) => ({ metodo: p.metodo, monto: redondear(p.monto) }));
  }

  async remove(id: string) {
    const venta = await this.repo.findOne({ where: { id } });
    if (!venta) throw new BadRequestException('La venta ya no existe');
    await this.jornadas.exigirAbierta(fechaLima(venta.createdAt));
    await this.repo.delete({ id });
    this.realtime.broadcast('venta_eliminada', { id });
    return { ok: true };
  }
}
