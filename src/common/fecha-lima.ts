/**
 * Fechas del negocio en hora de Perú (UTC-5, sin horario de verano).
 * El servidor de Railway trabaja en UTC, así que nunca hay que usar
 * toISOString() para saber "qué día es" en la pizzería.
 */
const OFFSET_MS = 5 * 60 * 60 * 1000;

/** YYYY-MM-DD en Perú. */
export function fechaLima(d: Date = new Date()): string {
  return new Date(d.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

/** HH:mm en Perú. */
export function horaLima(d: Date = new Date()): string {
  return new Date(d.getTime() - OFFSET_MS).toISOString().slice(11, 16);
}

/** Inicio (incluido) y fin (excluido) de un día de Perú. */
export function rangoDiaLima(fecha: string): { desde: Date; hasta: Date } {
  const desde = new Date(`${fecha}T00:00:00-05:00`);
  return { desde, hasta: new Date(desde.getTime() + 24 * 60 * 60 * 1000) };
}

/** true solo para fechas reales con formato YYYY-MM-DD. */
export function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  const d = new Date(`${fecha}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === fecha;
}

export const redondear = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
