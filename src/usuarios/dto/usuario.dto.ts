import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';
import { Rol } from '../../common/enums/rol.enum';

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @MinLength(4)
  password: string;

  @IsIn([Rol.ADMIN, Rol.JEFE, Rol.CAJERO])
  rol: Rol;
}

export class UpdateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsIn([Rol.ADMIN, Rol.JEFE, Rol.CAJERO])
  rol: Rol;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @IsString()
  password?: string;
}
