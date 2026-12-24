import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CerrarJornadaDto {
  /** Efectivo con el que se abrió la caja. */
  @IsNumber() @Min(0) fondoInicial: number;
  /** Parte de los gastos del día que salió de la caja en efectivo. */
  @IsNumber() @Min(0) gastosEfectivo: number;
  /** Efectivo contado físicamente al cerrar. */
  @IsNumber() @Min(0) efectivoContado: number;
  @IsOptional() @IsString() @MaxLength(500) observaciones?: string;
}
