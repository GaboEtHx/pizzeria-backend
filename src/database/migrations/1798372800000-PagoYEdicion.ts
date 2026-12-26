import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

/** Cuánto se cobró de cada venta y quién la editó. Las ventas anteriores quedan como pagadas. */
export class PagoYEdicion1798372800000 implements MigrationInterface {
  name = 'PagoYEdicion1798372800000';

  async up(q: QueryRunner) {
    const columnas = [
      new TableColumn({ name: 'cobros_json', type: 'text', isNullable: true }),
      new TableColumn({ name: 'pagado_at', type: 'datetime', length: '6', isNullable: true }),
      new TableColumn({ name: 'pagado_por', type: 'varchar', length: '150', isNullable: true }),
      new TableColumn({ name: 'editada_at', type: 'datetime', length: '6', isNullable: true }),
      new TableColumn({ name: 'editada_por', type: 'varchar', length: '150', isNullable: true }),
    ];
    for (const c of columnas) if (!(await q.hasColumn('ventas', c.name))) await q.addColumn('ventas', c);
    // Vacía = venta anterior a este control. Se añade sin valor y se llena enseguida; las nuevas nacen en 0
    if (!(await q.hasColumn('ventas', 'monto_pagado'))) await q.addColumn('ventas', new TableColumn({ name: 'monto_pagado', type: 'double', isNullable: true }));
    await q.query('UPDATE ventas SET monto_pagado = total WHERE monto_pagado IS NULL');
  }

  async down() {
    throw new Error('No se revierte: se perderían los pagos registrados');
  }
}
