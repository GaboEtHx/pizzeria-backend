import { MigrationInterface, QueryRunner } from 'typeorm';

/** Numeración propia del "Pedido simple" (P001-000001), para no gastar números de boleta. */
export class PedidoSimple1798376400000 implements MigrationInterface {
  name = 'PedidoSimple1798376400000';

  async up(q: QueryRunner) {
    const [fila] = await q.query('SELECT clave FROM configuracion WHERE clave = ?', ['simple']);
    if (!fila) await q.query('INSERT INTO configuracion (clave, valor) VALUES (?, ?)', ['simple', JSON.stringify({ serie: 'P001', correlativo: 1 })]);
  }

  async down() {
    throw new Error('No se revierte: se perdería la numeración');
  }
}
