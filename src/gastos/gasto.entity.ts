import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('gastos')
export class Gasto {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 10 })
  fecha: string; // YYYY-MM-DD

  @Column('varchar', { length: 200 })
  insumo: string;

  @Column('varchar', { length: 100, nullable: true })
  cantidad?: string;

  @Column('double')
  monto: number;

  /** Si el gasto fue comprar gaseosas: cuál y cuántas. Se suman al stock del día. */
  @Column('varchar', { length: 36, name: 'producto_id', nullable: true })
  productoId?: string | null;

  @Column('int', { nullable: true })
  unidades?: number | null;

  @Column('varchar', { length: 10, nullable: true })
  hora?: string;

  @Column('varchar', { length: 150, name: 'registrado_por', nullable: true })
  registradoPor?: string;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
