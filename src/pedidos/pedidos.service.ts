import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThanOrEqual, Repository } from 'typeorm';
import { randomUUID as uuid } from 'crypto';
import { JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { fechaLima, rangoDiaLima } from '../common/fecha-lima';
import { JornadasService } from '../jornadas/jornadas.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateVentaDto } from '../ventas/dto/venta.dto';
import { VentasService } from '../ventas/ventas.service';
import { GuardarPedidoDto } from './dto/pedido.dto';
import { EstadoPedido, Pedido } from './pedido.entity';

/** Lo que decidió caja sobre un pedido, para avisar a quien lo mandó. */
export interface Resolucion {
  origen: string | null;
  mozoId: string;
  cliente: string;
  comprobante?: string;
  total?: number;
  costoDelivery?: number | null;
  motivo?: string;
}

@Injectable()
export class PedidosService {
  private oyente: (r: Resolucion) => void = () => {};

  constructor(
    @InjectRepository(Pedido) private repo: Repository<Pedido>,
    private ventas: VentasService,
    private jornadas: JornadasService,
    private realtime: RealtimeGateway,
  ) {}

  alResolver(oyente: (r: Resolucion) => void) {
    this.oyente = oyente;
  }

  /** Quién tomó el pedido del que nació una venta. */
  async autorDe(ventaId: string) {
    return (await this.repo.findOne({ where: { id: ventaId } }))?.mozoId ?? null;
  }

  /** Los del mozo: todos los de hoy y los de antes que quedaron sin terminar. */
  mios(mozoId: string) {
    const { desde } = rangoDiaLima(fechaLima());
    return this.repo.find({
      where: [
        { mozoId, estado: In(['tomado', 'enviado']) },
        { mozoId, estado: 'en_caja', createdAt: MoreThanOrEqual(desde) },
      ],
      order: { createdAt: 'DESC' },
    });
  }

  /** Los que esperan en caja, el más antiguo primero. */
  pendientes() {
    return this.repo.find({ where: { estado: 'enviado' }, order: { enviadoAt: 'ASC' } });
  }

  async crear(dto: GuardarPedidoDto, user: JwtPayloadUser, extra?: { id: string; origen: string }) {
    const pedido = this.repo.create({ id: extra?.id ?? uuid(), origen: extra?.origen ?? null, mozoId: user.sub, mozo: user.nombre, ...(await this.contenido(dto)) });
    await this.repo.save(pedido);
    this.avisar(pedido.id);
    return { ok: true, pedido };
  }

  async editar(id: string, dto: GuardarPedidoDto, user: JwtPayloadUser) {
    await this.cambiar(id, 'tomado', await this.contenido(dto), user.sub);
    return { ok: true };
  }

  async enviar(id: string, user: JwtPayloadUser) {
    await this.jornadas.exigirAbierta(fechaLima());
    await this.cambiar(id, 'tomado', { estado: 'enviado', enviadoAt: new Date(), motivoDevolucion: null }, user.sub);
    return { ok: true };
  }

  /** El mozo lo retira de caja para corregirlo, si todavía no lo aceptaron. */
  async recuperar(id: string, user: JwtPayloadUser) {
    await this.cambiar(id, 'enviado', { estado: 'tomado', enviadoAt: null }, user.sub);
    return { ok: true };
  }

  async cancelar(id: string, user: JwtPayloadUser) {
    await this.cambiar(id, 'tomado', { estado: 'cancelado' }, user.sub);
    return { ok: true };
  }

  /** El del mozo vuelve a su lista para corregirlo. El de WhatsApp se cancela: se corrige el mensaje y se pega otra vez. */
  async devolver(id: string, motivo: string) {
    const pedido = await this.repo.findOne({ where: { id } });
    if (!pedido) throw this.yaCambio();
    const estado = pedido.origen === 'whatsapp' ? 'cancelado' : 'tomado';
    await this.cambiar(id, 'enviado', { estado, enviadoAt: null, motivoDevolucion: motivo });
    this.oyente({ origen: pedido.origen, mozoId: pedido.mozoId, cliente: pedido.datos.clienteNombre || '', motivo });
    return { ok: true };
  }

  /**
   * Convierte el pedido en venta. La fila queda bloqueada mientras tanto y la venta usa el id
   * del pedido, así dos clics o dos cajas a la vez nunca lo registran dos veces.
   */
  async aceptar(id: string, dto: CreateVentaDto, cajero: string) {
    const { res, pedido } = await this.repo.manager.transaction(async (trx) => {
      const pedido = await trx.findOne(Pedido, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (pedido?.estado !== 'enviado') throw this.yaCambio();
      const venta = await this.ventas.add(dto, cajero, { id, mozo: pedido.mozo, mesa: pedido.mesa, origen: pedido.origen });
      await trx.update(Pedido, { id }, { estado: 'en_caja', aceptadoAt: new Date() });
      return { res: venta, pedido };
    });
    this.avisar(id);
    const { venta } = res;
    this.oyente({ origen: pedido.origen, mozoId: pedido.mozoId, cliente: venta.clienteNombre || '', comprobante: venta.numeroComprobante, total: venta.total, costoDelivery: venta.costoDelivery });
    return res;
  }

  private async contenido(dto: GuardarPedidoDto) {
    await this.jornadas.exigirAbierta(fechaLima());
    const { items, total, pagos, costoDelivery } = await this.ventas.revisar(dto);
    const { tipoComprobante, metodoPago, delivery, deliveryDireccion, deliveryContacto, clienteDocumento, clienteNombre } = dto;
    return {
      mesa: dto.mesa || null,
      datos: { tipoComprobante, metodoPago, pagos, delivery: !!delivery, costoDelivery, deliveryDireccion, deliveryContacto, clienteDocumento, clienteNombre },
      items,
      total,
      estado: (dto.enviar ? 'enviado' : 'tomado') as EstadoPedido,
      enviadoAt: dto.enviar ? new Date() : null,
      ...(dto.enviar && { motivoDevolucion: null }),
    };
  }

  /** Solo cambia si sigue en el estado esperado (y es de ese mozo). */
  private async cambiar(id: string, desde: EstadoPedido, cambios: Partial<Pedido>, mozoId?: string) {
    const r = await this.repo.update({ id, estado: desde, ...(mozoId && { mozoId }) }, cambios as any);
    if (!r.affected) throw this.yaCambio();
    this.avisar(id);
  }

  private yaCambio() {
    return new ConflictException('El pedido ya cambió de estado. Revisa la lista');
  }

  private avisar(id: string) {
    this.realtime.broadcast('pedido_actualizado', { id });
  }
}
