import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Categoria } from './categoria.entity';

@Entity('productos')
export class Producto {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 200 })
  nombre: string;

  @Column('double')
  precio: number;

  /** Qué stock descuenta al venderse (ver control-stock.ts). */
  @Column('varchar', { length: 20, nullable: true })
  control?: string | null;

  @Column('varchar', { length: 36, name: 'category_id' })
  categoryId: string;

  @ManyToOne(() => Categoria, (c) => c.productos, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'category_id' })
  categoria: Categoria;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;
}
