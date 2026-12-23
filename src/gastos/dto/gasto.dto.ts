import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateGastoDto {
  @IsOptional() @IsString() fecha?: string;
  @IsString() @IsNotEmpty() insumo: string;
  @IsOptional() @IsString() cantidad?: string;
  @IsNumber() @Min(0) monto: number;
  @IsOptional() @IsString() hora?: string;
  @IsOptional() @IsString() registradoPor?: string;
}

export class UpdateGastoDto {
  @IsOptional() @IsString() insumo?: string;
  @IsOptional() @IsString() cantidad?: string;
  @IsOptional() @IsNumber() @Min(0) monto?: number;
  @IsOptional() @IsString() hora?: string;
}
