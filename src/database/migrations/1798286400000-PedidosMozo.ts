import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** Pedidos que toma el mozo y acepta caja. En ventas queda quién lo tomó (vacío = por caja). */
export class PedidosMozo1798286400000 implements MigrationInterface {
  name = 'PedidosMozo1798286400000';

  async up(q: QueryRunner) {
    await q.query(`CREATE TABLE IF NOT EXISTS pedidos (
      id varchar(36) NOT NULL,
      estado varchar(20) NOT NULL,
      mesa varchar(60) DEFAULT NULL,
      mozo_id varchar(36) NOT NULL,
      mozo varchar(150) NOT NULL,
      datos_json text NOT NULL,
      items_json text NOT NULL,
      total double NOT NULL,
      motivo_devolucion varchar(200) DEFAULT NULL,
      enviado_at datetime(6) DEFAULT NULL,
      aceptado_at datetime(6) DEFAULT NULL,
      createdAt datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
      PRIMARY KEY (id),
      KEY IDX_pedidos_estado (estado),
      KEY IDX_pedidos_mozo (mozo_id, createdAt)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    if (!(await q.hasColumn('ventas', 'mozo'))) {
      await q.addColumn('ventas', new TableColumn({ name: 'mozo', type: 'varchar', length: '150', isNullable: true }));
    }
  }

  async down() {
    throw new Error('No se revierte: se perderían los pedidos de los mozos');
  }
}
