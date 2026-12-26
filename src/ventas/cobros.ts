import { redondear } from '../common/fecha-lima';
import type { PagoVenta, Venta } from './venta.entity';

const sumar = (pagos: PagoVenta[]) => redondear(pagos.reduce((s, p) => s + p.monto, 0));

/** Lo que falta cobrar. */
export const saldoDe = (v: Pick<Venta, 'total' | 'montoPagado'>) => redondear(v.total - (v.montoPagado ?? v.total));

/** Lo ya cobrado, por método. Las ventas antiguas no guardaron el detalle: se deduce de cómo se registraron. */
export function cobrosDe(v: Venta): PagoVenta[] {
  if (v.cobros?.length) return v.cobros;
  if (!((v.montoPagado ?? v.total) > 0)) return [];
  return v.pagos?.length ? v.pagos : [{ metodo: v.metodoPago, monto: v.montoPagado ?? v.total }];
}

/** Une montos del mismo método. */
function juntar(pagos: PagoVenta[]): PagoVenta[] {
  const m = new Map<string, number>();
  for (const p of pagos) if (p.monto > 0) m.set(p.metodo, redondear((m.get(p.metodo) || 0) + p.monto));
  return [...m].map(([metodo, monto]) => ({ metodo, monto }));
}

/** Método y desglose de la venta. Siempre suman el total: de ahí sale el cierre de caja. */
export function comoPago(pagos: PagoVenta[]) {
  const lista = juntar(pagos);
  return lista.length === 1 ? { lista, metodoPago: lista[0].metodo, pagos: null } : { lista, metodoPago: 'mixto', pagos: lista };
}

export { sumar };
