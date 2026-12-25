import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { CONTROLES } from '../control-stock';

export class CreateCategoriaDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsOptional()
  @IsString()
  icon?: string;
}

export class UpdateCategoriaDto extends CreateCategoriaDto {}

export class CreateProductoDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsNumber()
  @Min(0)
  precio: number;

  @IsString()
  @IsNotEmpty()
  categoryId: string;

  /** Sin enviar: se deduce al crear y no cambia al editar. null: no lleva control. */
  @IsOptional()
  @IsIn(CONTROLES)
  control?: string | null;
}

export class UpdateProductoDto extends CreateProductoDto {}
