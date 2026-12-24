import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { And, IsNull, LessThan, MoreThanOrEqual, Repository } from 'typeorm';
import { Jornada } from './jornada.entity';
import { Venta } from '../ventas/venta.entity';
import { Gasto } from '../gastos/gasto.entity';
import { CerrarJornadaDto } from './dto/jornada.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { esFechaValida, fechaLima, rangoDiaLima, redondear } from '../common/fecha-lima';

@Injectable()
export class JornadasService {
  constructor(
    @InjectRepository(Jornada) private repo: Repository<Jornada>,
    @InjectRepository(Venta) private ventas: Repository<Venta>,
    @InjectRepository(Gasto) private gastos: Repository<Gasto>,
    private realtime: RealtimeGateway,
  ) {}

  all() {
    return this.repo.find({ order: { fecha: 'DESC' } });
  }

  async get(fecha: string) {
    this.validarFecha(fecha);
    const jornada = await this.repo.findOne({ where: { fecha } });
    return { fecha, jornada, resumen: await this.resumen(fecha) };
  }

  /** Suma ventas y gastos de un día de Perú. Los pagos mixtos se reparten por método. */
  async resumen(fecha: string) {
    const { desde, hasta } = rangoDiaLima(fecha);
    const ventas = await this.ventas.find({ where: { createdAt: And(MoreThanOrEqual(desde), LessThan(hasta)), anuladaAt: IsNull() } });
    const gastos = await this.gastos.find({ where: { fecha } });

    const porMetodo: Record<string, number> = {};
    for (const v of ventas) {
      const pagos = v.pagos?.length ? v.pagos : [{ metodo: v.metodoPago, monto: v.total }];
      for (const p of pagos) porMetodo[p.metodo] = redondear((porMetodo[p.metodo] || 0) + p.monto);
    }
    return {
      cantidadVentas: ventas.length,
      totalVentas: redondear(ventas.reduce((s, v) => s + v.total, 0)),
      porMetodo,
      cantidadGastos: gastos.length,
      totalGastos: redondear(gastos.reduce((s, g) => s + g.monto, 0)),
    };
  }

  async cerrar(fecha: string, dto: CerrarJornadaDto, usuario: string) {
    this.validarFecha(fecha);
    if (fecha > fechaLima()) throw new BadRequestException('No se puede cerrar un día que todavía no llega');
    const previa = await this.repo.findOne({ where: { fecha } });
    if (previa?.estado === 'finalizada') throw new BadRequestException('La caja de ese día ya está cerrada');

    const resumen = await this.resumen(fecha);
    if (dto.gastosEfectivo > resumen.totalGastos + 0.001) {
      throw new BadRequestException('Los gastos en efectivo no pueden superar los gastos registrados del día');
    }
    const efectivoEsperado = redondear(dto.fondoInicial + (resumen.porMetodo.efectivo || 0) - dto.gastosEfectivo);
    const datos = {
      ...resumen,
      fondoInicial: dto.fondoInicial,
      gastosEfectivo: dto.gastosEfectivo,
      efectivoContado: dto.efectivoContado,
      efectivoEsperado,
      diferencia: redondear(dto.efectivoContado - efectivoEsperado),
      observaciones: dto.observaciones || '',
      cerradoPor: usuario,
    };
    await this.repo.save({ ...previa, fecha, estado: 'finalizada', finalizadoAt: new Date().toISOString(), datos });
    this.realtime.broadcast('jornada_actualizada', { fecha });
    return { ok: true, datos };
  }

  async reabrir(fecha: string, usuario: string) {
    this.validarFecha(fecha);
    const j = await this.repo.findOne({ where: { fecha } });
    if (j?.estado !== 'finalizada') throw new BadRequestException('La caja de ese día no está cerrada');
    j.estado = 'abierta';
    j.reabiertoAt = new Date().toISOString();
    j.reabiertoPor = usuario;
    await this.repo.save(j);
    this.realtime.broadcast('jornada_actualizada', { fecha });
    return { ok: true };
  }

  /** Bloquea cambios en ventas y gastos de un día cuya caja ya se cerró. */
  async exigirAbierta(fecha: string) {
    const j = await this.repo.findOne({ where: { fecha } });
    if (j?.estado === 'finalizada') {
      throw new BadRequestException(`La caja del ${fecha.split('-').reverse().join('/')} ya está cerrada. Pide al jefe que la reabra.`);
    }
  }

  private validarFecha(fecha: string) {
    if (!esFechaValida(fecha)) throw new BadRequestException('Fecha inválida');
  }
}
