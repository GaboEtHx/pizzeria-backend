import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** Cuándo salió del local un delivery y quién lo marcó. */
export class SalidaDelivery1798353600000 implements MigrationInterface {
  name = 'SalidaDelivery1798353600000';

  async up(q: QueryRunner) {
    if (!(await q.hasColumn('ventas', 'salio_at'))) {
      await q.addColumn('ventas', new TableColumn({ name: 'salio_at', type: 'datetime', length: '6', isNullable: true }));
    }
    if (!(await q.hasColumn('ventas', 'salio_por'))) {
      await q.addColumn('ventas', new TableColumn({ name: 'salio_por', type: 'varchar', length: '150', isNullable: true }));
    }
  }

  async down() {
    throw new Error('No se revierte: se perderían las salidas registradas');
  }
}
