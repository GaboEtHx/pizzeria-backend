import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';
import type { Borrador } from './leer-pedido';

/** Un Telegram autorizado: pertenece a un usuario del sistema y actúa en su nombre. */
@Entity('telegram_chats')
export class TelegramChat {
  @PrimaryColumn('varchar', { length: 30, name: 'chat_id' })
  chatId: string;

  @Column('varchar', { length: 36, name: 'usuario_id' })
  usuarioId: string;

  /** Pedido leído que falta confirmar. Su id será el del pedido, así no se manda dos veces. */
  @Column('varchar', { length: 36, name: 'borrador_id', nullable: true })
  borradorId: string | null;

  @Column('simple-json', { name: 'borrador_json', nullable: true })
  borrador: Borrador | null;

  @CreateDateColumn({ type: 'datetime' })
  createdAt: Date;
}
