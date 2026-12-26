import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

export interface VentaItem {
  productId: string;
  producto: string;
  precio: number;
  categoryId?: string;
  categoria?: string;
  cantidad: number;
  /** Stock que descontó (masa o bebida). Queda guardado aunque después cambie la carta. */
  control?: string | null;
}

/** simple: control interno del local, sin DNI y sin pasar por SUNAT. */
export type TipoComprobante = 'boleta' | 'factura' | 'simple';

export interface PagoVenta {
  metodo: string;
  monto: number;
}

@Entity('ventas')
export class Venta {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 50, name: 'numero_comprobante' })
  numeroComprobante: string;

  @Column('varchar', { length: 10, name: 'tipo_comprobante' })
  tipoComprobante: TipoComprobante;

  @Column('varchar', { length: 20, name: 'metodo_pago' })
  metodoPago: string;

  @Column('boolean', { default: false })
  delivery: boolean;

  @Column('text', { name: 'delivery_direccion', nullable: true })
  deliveryDireccion?: string;

  @Column('text', { name: 'delivery_referencia', nullable: true })
  deliveryReferencia?: string;

  @Column('text', { name: 'delivery_contacto', nullable: true })
  deliveryContacto?: string;

  @Column('text', { name: 'delivery_nombre', nullable: true })
  deliveryNombre?: string;

  @Column('text', { name: 'cliente_documento', nullable: true })
  clienteDocumento?: string;

  @Column('text', { name: 'cliente_nombre', nullable: true })
  clienteNombre?: string;

  @Column('text', { name: 'cliente_razon_social', nullable: true })
  clienteRazonSocial?: string;

  @Column('text', { nullable: true })
  cajero?: string;

  /** Mozo que tomó el pedido. Vacío si se vendió directo en caja. */
  @Column('varchar', { length: 150, nullable: true })
  mozo?: string | null;

  /** 'whatsapp' si llegó por el bot. Vacío: mozo o caja, según `mozo`. */
  @Column('varchar', { length: 20, nullable: true })
  origen?: string | null;

  /** Mesa o referencia para la cocina, p. ej. "Mesa 4". */
  @Column('varchar', { length: 60, nullable: true })
  mesa?: string | null;

  @Column('varchar', { length: 20, name: 'sunat_estado', default: 'PENDIENTE' })
  sunatEstado: string;

  @Column('simple-json', { name: 'items_json' })
  items: VentaItem[];

  /** Desglose cuando metodoPago = 'mixto'. Null en ventas con un solo método. */
  @Column('simple-json', { name: 'pagos_json', nullable: true })
  pagos?: PagoVenta[] | null;

  /** Lo que se cobró por llevarlo. Ya está sumado en `total`. */
  @Column('double', { name: 'costo_delivery', nullable: true })
  costoDelivery?: number | null;

  @Column('double')
  total: number;

  /** Cobrado hasta ahora: 0 = pendiente de pago, igual al total = pagado. Si se agrega algo después de pagar, queda en medio. */
  @Column('double', { name: 'monto_pagado', nullable: true })
  montoPagado?: number | null;

  /** Detalle de lo cobrado por método. */
  @Column('simple-json', { name: 'cobros_json', nullable: true })
  cobros?: PagoVenta[] | null;

  @Column('datetime', { name: 'pagado_at', precision: 6, nullable: true })
  pagadoAt?: Date | null;

  @Column('varchar', { length: 150, name: 'pagado_por', nullable: true })
  pagadoPor?: string | null;

  @Column('datetime', { name: 'editada_at', precision: 6, nullable: true })
  editadaAt?: Date | null;

  @Column('varchar', { length: 150, name: 'editada_por', nullable: true })
  editadaPor?: string | null;

  /** Tasa de IGV (%) vigente al vender, para que una reimpresión salga igual. */
  @Column('double', { nullable: true })
  igv?: number | null;

  /** Cuándo salió del local el delivery. */
  @Column('datetime', { name: 'salio_at', precision: 6, nullable: true })
  salioAt?: Date | null;

  @Column('varchar', { length: 150, name: 'salio_por', nullable: true })
  salioPor?: string | null;

  /** Una venta no se borra: se anula y queda quién, cuándo y por qué. */
  @Column('datetime', { name: 'anulada_at', precision: 6, nullable: true })
  anuladaAt?: Date | null;

  @Column('varchar', { length: 150, name: 'anulada_por', nullable: true })
  anuladaPor?: string | null;

  @Column('varchar', { length: 200, name: 'motivo_anulacion', nullable: true })
  motivoAnulacion?: string | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
