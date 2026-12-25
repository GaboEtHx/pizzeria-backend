import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { CreateVentaDto } from '../../ventas/dto/venta.dto';

const recortar = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class GuardarPedidoDto extends CreateVentaDto {
  @Transform(recortar)
  @IsOptional()
  @IsString()
  @MaxLength(60)
  mesa?: string;

  /** true: se manda a caja de una vez. */
  @IsOptional()
  @IsBoolean()
  enviar?: boolean;
}

export class DevolverPedidoDto {
  @Transform(recortar)
  @IsString()
  @MinLength(3, { message: 'Escribe qué debe corregir el mozo' })
  @MaxLength(200)
  motivo: string;
}
