import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

class VentaItemDto {
  @IsString() productId: string;
  @IsString() producto: string;
  @IsNumber() precio: number;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() categoria?: string;
  @IsNumber() @Min(1) cantidad: number;
}

export class CreateVentaDto {
  @IsOptional() @IsString() numeroComprobante?: string;

  @IsIn(['boleta', 'factura'])
  tipoComprobante: 'boleta' | 'factura';

  @IsString() @IsNotEmpty()
  metodoPago: string;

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
  @ValidateNested({ each: true })
  @Type(() => VentaItemDto)
  items: VentaItemDto[];

  @IsNumber() @Min(0)
  total: number;
}
