import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** Tabla clave-valor: 'auth' (pines legacy), 'boleta', 'factura', 'sistema'. */
@Entity('configuracion')
export class Configuracion {
  @PrimaryColumn('varchar', { length: 50 })
  clave: string;

  @Column('simple-json')
  valor: Record<string, any>;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;
}
