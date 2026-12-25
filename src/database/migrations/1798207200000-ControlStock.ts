import { randomUUID as uuid } from 'crypto';
import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';
import { BEBIDAS, deducirControl } from '../../catalogo/control-stock';

const COLUMNAS: Array<[string, TableColumn]> = [
  ['productos', new TableColumn({ name: 'control', type: 'varchar', length: '20', isNullable: true })],
  ['gastos', new TableColumn({ name: 'producto_id', type: 'varchar', length: '36', isNullable: true })],
  ['gastos', new TableColumn({ name: 'unidades', type: 'int', isNullable: true })],
];

/** Control de masas y gaseosas. Agrega las bebidas a la carta si todavía no están. */
export class ControlStock1798207200000 implements MigrationInterface {
  name = 'ControlStock1798207200000';

  async up(q: QueryRunner) {
    for (const [tabla, columna] of COLUMNAS) {
      if (!(await q.hasColumn(tabla, columna.name))) await q.addColumn(tabla, columna);
    }
    await q.query(`CREATE TABLE IF NOT EXISTS stock_ingresos (
      fecha varchar(10) NOT NULL,
      clave varchar(36) NOT NULL,
      cantidad int NOT NULL,
      registrado_por varchar(150) DEFAULT NULL,
      PRIMARY KEY (fecha, clave)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

    const categorias: any[] = await q.query('SELECT id, nombre, orden FROM categorias');
    if (!categorias.length) return; // base nueva: la carta la siembra SeedService

    if (!categorias.some((c) => /bebida|gaseosa/i.test(c.nombre))) {
      const id = uuid();
      const orden = Math.max(...categorias.map((c) => Number(c.orden))) + 1;
      await q.query('INSERT INTO categorias (id, nombre, icon, orden) VALUES (?, ?, ?, ?)', [id, 'Bebidas', '🥤', orden]);
      for (const [nombre, precio] of BEBIDAS) {
        await q.query('INSERT INTO productos (id, nombre, precio, category_id) VALUES (?, ?, ?, ?)', [uuid(), nombre, precio, id]);
      }
    }
    const productos: any[] = await q.query(
      'SELECT p.id, p.nombre, c.nombre AS categoria FROM productos p JOIN categorias c ON c.id = p.category_id WHERE p.control IS NULL',
    );
    for (const p of productos) {
      const control = deducirControl(p.nombre, p.categoria);
      if (control) await q.query('UPDATE productos SET control = ? WHERE id = ?', [control, p.id]);
    }
  }

  async down() {
    throw new Error('No se revierte: se perdería el control de masas y gaseosas');
  }
}
