import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import type { PagoVenta, TipoComprobante, VentaItem } from '../ventas/venta.entity';

/** tomado: solo lo ve el mozo · enviado: espera en caja · en_caja: aceptado, ya es una venta · cancelado */
export type EstadoPedido = 'tomado' | 'enviado' | 'en_caja' | 'cancelado';

/** Lo mismo que se llena al vender. */
export interface DatosPedido {
  tipoComprobante: TipoComprobante;
  metodoPago: string;
  pagos?: PagoVenta[] | null;
  delivery?: boolean;
  /** null: el mozo no lo sabía, lo pone caja */
  costoDelivery?: number | null;
  deliveryDireccion?: string;
  deliveryContacto?: string;
  clienteDocumento?: string;
  clienteNombre?: string;
}

/** Pedido que toma un mozo. Al aceptarlo en caja nace una venta con este mismo id. */
@Entity('pedidos')
export class Pedido {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 20 })
  estado: EstadoPedido;

  @Column('varchar', { length: 60, nullable: true })
  mesa: string | null;

  @Column('varchar', { length: 36, name: 'mozo_id' })
  mozoId: string;

  @Column('varchar', { length: 150 })
  mozo: string;

  /** 'whatsapp' si lo mandó el bot. Vacío si se tomó en el sistema. */
  @Column('varchar', { length: 20, nullable: true })
  origen: string | null;

  @Column('simple-json', { name: 'datos_json' })
  datos: DatosPedido;

  @Column('simple-json', { name: 'items_json' })
  items: VentaItem[];

  @Column('double')
  total: number;

  /** Por qué caja lo devolvió. Se borra al volver a enviarlo. */
  @Column('varchar', { length: 200, name: 'motivo_devolucion', nullable: true })
  motivoDevolucion: string | null;

  @Column('datetime', { name: 'enviado_at', precision: 6, nullable: true })
  enviadoAt: Date | null;

  @Column('datetime', { name: 'aceptado_at', precision: 6, nullable: true })
  aceptadoAt: Date | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
