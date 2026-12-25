/** Masas que se preparan y se cuentan. */
export const MASAS = [
  { clave: 'pequena', nombre: 'Pequeña' },
  { clave: 'mediana', nombre: 'Mediana' },
  { clave: 'grande', nombre: 'Grande' },
];

/** De una masa grande salen 8 pizzas personales. */
export const TAJADAS = 8;

/** Masa que gasta cada tamaño de pizza. */
export const CONSUMO: Record<string, { masa: string; cantidad: number }> = {
  personal: { masa: 'grande', cantidad: 1 / TAJADAS },
  pequena: { masa: 'pequena', cantidad: 1 },
  mediana: { masa: 'mediana', cantidad: 1 },
  grande: { masa: 'grande', cantidad: 1 },
  extra_grande: { masa: 'grande', cantidad: 1 },
};

/**
 * Qué descuenta un producto al venderse:
 * - un tamaño de pizza (ver CONSUMO); la extra grande además entrega una 'bebida_promo'
 * - 'bebida': se descuenta a sí misma
 * - 'bebida_promo': solo sale de regalo con las extra grandes; no se muestra para vender
 * - null: no lleva control
 */
export const CONTROLES = [...Object.keys(CONSUMO), 'bebida', 'bebida_promo'];
export const esBebida = (control?: string | null) => control === 'bebida' || control === 'bebida_promo';

/** Valor inicial según el nombre y la categoría. El administrador puede cambiarlo en la carta. */
export function deducirControl(nombre: string, categoria = ''): string | null {
  const n = nombre.trim().toLowerCase();
  if (/extra\s*grande/i.test(categoria)) return 'extra_grande';
  if (/bebida|gaseosa/i.test(categoria)) return /pepsi.*(litro y medio|1[.,]5)/.test(n) ? 'bebida_promo' : 'bebida';
  if (!/^pizza/i.test(categoria) && !n.startsWith('pizza ')) return null;
  const tamano = ['personal', 'pequeña', 'mediana', 'grande'].find((t) => n.endsWith(' ' + t));
  return tamano ? tamano.replace('ñ', 'n') : null;
}

/** Carta de bebidas de la pizzería. */
export const BEBIDAS: Array<[nombre: string, precio: number]> = [
  ['Agua', 2.5],
  ['Pepsi Pequeña', 2],
  ['Inca Kola Mediana', 4],
  ['Coca Cola Mediana', 4],
  ['Inca Kola Gordita', 6],
  ['Inca Kola Litro', 8],
  ['Coca Cola Litro', 8],
  ['Inca Kola Litro y Medio', 10],
  ['Coca Cola Litro y Medio', 10],
  ['Pepsi Litro y Medio', 10], // solo de regalo con las extra grandes
];
