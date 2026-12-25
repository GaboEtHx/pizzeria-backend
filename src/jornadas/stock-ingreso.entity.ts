import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Lo que el jefe pone al empezar el día. Lo que sobró de ayer no se guarda aquí: se calcula. */
@Entity('stock_ingresos')
export class StockIngreso {
  @PrimaryColumn('varchar', { length: 10 })
  fecha: string; // YYYY-MM-DD

  /** Tamaño de masa (ver MASAS) o id del producto si es una bebida. */
  @PrimaryColumn('varchar', { length: 36 })
  clave: string;

  @Column('int')
  cantidad: number;

  @Column('varchar', { length: 150, name: 'registrado_por', nullable: true })
  registradoPor?: string;
}
