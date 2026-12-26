import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** Lo que se cobra por llevar el pedido. Ya está sumado en `ventas.total`. */
export class CostoDelivery1798347600000 implements MigrationInterface {
  name = 'CostoDelivery1798347600000';

  async up(q: QueryRunner) {
    if (!(await q.hasColumn('ventas', 'costo_delivery'))) {
      await q.addColumn('ventas', new TableColumn({ name: 'costo_delivery', type: 'double', isNullable: true }));
    }
  }

  async down() {
    throw new Error('No se revierte: se perderían los costos de delivery');
  }
}
