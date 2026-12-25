import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';

export class CreateGastoDto {
  @IsOptional() @IsString() fecha?: string;
  @IsString() @IsNotEmpty() insumo: string;
  @IsOptional() @IsString() cantidad?: string;
  @IsNumber() @Min(0) monto: number;
  @IsOptional() @IsString() hora?: string;
  /** Compra de una bebida de la carta: suma `unidades` al stock del día. */
  @IsOptional() @IsString() @MaxLength(36) productoId?: string;
  @ValidateIf((g) => g.productoId) @IsInt() @Min(1) @Max(999) unidades?: number;
}

export class UpdateGastoDto {
  @IsOptional() @IsString() insumo?: string;
  @IsOptional() @IsString() cantidad?: string;
  @IsOptional() @IsNumber() @Min(0) monto?: number;
  @IsOptional() @IsString() hora?: string;
}
