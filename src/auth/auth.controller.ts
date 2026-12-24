import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

const EN_RAILWAY = !!(process.env.RAILWAY_ENVIRONMENT_ID || process.env.RAILWAY_ENVIRONMENT_NAME);

/** Railway pone la IP real en X-Real-IP; fuera de Railway esa cabecera la podría inventar cualquiera. */
function ipDe(req: Request): string {
  return (EN_RAILWAY && req.get('x-real-ip')) || req.ip || 'desconocida';
}

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto.username, dto.password, ipDe(req));
  }

  @Post('logout')
  logout() {
    // El frontend simplemente descarta el token (JWT stateless).
    return { ok: true };
  }
}
