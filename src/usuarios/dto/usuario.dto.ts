import { IsBoolean, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Rol } from '../../common/enums/rol.enum';

export const CLAVE_MIN = 10;
/** bcrypt ignora lo que pase de 72 bytes. */
const CLAVE_MAX = 72;
const msgMin = { message: `La contraseña debe tener al menos ${CLAVE_MIN} caracteres` };
const msgMax = { message: `La contraseña no puede pasar de ${CLAVE_MAX} caracteres` };

export class CreateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nombre: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  username: string;

  @IsString()
  @MinLength(CLAVE_MIN, msgMin)
  @MaxLength(CLAVE_MAX, msgMax)
  password: string;

  @IsIn(Object.values(Rol))
  rol: Rol;
}

export class UpdateUsuarioDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nombre: string;

  @IsIn(Object.values(Rol))
  rol: Rol;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;

  @IsOptional()
  @IsBoolean()
  botPedidos?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(CLAVE_MIN, msgMin)
  @MaxLength(CLAVE_MAX, msgMax)
  password?: string;
}
