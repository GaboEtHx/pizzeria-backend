import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

const COLUMNAS: Array<[string, TableColumn]> = [
  ['usuarios', new TableColumn({ name: 'sesion_version', type: 'int', default: 0 })],
  ['ventas', new TableColumn({ name: 'anulada_at', type: 'datetime', precision: 6, isNullable: true })],
  ['ventas', new TableColumn({ name: 'anulada_por', type: 'varchar', length: '150', isNullable: true })],
  ['ventas', new TableColumn({ name: 'motivo_anulacion', type: 'varchar', length: '200', isNullable: true })],
];

/** Cierre inmediato de sesiones y anulación de ventas con registro. */
export class Seguridad1798135300000 implements MigrationInterface {
  name = 'Seguridad1798135300000';

  async up(q: QueryRunner) {
    for (const [tabla, columna] of COLUMNAS) {
      if (!(await q.hasColumn(tabla, columna.name))) await q.addColumn(tabla, columna);
    }
    // PIN del sistema antiguo, guardados sin cifrar y sin ningún uso actual
    await q.query("DELETE FROM configuracion WHERE clave = 'auth'");
  }

  async down() {
    throw new Error('No se revierte: se perdería el registro de ventas anuladas');
  }
}
