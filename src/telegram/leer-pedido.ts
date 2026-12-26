import { celularPeru } from '../common/whatsapp';

/** Convierte el mensaje que llenó el cliente en un pedido. Sin base de datos ni red: solo texto. */

/** El ejemplo va en el título, no como línea: si el cliente no lo borra, no se pide nada de más. */
export const PLANTILLA = `Nombre: 
DNI: 
Pedido (ejemplo 2 Americana Grande): 

Dirección: 
Referencia: 
Celular: 
Pago: 
Nota: `;

export interface ProductoCarta {
  id: string;
  nombre: string;
  precio: number;
}

/** Una línea del pedido: con productId ya está clara; sin él hay que elegir entre `opciones`. */
export interface LineaPedido {
  texto: string;
  cantidad: number;
  productId?: string;
  opciones?: string[];
}

export interface Borrador {
  nombre: string;
  documento: string;
  direccion: string;
  /** Celular de 9 dígitos si se pudo leer; si no, lo que escribió el cliente */
  telefono: string;
  /** Quien atiende decidió enviarlo sin celular */
  sinCelular?: boolean;
  metodoPago: string;
  nota: string;
  lineas: LineaPedido[];
  /** Cosas que se entendieron a medias y conviene que la persona mire */
  avisos: string[];
}

const CAMPOS: [RegExp, string][] = [
  [/^(nombres?( y apellidos?| completo)?|cliente|razon social)$/, 'nombre'],
  [/^(dni|ruc|dni ?(\/|o) ?ruc|documento)$/, 'documento'],
  [/^(pedidos?|orden|productos?)$/, 'pedido'],
  [/^(direccion|direccion de entrega|entrega|domicilio)$/, 'direccion'],
  [/^(referencias?|ref)$/, 'referencia'],
  [/^(telefono|celular|cel|telf?|numero|contacto|whatsapp)$/, 'telefono'],
  [/^(pago|metodo de pago|forma de pago|medio de pago)$/, 'pago'],
  [/^(notas?|observacion(es)?|comentarios?|indicaciones)$/, 'nota'],
];
const NUMEROS: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 };
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'y', 'pizza', 'por', 'favor', 'tamano', 'gaseosa', 'botella']);
const TAMANOS = new Set(['personal', 'pequena', 'mediana', 'grande', 'extra', 'litro', 'medio', 'gordita']);
const SINONIMOS: Record<string, string> = {
  chica: 'pequena', pequeno: 'pequena', chico: 'pequena', mediano: 'mediana', xl: 'extra grande', extragrande: 'extra grande',
  coka: 'coca', inka: 'inca', cola: 'cola', kola: 'cola', personales: 'personal',
};

export const normalizar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function palabras(t: string): string[] {
  return normalizar(t)
    .replace(/\b1[.,]5\s*(litros?|lts?|l)?\b|\blitro y (medio|1\/2)\b|\b1 1\/2\s*(litros?|lts?|l)\b/g, ' litro medio ')
    .replace(/\b1\s*(lts?|l)\b/g, ' litro ')
    .replace(/[^a-z0-9ñ]+/g, ' ')
    .split(' ')
    .map((p) => (p.length > 4 && p.endsWith('s') ? p.slice(0, -1) : p))
    .flatMap((p) => (SINONIMOS[p] || p).split(' '))
    .filter((p) => p && !VACIAS.has(p));
}

/** Letras de diferencia entre dos palabras (Levenshtein). */
function distancia(a: string, b: string): number {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) nueva[j] = Math.min(nueva[j - 1] + 1, fila[j] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    fila = nueva;
  }
  return fila[b.length];
}

/** Cuánto se aleja una palabra escrita de una de la carta, o null si es otra palabra. */
function parecido(escrita: string, carta: string): number | null {
  if (escrita === carta) return 0;
  if (TAMANOS.has(escrita) || (TAMANOS.has(carta) && escrita.length < 5)) return null;
  const d = distancia(escrita, carta);
  return d <= (escrita.length >= 7 ? 2 : escrita.length >= 4 ? 1 : 0) ? d : null;
}

const MAX_OPCIONES = 8;

/** Solo elige sola cuando no hay duda; si no, devuelve las opciones para preguntar. */
export function buscarProducto(texto: string, carta: ProductoCarta[]): Pick<LineaPedido, 'productId' | 'opciones'> {
  const pedidas = palabras(texto);
  if (!pedidas.length) return { opciones: [] };
  const puntos = carta.map((p) => {
    const suyas = palabras(p.nombre);
    const libres = [...suyas];
    let halladas = 0;
    let error = 0;
    let nombre = 0;
    for (const w of pedidas) {
      let mejor = -1;
      let menor = Infinity;
      libres.forEach((l, i) => {
        const d = parecido(w, l);
        if (d !== null && d < menor) [mejor, menor] = [i, d];
      });
      if (mejor < 0) continue;
      halladas++;
      error += menor;
      if (!TAMANOS.has(libres[mejor])) nombre++;
      libres.splice(mejor, 1);
    }
    return { p, halladas, error, nombre, sobran: libres.length };
  });
  const completas = puntos.filter((x) => x.halladas === pedidas.length);
  if (completas.length) {
    const exactas = completas.filter((x) => x.sobran === 0).sort((a, b) => a.error - b.error);
    if (exactas.length && (exactas.length === 1 || exactas[0].error < exactas[1].error)) return { productId: exactas[0].p.id };
    if (completas.length === 1) return { productId: completas[0].p.id };
    // Si alguno coincide sin errores, los parecidos (Americana / Mexicana) sobran
    const limpias = completas.filter((x) => x.error === 0);
    const orden = (limpias.length ? limpias : completas).sort((a, b) => a.error - b.error || a.sobran - b.sobran || a.p.precio - b.p.precio);
    return { opciones: orden.slice(0, MAX_OPCIONES).map((x) => x.p.id) };
  }
  // Nada calza del todo: se sugieren los que al menos comparten algo del nombre, no solo el tamaño
  const cerca = puntos.filter((x) => x.nombre > 0).sort((a, b) => b.halladas - a.halladas || a.error - b.error || a.sobran - b.sobran || a.p.precio - b.p.precio);
  return { opciones: cerca.slice(0, MAX_OPCIONES).map((x) => x.p.id) };
}

