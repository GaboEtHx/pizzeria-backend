import { randomUUID as uuid } from 'crypto';
import { MigrationInterface, QueryRunner } from 'typeorm';

const RENOMBRAR = [
  ['Pepsi Mediana', 'Inca Kola Mediana'],
  ['Pepsi Gordita', 'Inca Kola Gordita'],
  ['Pepsi Litro', 'Inca Kola Litro'],
];
const NUEVAS: Array<[string, number]> = [
  ['Inca Kola Litro y Medio', 10],
  ['Coca Cola Mediana', 4],
  ['Coca Cola Litro', 8],
  ['Coca Cola Litro y Medio', 10],
];

/**
 * Bebidas reales: mediana, litro y litro y medio en Inca Kola y Coca Cola; gordita solo en Inca Kola.
 * Se renombra en vez de borrar para no perder el stock ya registrado. Las ventas pasadas no cambian.
 */
export class MasasYBebidas1798250400000 implements MigrationInterface {
  name = 'MasasYBebidas1798250400000';

  async up(q: QueryRunner) {
    const categorias: any[] = await q.query('SELECT id, nombre FROM categorias ORDER BY orden');
    const bebidas = categorias.find((c) => /bebida|gaseosa/i.test(c.nombre));
    if (!bebidas) return; // base nueva: la carta la siembra SeedService

    const existe = async (nombre: string) => (await q.query('SELECT id FROM productos WHERE category_id = ? AND nombre = ?', [bebidas.id, nombre])).length > 0;
    for (const [antes, ahora] of RENOMBRAR) {
      if (!(await existe(ahora))) await q.query('UPDATE productos SET nombre = ? WHERE category_id = ? AND nombre = ?', [ahora, bebidas.id, antes]);
    }
    for (const [nombre, precio] of NUEVAS) {
      if (await existe(nombre)) continue;
      await q.query("INSERT INTO productos (id, nombre, precio, category_id, control) VALUES (?, ?, ?, ?, 'bebida')", [uuid(), nombre, precio, bebidas.id]);
    }
  }

  async down() {
    throw new Error('No se revierte: cambiaría la carta de bebidas');
  }
}
