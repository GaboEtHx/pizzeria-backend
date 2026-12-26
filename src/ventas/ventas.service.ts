import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, In, IsNull, Not, Repository } from 'typeorm';
import { randomUUID as uuid } from 'crypto';
import { PagoVenta, Venta, VentaItem } from './venta.entity';
import { cobrosDe, comoPago, saldoDe, sumar } from './cobros';
import { Pedido } from '../pedidos/pedido.entity';
import { Producto } from '../catalogo/producto.entity';
import { CreateVentaDto } from './dto/venta.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { JornadasService } from '../jornadas/jornadas.service';
import { fechaLima, redondear } from '../common/fecha-lima';
import { ConfigService as PizzeriaConfigService } from '../config/config.service';

/** Qué se agregó y qué se quitó, para que la cocina no repita lo que ya preparó. */
function diferencia(antes: VentaItem[], ahora: VentaItem[]) {
  const cuantos = (lista: VentaItem[], id: string) => lista.filter((i) => i.productId === id).reduce((s, i) => s + i.cantidad, 0);
  const falta = (a: VentaItem[], b: VentaItem[]) => {
    const vistos = new Set<string>();
    return a
      .filter((i) => !vistos.has(i.productId) && vistos.add(i.productId))
      .map((i) => ({ ...i, cantidad: cuantos(a, i.productId) - cuantos(b, i.productId) }))
      .filter((i) => i.cantidad > 0);
  };
  return { agregados: falta(ahora, antes), quitados: falta(antes, ahora) };
}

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
    if (dto.tipoComprobante === 'simple' && !dto.clienteNombre?.trim()) throw new BadRequestException('El pedido simple necesita un nombre de referencia');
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
      sunatEstado: dto.tipoComprobante === 'simple' ? 'NO_APLICA' : 'PENDIENTE',
      items,
      pagos,
      total,
      montoPagado: 0, // pendiente de pago hasta que lo marquen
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

  /** Venta que todavía se puede tocar, bloqueada mientras dure el cambio. */
  private async cambiar<T>(id: string, hacer: (v: Venta, guardar: (c: Partial<Venta>) => Promise<unknown>, trx: EntityManager) => Promise<T>) {
    const r = await this.repo.manager.transaction(async (trx) => {
      const v = await trx.findOne(Venta, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!v || v.anuladaAt) throw new ConflictException('La venta no existe o está anulada');
      await this.jornadas.exigirAbierta(fechaLima(v.createdAt));
      const extra = await hacer(v, (c) => trx.update(Venta, { id }, c as any), trx);
      return { ok: true, venta: await trx.findOneOrFail(Venta, { where: { id } }), ...extra };
    });
    this.realtime.broadcast('venta_actualizada', { id });
    return r;
  }

  /**
   * Cambia lo que se pidió, con el mismo número de comprobante. Lo ya cobrado se respeta:
   * si se agrega algo, queda pendiente solo la diferencia.
   */
  editar(id: string, dto: CreateVentaDto, usuario: string) {
    return this.cambiar(id, async (v, guardar, trx) => {
      if (!['PENDIENTE', 'NO_APLICA'].includes(v.sunatEstado)) throw new BadRequestException('Este comprobante ya se envió a SUNAT y no se puede editar');
      // El tipo no cambia, porque el número es de su serie. El pago se confirma al cobrar
      const { items, total, costoDelivery } = await this.revisar({ ...dto, tipoComprobante: v.tipoComprobante, metodoPago: 'efectivo', pagos: undefined });
      const cobrado = cobrosDe(v);
      const saldo = redondear(total - sumar(cobrado));
      if (saldo < 0) {
        throw new BadRequestException(`El cliente ya pagó ${sumar(cobrado).toFixed(2)} y el nuevo total es ${total.toFixed(2)}. Quita primero la marca de pagado, devuelve la diferencia y vuelve a cobrar`);
      }
      const previsto = v.metodoPago === 'mixto' ? 'efectivo' : v.metodoPago;
      const { metodoPago, pagos } = comoPago([...cobrado, { metodo: previsto, monto: saldo }]);
      await guardar({
        items,
        total,
        costoDelivery,
        metodoPago,
        pagos,
        cobros: cobrado.length ? cobrado : null,
        montoPagado: sumar(cobrado),
        ...(saldo > 0 && { pagadoAt: null, pagadoPor: null }),
        delivery: !!dto.delivery,
        deliveryDireccion: (dto.deliveryDireccion ?? null) as string,
        deliveryContacto: (dto.deliveryContacto ?? null) as string,
        clienteDocumento: (dto.clienteDocumento ?? null) as string,
        clienteNombre: (dto.clienteNombre ?? null) as string,
        mesa: dto.mesa || null,
        editadaAt: new Date(),
        editadaPor: usuario,
      });
      // Si nació de un mozo, que él también vea el pedido como quedó
      await trx.update(Pedido, { id }, { items, total, mesa: dto.mesa || null });
      return { cambios: diferencia(v.items, items) };
    });
  }

  /** Cobra lo que falta. */
  cobrar(id: string, pagos: PagoVenta[], usuario: string) {
    return this.cambiar(id, async (v, guardar) => {
      const saldo = saldoDe(v);
      if (saldo <= 0) throw new ConflictException('Esta venta ya está pagada');
      if (sumar(pagos) !== saldo) throw new BadRequestException(`Falta cobrar ${saldo.toFixed(2)} y los montos suman ${sumar(pagos).toFixed(2)}. Revisa la venta`);
      const pago = comoPago([...cobrosDe(v), ...pagos]);
      await guardar({ cobros: pago.lista, montoPagado: v.total, metodoPago: pago.metodoPago, pagos: pago.pagos, pagadoAt: new Date(), pagadoPor: usuario });
    });
  }

  /** Vuelve a "pendiente de pago" (se marcó por error o hay que devolver). */
  quitarCobro(id: string) {
    return this.cambiar(id, (_v, guardar) => guardar({ cobros: null, montoPagado: 0, pagadoAt: null, pagadoPor: null }).then(() => undefined));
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
