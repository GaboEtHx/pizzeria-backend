import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

@Entity('api_tokens')
export class ApiToken {
  @PrimaryColumn('varchar', { length: 50 })
  id: string;

  @Column('varchar', { length: 50, default: 'apisperu' })
  proveedor: string;

  @Column('varchar', { length: 150 })
  nombre: string;

  @Column('text')
  token: string;

  @Column('boolean', { default: true })
  activo: boolean;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}

@Entity('cliente_cache')
export class ClienteCache {
  @PrimaryColumn('varchar', { length: 20, name: 'doc_key' })
  docKey: string;

  @Column('simple-json', { name: 'datos_json' })
  datos: Record<string, any>;

  @Column('datetime', { name: 'updated_at' })
  updatedAt: Date;
}
