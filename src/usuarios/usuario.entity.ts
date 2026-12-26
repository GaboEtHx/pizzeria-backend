import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { Rol } from '../common/enums/rol.enum';

@Entity('usuarios')
export class Usuario {
  @PrimaryColumn('varchar', { length: 36 })
  id: string;

  @Column('varchar', { length: 150 })
  nombre: string;

  @Column('varchar', { length: 100, unique: true })
  username: string;

  @Column('varchar', { length: 255 })
  password: string; // hash bcrypt

  @Column('varchar', { length: 20 })
  rol: Rol;

  @Column('boolean', { default: true })
  activo: boolean;

  /** Autorizado por el administrador a pasar pedidos por el bot (cajeros y mozos). */
  @Column('boolean', { name: 'bot_pedidos', default: false })
  botPedidos: boolean;

  /** Sube al cambiar la clave o desactivar al usuario; invalida las sesiones abiertas. */
  @Column('int', { name: 'sesion_version', default: 0 })
  sesionVersion: number;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date;
}

/** El jefe y el administrador no necesitan autorización. */
export const puedeUsarBot = (u: Usuario) => u.activo && (u.botPedidos || u.rol === Rol.ADMIN || u.rol === Rol.JEFE);
