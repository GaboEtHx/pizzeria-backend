import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

export interface VentaItem {
  productId: string;
  producto: string;
  precio: number;
  categoryId?: string;
  categoria?: string;
  cantidad: number;
}

@Entity('ventas')
export class Venta {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 50, name: 'numero_comprobante' })
  numeroComprobante: string;

  @Column('varchar', { length: 10, name: 'tipo_comprobante' })
  tipoComprobante: 'boleta' | 'factura';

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

  @Column('varchar', { length: 20, name: 'sunat_estado', default: 'PENDIENTE' })
  sunatEstado: string;

  @Column('simple-json', { name: 'items_json' })
  items: VentaItem[];

  @Column('double')
  total: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
