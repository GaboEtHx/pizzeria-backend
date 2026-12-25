/** Tamaños de masa que se cuentan, en el orden en que se muestran. */
export const MASAS = [
  { clave: 'personal', nombre: 'Personal' },
  { clave: 'pequena', nombre: 'Pequeña' },
  { clave: 'mediana', nombre: 'Mediana' },
  { clave: 'grande', nombre: 'Grande' },
  { clave: 'extra_grande', nombre: 'Extra grande' },
];

/**
 * Qué descuenta un producto al venderse:
 * - un tamaño de masa (ver MASAS)
 * - 'bebida': se descuenta a sí mismo
 * - 'bebida_promo': igual, y además sale una gratis con cada pizza extra grande
 * - null: no lleva control
 */
export const CONTROLES = [...MASAS.map((x) => x.clave), 'bebida', 'bebida_promo'];
export const esBebida = (control?: string | null) => control === 'bebida' || control === 'bebida_promo';

/** Valor inicial según el nombre y la categoría. El administrador puede cambiarlo en la carta. */
export function deducirControl(nombre: string, categoria = ''): string | null {
  const n = nombre.trim().toLowerCase();
  if (/extra\s*grande/i.test(categoria)) return 'extra_grande';
  if (/bebida|gaseosa/i.test(categoria)) return /pepsi.*(litro y medio|1[.,]5)/.test(n) ? 'bebida_promo' : 'bebida';
  if (!/^pizza/i.test(categoria) && !n.startsWith('pizza ')) return null;
  return MASAS.find((x) => n.endsWith(' ' + x.nombre.toLowerCase()))?.clave ?? null;
}

/** Carta de bebidas de la pizzería. */
export const BEBIDAS: Array<[nombre: string, precio: number]> = [
  ['Agua', 2.5],
  ['Pepsi Pequeña', 2],
  ['Pepsi Mediana', 4],
  ['Pepsi Gordita', 6],
  ['Pepsi Litro', 8],
  ['Pepsi Litro y Medio', 10],
];
