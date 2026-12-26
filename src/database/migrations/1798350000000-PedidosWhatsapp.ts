import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** Pedidos de WhatsApp que el personal pega en el bot de Telegram. */
export class PedidosWhatsapp1798350000000 implements MigrationInterface {
  name = 'PedidosWhatsapp1798350000000';

  async up(q: QueryRunner) {
    await q.query(`CREATE TABLE IF NOT EXISTS telegram_chats (
      chat_id varchar(30) NOT NULL,
      usuario_id varchar(36) NOT NULL,
      borrador_id varchar(36) DEFAULT NULL,
      borrador_json text DEFAULT NULL,
      createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
      PRIMARY KEY (chat_id),
      KEY IDX_telegram_usuario (usuario_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    for (const tabla of ['pedidos', 'ventas']) {
      if (!(await q.hasColumn(tabla, 'origen'))) {
        await q.addColumn(tabla, new TableColumn({ name: 'origen', type: 'varchar', length: '20', isNullable: true }));
      }
    }
  }

  async down() {
    throw new Error('No se revierte: se perdería el origen de las ventas');
  }
}
