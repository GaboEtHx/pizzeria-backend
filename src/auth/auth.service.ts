import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class AuthService {
  constructor(
    private usuarios: UsuariosService,
    private jwt: JwtService,
  ) {}

  async login(username: string, password: string) {
    const user = await this.usuarios.findByUsername(username.trim().toLowerCase());
    if (!user || !user.activo) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos');
    }
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) {
      throw new UnauthorizedException('Usuario o contraseña incorrectos');
    }

    const payload = { sub: user.id, username: user.username, rol: user.rol, nombre: user.nombre };
    const token = this.jwt.sign(payload);
    return {
      ok: true,
      token,
      role: user.rol,
      nombre: user.nombre,
      username: user.username,
    };
  }
}
