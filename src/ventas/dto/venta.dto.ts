import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

class VentaItemDto {
  @IsString() productId: string;
  @IsString() producto: string;
  @IsNumber() @Min(0) precio: number;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() categoria?: string;
  @IsNumber() @Min(1) cantidad: number;
}

class PagoVentaDto {
  @IsIn(['efectivo', 'tarjeta', 'yape', 'plin']) metodo: string;
  @IsNumber() @Min(0.01) monto: number;
}

export class CreateVentaDto {
  @IsOptional() @IsString() numeroComprobante?: string;

  @IsIn(['boleta', 'factura'])
  tipoComprobante: 'boleta' | 'factura';

  @IsIn(['efectivo', 'tarjeta', 'yape', 'plin', 'mixto'])
  metodoPago: string;

  /** Obligatorio en pagos mixtos: cuánto se pagó con cada método. */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PagoVentaDto)
  pagos?: PagoVentaDto[];

  @IsOptional() @IsBoolean() delivery?: boolean;
  @IsOptional() @IsString() deliveryDireccion?: string;
  @IsOptional() @IsString() deliveryReferencia?: string;
  @IsOptional() @IsString() deliveryContacto?: string;
  @IsOptional() @IsString() deliveryNombre?: string;

  @IsOptional() @IsString() clienteDocumento?: string;
  @IsOptional() @IsString() clienteNombre?: string;
  @IsOptional() @IsString() clienteRazonSocial?: string;

  @IsOptional() @IsString() cajero?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => VentaItemDto)
  items: VentaItemDto[];

  @IsNumber() @Min(0)
  total: number;
}
