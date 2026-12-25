import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { And, Between, IsNull, LessThan, MoreThanOrEqual, Not, Repository } from 'typeorm';
import { Producto } from '../catalogo/producto.entity';
import { MASAS, esBebida } from '../catalogo/control-stock';
import { Gasto } from '../gastos/gasto.entity';
import { Venta } from '../ventas/venta.entity';
import { fechaLima, rangoDiaLima } from '../common/fecha-lima';
import { Jornada } from './jornada.entity';
import { StockIngreso } from './stock-ingreso.entity';
import { IngresoDto } from './dto/jornada.dto';

export interface FilaStock {
  clave: string;
  nombre: string;
  /** Sobró del día anterior. */
  ayer: number;
  /** Lo que el jefe puso hoy. */
  ingreso: number;
  /** Comprado durante el día (viene de Gastos). */
  comprado: number;
  vendido: number;
  /** Entregado gratis con pizzas extra grandes. */
  promo: number;
  /** Negativo si se vendió más de lo que se ingresó. A mañana nunca pasa menos de 0. */
  queda: number;
  esPromo?: boolean;
}

export interface StockDia {
  masas: FilaStock[];
  gaseosas: FilaStock[];
}

type Cuenta = Map<string, number>;
const sumar = (c: Cuenta, clave: string, n: number) => c.set(clave, (c.get(clave) || 0) + n);
const porDia = (m: Map<string, Cuenta>, fecha: string) => m.get(fecha) || m.set(fecha, new Map()).get(fecha)!;
const diaSiguiente = (fecha: string) => new Date(Date.parse(`${fecha}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/**
 * Masas y gaseosas de cada día. Nada se descuenta "a mano": se calcula a partir de las ventas
 * y los gastos, así una venta anulada o un gasto eliminado se corrigen solos.
 */
@Injectable()
export class StockService {
  constructor(
    @InjectRepository(StockIngreso) private ingresos: Repository<StockIngreso>,
    @InjectRepository(Jornada) private jornadas: Repository<Jornada>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    @InjectRepository(Venta) private ventas: Repository<Venta>,
    @InjectRepository(Gasto) private gastos: Repository<Gasto>,
  ) {}

  async dia(fecha: string): Promise<StockDia> {
    const jornada = await this.jornadas.findOne({ where: { fecha } });
    // Un día cerrado se muestra como quedó al cerrarlo
    if (jornada?.estado === 'finalizada' && jornada.datos?.stock) return jornada.datos.stock;

    const productos = await this.productos.find({ order: { createdAt: 'ASC', precio: 'ASC' } });
    const controlDe = new Map(productos.map((p) => [p.id, p.control]));
    const bebidas = productos.filter((p) => esBebida(p.control));
    const promoId = bebidas.find((p) => p.control === 'bebida_promo')?.id;

    // Se parte del último cierre; los días sin cerrar que haya en medio se recorren uno por uno
    const cierre = await this.jornadas
      .createQueryBuilder('j')
      .where("j.fecha < :fecha AND j.estado = 'finalizada' AND j.datos LIKE :stock", { fecha, stock: '%"stock":%' })
      .orderBy('j.fecha', 'DESC')
      .getOne();
    let sobra: Cuenta = new Map();
    for (const f of [...(cierre?.datos?.stock.masas || []), ...(cierre?.datos?.stock.gaseosas || [])] as FilaStock[]) {
      sobra.set(f.clave, Math.max(0, f.queda));
    }
    const inicio = cierre ? diaSiguiente(cierre.fecha) : await this.primerDia(fecha);

    const [ingresos, compras, ventas] = await Promise.all([
      this.ingresos.find({ where: { fecha: Between(inicio, fecha) } }),
      this.gastos.find({ where: { fecha: Between(inicio, fecha), productoId: Not(IsNull()) } }),
      this.ventas.find({
        select: { id: true, items: true, createdAt: true },
        where: { createdAt: And(MoreThanOrEqual(rangoDiaLima(inicio).desde), LessThan(rangoDiaLima(fecha).hasta)), anuladaAt: IsNull() },
      }),
    ]);

    const ingreso = new Map<string, Cuenta>();
    const comprado = new Map<string, Cuenta>();
    const vendido = new Map<string, Cuenta>();
    const promo = new Map<string, Cuenta>();
    for (const i of ingresos) sumar(porDia(ingreso, i.fecha), i.clave, i.cantidad);
    for (const g of compras) sumar(porDia(comprado, g.fecha), g.productoId!, g.unidades || 0);
    for (const v of ventas) {
      const f = fechaLima(v.createdAt);
      for (const it of v.items) {
        // Las ventas anteriores a este control no guardaron `control`: se usa el actual del producto
        const control = it.control !== undefined ? it.control : controlDe.get(it.productId);
        if (!control) continue;
        sumar(porDia(vendido, f), esBebida(control) ? it.productId : control, it.cantidad);
        if (control === 'extra_grande' && promoId) sumar(porDia(promo, f), promoId, it.cantidad);
      }
    }

    const filas = [
      ...MASAS.map((x) => ({ ...x, esPromo: false })),
      ...bebidas.map((p) => ({ clave: p.id, nombre: p.nombre, esPromo: p.id === promoId })),
    ];
    for (let f = inicio; ; f = diaSiguiente(f)) {
      const n = (m: Map<string, Cuenta>, clave: string) => m.get(f)?.get(clave) || 0;
      const hoy: FilaStock[] = filas.map(({ clave, nombre, esPromo }) => {
        const x = {
          clave,
          nombre,
          ayer: sobra.get(clave) || 0,
          ingreso: n(ingreso, clave),
          comprado: n(comprado, clave),
          vendido: n(vendido, clave),
          promo: n(promo, clave),
        };
        return { ...x, queda: x.ayer + x.ingreso + x.comprado - x.vendido - x.promo, ...(esPromo && { esPromo }) };
      });
      if (f >= fecha) return { masas: hoy.slice(0, MASAS.length), gaseosas: hoy.slice(MASAS.length) };
      sobra = new Map(hoy.map((x) => [x.clave, Math.max(0, x.queda)]));
    }
  }

  async guardar(fecha: string, items: IngresoDto[], usuario: string) {
    const bebidas = (await this.productos.find()).filter((p) => esBebida(p.control)).map((p) => p.id);
    const claves = new Set([...MASAS.map((x) => x.clave), ...bebidas]);
    if (items.some((i) => !claves.has(i.clave))) {
      throw new BadRequestException('Un producto ya no lleva control de stock. Recarga la página');
    }
    await this.ingresos.save(items.map(({ clave, cantidad }) => ({ fecha, clave, cantidad, registradoPor: usuario })));
  }

  /** Primer día con algo ingresado. Lo vendido antes de empezar el control no cuenta. */
  private async primerDia(fecha: string) {
    const [i] = await this.ingresos.find({ where: { fecha: LessThan(fecha) }, order: { fecha: 'ASC' }, take: 1 });
    const [g] = await this.gastos.find({ where: { fecha: LessThan(fecha), productoId: Not(IsNull()) }, order: { fecha: 'ASC' }, take: 1 });
    return [i?.fecha, g?.fecha, fecha].filter(Boolean).sort()[0] as string;
  }
}
