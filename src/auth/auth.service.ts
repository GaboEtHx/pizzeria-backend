import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsuariosService } from '../usuarios/usuarios.service';
import { JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { IntentosService } from './intentos.service';

// Se compara contra esto si el usuario no existe, para que la demora no revele qué usuarios hay
const HASH_FALSO = bcrypt.hashSync('usuario-inexistente', 12);

interface TokenPayload {
  sub: string;
  sv: number;
}

@Injectable()
export class AuthService {
  constructor(
    private usuarios: UsuariosService,
    private jwt: JwtService,
    private intentos: IntentosService,
  ) {}

  async login(usernameCrudo: string, password: string, ip: string) {
    const username = usernameCrudo.trim().toLowerCase();
    this.intentos.registrar(ip, username);

    const user = await this.usuarios.findByUsername(username);
    const ok = await bcrypt.compare(password, user?.password || HASH_FALSO);
    if (!user || !ok) throw new UnauthorizedException('Usuario o contraseña incorrectos');
    this.intentos.acierto(ip, username);

    const payload: TokenPayload = { sub: user.id, sv: user.sesionVersion };
    return {
      ok: true,
      token: this.jwt.sign(payload),
      role: user.rol,
      nombre: user.nombre,
      username: user.username,
    };
  }

  /** Rol y nombre salen de la base en cada petición: un cambio o una baja se aplica al instante. */
  async usuarioDe(payload: TokenPayload): Promise<JwtPayloadUser> {
    const user = await this.usuarios.deSesion(payload?.sub, payload?.sv);
    if (!user) throw new UnauthorizedException('Tu sesión terminó. Vuelve a ingresar');
    return { sub: user.id, username: user.username, rol: user.rol, nombre: user.nombre };
  }

  async usuarioDeToken(token: string) {
    return this.usuarioDe(await this.jwt.verifyAsync<TokenPayload>(token));
  }
}