function leerLinea(cruda: string, carta: ProductoCarta[]): { texto: string; cantidad: number } | null {
  let texto = cruda.replace(/^[\s\-•*·>.]+/, '').trim();
  let cantidad = 1;
  const ini = texto.match(/^(?:x\s*)?(\d{1,2})(?![\d.,/]*\s*(?:litros? y|1\/2|lts?\b|l\b)|[.,/]\d)\s*(?:x\b|[-.):])?\s*(?=\D)/i);
  const fin = texto.match(/\s*(?:\bx\s*(\d{1,2})|\((\d{1,2})\))\s*$/i);
  const letra = normalizar(texto).match(/^([a-z]+)\s+/);
  if (ini) {
    cantidad = Number(ini[1]);
    texto = texto.slice(ini[0].length);
  } else if (fin) {
    cantidad = Number(fin[1] || fin[2]);
    texto = texto.slice(0, fin.index);
  } else if (letra && NUMEROS[letra[1]] && !buscarProducto(texto, carta).productId) {
    // "Cuatro Quesos" es un producto, no cuatro unidades
    cantidad = NUMEROS[letra[1]];
    texto = texto.replace(/^\S+\s+/, '');
  }
  texto = texto.trim();
  return texto && /[a-zñ]/i.test(texto) && cantidad > 0 ? { texto: texto.slice(0, 80), cantidad } : null;
}

const PAGOS: [RegExp, string][] = [
  [/yape/, 'yape'],
  [/plin/, 'plin'],
  [/tarjeta|visa|mastercard|pos\b/, 'tarjeta'],
  [/efectivo|contado|cash/, 'efectivo'],
];

/** Devuelve null si el mensaje no parece un pedido. */
export function leerPedido(mensaje: string, carta: ProductoCarta[]): Borrador | null {
  const campos: Record<string, string[]> = {};
  let actual = '';
  for (const cruda of mensaje.split(/\r?\n/)) {
    // Al copiar varios mensajes, WhatsApp antepone "[26/12, 7:30 p. m.] Ana: "
    const linea = cruda.replace(/[\u200e\u200f\u202a-\u202e]/g, '').replace(/^\[[^\]]{5,40}\]\s*[^:]{1,60}:\s*/, '').replace(/[*_~]/g, '').trim();
    const partes = linea.match(/^([^:]{2,60}):\s*(.*)$/);
    const campo = partes && CAMPOS.find(([re]) => re.test(normalizar(partes[1].replace(/\([^)]*\)/g, ''))))?.[1];
    if (campo) {
      actual = campo;
      campos[campo] = partes![2] ? [...(campos[campo] || []), partes![2]] : campos[campo] || [];
    } else if (linea && actual) campos[actual].push(linea);
  }
  if (!campos.pedido) return null;

  const uno = (c: string, max: number) => (campos[c] || []).join(' ').replace(/\s+/g, ' ').trim().slice(0, max);
  const avisos: string[] = [];

  const lineas = campos.pedido
    .flatMap((l) => l.split(/\s*[;+]\s*|\s*,\s*(?!5\b)|\s+y\s+(?=(?:\d|una?\b|dos\b|tres\b|cuatro\b)(?!\/))/i))
    .map((l) => leerLinea(l, carta))
    .filter((l) => l !== null)
    .slice(0, 30)
    .map((l) => ({ ...l, ...buscarProducto(l.texto, carta) }));

  const digitos = uno('documento', 40).replace(/\D/g, '');
  const documento = digitos.length === 8 || digitos.length === 11 ? digitos : '';
  if (digitos && !documento) avisos.push(`El DNI "${digitos}" no tiene 8 dígitos: se deja vacío`);

  let direccion = uno('direccion', 220);
  if (/^(no|ninguna|-|recojo.*|recoger.*|en (el )?local.*|para recoger.*)$/.test(normalizar(direccion))) direccion = '';
  const referencia = uno('referencia', 70);
  if (direccion && referencia) direccion += ` (Ref.: ${referencia})`;

  const pagoTxt = normalizar(uno('pago', 60));
  const pago = PAGOS.filter(([re]) => re.test(pagoTxt)).map(([, id]) => id);
  if (pago.length !== 1) avisos.push(pagoTxt ? `No entendí el pago "${uno('pago', 40)}": queda en efectivo y caja lo confirma` : 'No indicó cómo paga: queda en efectivo y caja lo confirma');

  return {
    nombre: uno('nombre', 200),
    documento,
    direccion,
    telefono: celularPeru(uno('telefono', 60)) || uno('telefono', 60),
    metodoPago: pago.length === 1 ? pago[0] : 'efectivo',
    nota: uno('nota', 60),
    lineas,
    avisos,
  };
}
