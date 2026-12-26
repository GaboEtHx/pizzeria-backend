import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** Qué cajeros y mozos pueden pasar pedidos por el bot. Nadie, hasta que el administrador lo autorice. */
export class PermisoBot1798357200000 implements MigrationInterface {
  name = 'PermisoBot1798357200000';

  async up(q: QueryRunner) {
    if (!(await q.hasColumn('usuarios', 'bot_pedidos'))) {
      await q.addColumn('usuarios', new TableColumn({ name: 'bot_pedidos', type: 'tinyint', default: 0 }));
    }
  }

  async down() {
    throw new Error('No se revierte: se perderían las autorizaciones del bot');
  }
}
