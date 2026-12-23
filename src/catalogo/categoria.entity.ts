import { Column, CreateDateColumn, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { Producto } from './producto.entity';

@Entity('categorias')
export class Categoria {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 150 })
  nombre: string;

  @Column('varchar', { length: 10, default: '🍕' })
  icon: string;

  @Column('int', { default: 0 })
  orden: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @OneToMany(() => Producto, (p) => p.categoria)
  productos: Producto[];
}
