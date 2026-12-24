import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class TokenApisPeruDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  token: string;
}
