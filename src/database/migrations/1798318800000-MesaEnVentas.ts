import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** La mesa sale en el ticket de cocina, así que la venta también la guarda. */
export class MesaEnVentas1798318800000 implements MigrationInterface {
  name = 'MesaEnVentas1798318800000';

  async up(q: QueryRunner) {
    if (!(await q.hasColumn('ventas', 'mesa'))) {
      await q.addColumn('ventas', new TableColumn({ name: 'mesa', type: 'varchar', length: '60', isNullable: true }));
    }
    await q.query('UPDATE ventas v JOIN pedidos p ON p.id = v.id SET v.mesa = p.mesa WHERE v.mesa IS NULL');
  }

  async down() {
    throw new Error('No se revierte: se perderían las mesas de las ventas');
  }
}
