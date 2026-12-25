import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';

export class CerrarJornadaDto {
  /** Efectivo con el que se abrió la caja. */
  @IsNumber() @Min(0) fondoInicial: number;
  /** Parte de los gastos del día que salió de la caja en efectivo. */
  @IsNumber() @Min(0) gastosEfectivo: number;
  /** Efectivo contado físicamente al cerrar. */
  @IsNumber() @Min(0) efectivoContado: number;
  @IsOptional() @IsString() @MaxLength(500) observaciones?: string;
}

export class IngresoDto {
  /** Tamaño de masa o id de la bebida. */
  @IsString() @MaxLength(36) clave: string;
  @IsInt() @Min(0) @Max(9999) cantidad: number;
}

export class GuardarStockDto {
  @IsArray() @ArrayMaxSize(200) @ValidateNested({ each: true }) @Type(() => IngresoDto) ingresos: IngresoDto[];
}
