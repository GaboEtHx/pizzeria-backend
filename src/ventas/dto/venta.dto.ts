import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import type { TipoComprobante } from '../venta.entity';

/** Solo qué y cuánto: el nombre y el precio los pone el servidor desde la carta. */
class VentaItemDto {
  @IsString() @MaxLength(36) productId: string;
  @IsInt() @Min(1) @Max(999) cantidad: number;
}

class PagoVentaDto {
  @IsIn(['efectivo', 'tarjeta', 'yape', 'plin']) metodo: string;
  @IsNumber() @Min(0.01) monto: number;
}

export class CreateVentaDto {
  @IsIn(['boleta', 'factura', 'simple'])
  tipoComprobante: TipoComprobante;

  @IsIn(['efectivo', 'tarjeta', 'yape', 'plin', 'mixto'])
  metodoPago: string;

  /** Obligatorio en pagos mixtos: cuánto se pagó con cada método. */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PagoVentaDto)
  pagos?: PagoVentaDto[];

  @IsOptional() @IsBoolean() delivery?: boolean;
  /** Se suma al total. Solo cuenta si `delivery` es true. */
  @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(500) costoDelivery?: number;
  @IsOptional() @IsString() @MaxLength(300) deliveryDireccion?: string;
  @IsOptional() @IsString() @MaxLength(300) deliveryReferencia?: string;
  @IsOptional() @IsString() @MaxLength(100) deliveryContacto?: string;
  @IsOptional() @IsString() @MaxLength(200) deliveryNombre?: string;

  @IsOptional() @IsString() @MaxLength(20) clienteDocumento?: string;
  @IsOptional() @IsString() @MaxLength(200) clienteNombre?: string;
  @IsOptional() @IsString() @MaxLength(200) clienteRazonSocial?: string;

  /** Mesa o referencia para la cocina. */
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(60)
  mesa?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => VentaItemDto)
  items: VentaItemDto[];

  /** Lo que vio el cajero. Si no coincide con la carta actual, la venta se rechaza. */
  @IsNumber() @Min(0)
  total: number;
}

/** Con qué se pagó lo que faltaba. Tiene que sumar exactamente el saldo. */
export class CobrarVentaDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => PagoVentaDto)
  pagos: PagoVentaDto[];
}

export class AnularVentaDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(3, { message: 'Escribe el motivo de la anulación' })
  @MaxLength(200)
  motivo: string;
}
