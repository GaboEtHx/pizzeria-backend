import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, Not, Repository } from 'typeorm';
import { randomUUID as uuid } from 'crypto';
import { Venta, VentaItem } from './venta.entity';
import { Producto } from '../catalogo/producto.entity';
import { CreateVentaDto } from './dto/venta.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { JornadasService } from '../jornadas/jornadas.service';
import { fechaLima, redondear } from '../common/fecha-lima';
import { ConfigService as PizzeriaConfigService } from '../config/config.service';

@Injectable()
export class VentasService {
  /** Avisa a quien atiende al cliente. Devuelve si alguien recibió el aviso. */
  private avisarSalida: (v: Venta) => Promise<boolean> = async () => false;

  constructor(
    @InjectRepository(Venta) private repo: Repository<Venta>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    private realtime: RealtimeGateway,
    private pizzeriaConfig: PizzeriaConfigService,
    private jornadas: JornadasService,
  ) {}

  alSalir(oyente: (v: Venta) => Promise<boolean>) {
    this.avisarSalida = oyente;
  }

  /** Ventas válidas. Las anuladas van aparte para que nunca sumen en caja ni en estadísticas. */
  all() {
    return this.repo.find({ where: { anuladaAt: IsNull() }, order: { createdAt: 'ASC' } });
  }

  anuladas() {
    return this.repo.find({ where: { anuladaAt: Not(IsNull()) }, order: { createdAt: 'ASC' } });
  }

  /** Comprueba lo que llega del navegador contra la carta. No guarda nada. */
  async revisar(dto: CreateVentaDto) {
    const items = await this.itemsDesdeCarta(dto);
    const costoDelivery = dto.delivery ? (dto.costoDelivery ?? null) : null;
    const total = redondear(items.reduce((s, i) => s + i.precio * i.cantidad, costoDelivery || 0));
    if (Math.abs(total - dto.total) > 0.005) {
      throw new ConflictException(`Los precios de la carta cambiaron: el total ahora es ${total.toFixed(2)}. Recarga la página y revisa el pedido`);
    }
    const pagos = this.validarPagos(dto, total);
    if (dto.tipoComprobante === 'factura' && (!/^\d{11}$/.test(dto.clienteDocumento || '') || !dto.clienteNombre?.trim())) {
      throw new BadRequestException('La factura necesita un RUC de 11 dígitos y la razón social');
    }
    return { items, total, pagos, costoDelivery };
  }

  /** `pedido`: viene de un mozo. La venta toma el id del pedido para no registrarlo dos veces. */
  async add(dto: CreateVentaDto, cajero: string, pedido?: { id: string; mozo: string; mesa: string | null; origen: string | null }) {
    // Se valida todo ANTES de pedir el correlativo para no dejar saltos en la numeración
    await this.jornadas.exigirAbierta(fechaLima());
    const previa = pedido && (await this.repo.findOne({ where: { id: pedido.id } }));
    if (previa) return { ok: true, id: previa.id, numeroComprobante: previa.numeroComprobante, venta: previa };
    const { items, total, pagos, costoDelivery } = await this.revisar(dto);
    const sistema = await this.pizzeriaConfig.get('sistema');

    // Correlativo atómico de boleta/factura (igual que ConfigDB.next_correlativo en Python)
    const numeroComprobante = await this.pizzeriaConfig.nextNumeroComprobante(dto.tipoComprobante);

    const venta = this.repo.create({
      id: pedido?.id ?? uuid(),
      numeroComprobante,
      tipoComprobante: dto.tipoComprobante,
      metodoPago: dto.metodoPago,
      delivery: !!dto.delivery,
      costoDelivery,
      deliveryDireccion: dto.deliveryDireccion,
      deliveryReferencia: dto.deliveryReferencia,
      deliveryContacto: dto.deliveryContacto,
      deliveryNombre: dto.deliveryNombre,
      clienteDocumento: dto.clienteDocumento,
      clienteNombre: dto.clienteNombre,
      clienteRazonSocial: dto.clienteRazonSocial,
      cajero,
      mozo: pedido?.mozo ?? null,
      origen: pedido?.origen ?? null,
      mesa: (dto.mesa ?? pedido?.mesa) || null,
      sunatEstado: 'PENDIENTE',
      items,
      pagos,
      total,
      igv: Number(sistema.igv ?? 18),
    });
    await this.repo.save(venta);
    this.realtime.broadcast('nueva_venta', { id: venta.id });
    return { ok: true, id: venta.id, numeroComprobante, venta };
  }

  /** Nombre, precio y categoría salen de la base, nunca de lo que mande el navegador. */
  private async itemsDesdeCarta(dto: CreateVentaDto): Promise<VentaItem[]> {
    const productos = await this.productos.find({
      where: { id: In(dto.items.map((i) => i.productId)) },
      relations: { categoria: true },
    });
    const porId = new Map(productos.map((p) => [p.id, p]));
    return dto.items.map(({ productId, cantidad }) => {
      const p = porId.get(productId);
      if (!p) throw new BadRequestException('Un producto del pedido ya no está en la carta. Quítalo y vuelve a agregarlo');
      return { productId, producto: p.nombre, precio: p.precio, categoryId: p.categoryId, categoria: p.categoria?.nombre, cantidad, control: p.control ?? null };
    });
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

  /** Marca que el delivery salió del local. Dos clics a la vez avisan una sola vez. */
  async salio(id: string, usuario: string) {
    const r = await this.repo.update({ id, delivery: true, anuladaAt: IsNull(), salioAt: IsNull() }, { salioAt: new Date(), salioPor: usuario });
    if (!r.affected) throw new ConflictException('Ese pedido ya salió, se anuló o no es delivery');
    this.realtime.broadcast('venta_actualizada', { id });
    const venta = await this.repo.findOneOrFail({ where: { id } });
    return { ok: true, avisado: await this.avisarSalida(venta).catch(() => false) };
  }

  async anular(id: string, motivo: string, usuario: string) {
    const venta = await this.repo.findOne({ where: { id } });
    if (!venta) throw new BadRequestException('La venta no existe');
    await this.jornadas.exigirAbierta(fechaLima(venta.createdAt));
    const r = await this.repo.update(
      { id, anuladaAt: IsNull() },
      { anuladaAt: new Date(), anuladaPor: usuario, motivoAnulacion: motivo },
    );
    if (!r.affected) throw new BadRequestException('La venta ya estaba anulada');
    this.realtime.broadcast('venta_anulada', { id });
    return { ok: true };
  }
}
