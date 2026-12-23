import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('jornadas')
export class Jornada {
  @PrimaryColumn('varchar', { length: 10 })
  fecha: string; // YYYY-MM-DD

  @Column('varchar', { length: 20, default: 'abierta' })
  estado: 'abierta' | 'finalizada';

  @Column('simple-json', { name: 'datos_json', nullable: true })
  datos?: Record<string, any>;

  @Column('varchar', { length: 40, name: 'finalizado_at', nullable: true })
  finalizadoAt?: string;

  @Column('varchar', { length: 40, name: 'reabierto_at', nullable: true })
  reabiertoAt?: string;

  @Column('varchar', { length: 150, name: 'reabierto_por', nullable: true })
  reabiertoPor?: string;
}
