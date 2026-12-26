import { Body, Controller, Delete, ForbiddenException, Get, Headers, HttpCode, Param, Post, ServiceUnavailableException, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtPayloadUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Rol } from '../common/enums/rol.enum';
import { TelegramService } from './telegram.service';

@Controller('telegram')
export class TelegramController {
  constructor(private telegram: TelegramService) {}

  /** Lo llama Telegram, sin sesión: se reconoce por la clave secreta de la cabecera. */
  @Post('webhook')
  @HttpCode(200)
  async webhook(@Headers('x-telegram-bot-api-secret-token') secreto: string, @Body() aviso: any) {
    if (!this.telegram.esDeTelegram(secreto)) throw new ForbiddenException();
    await this.telegram.recibir(aviso);
    return { ok: true };
  }

  @Get('estado')
  @UseGuards(JwtAuthGuard)
  estado(@CurrentUser() user: JwtPayloadUser) {
    return this.telegram.estado(user.sub);
  }

  @Post('codigo')
  @UseGuards(JwtAuthGuard)
  async codigo(@CurrentUser() user: JwtPayloadUser) {
    const { activo, autorizado } = await this.telegram.estado(user.sub);
    if (!autorizado) throw new ForbiddenException('El administrador debe autorizarte a usar el bot');
    if (!activo) throw new ServiceUnavailableException('El bot todavía no está activo');
    return this.telegram.crearCodigo(user.sub);
  }

  // ── Administrador: ver y quitar los Telegram de los demás ──
  @Get('conexiones')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  conectados() {
    return this.telegram.conectados();
  }

  @Delete('conexiones')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  desconectarTodos() {
    return this.telegram.desconectarTodos();
  }

  @Delete('conexiones/:usuarioId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.ADMIN)
  desconectarA(@Param('usuarioId') usuarioId: string) {
    return this.telegram.desconectar(usuarioId);
  }

  @Delete('conexion')
  @UseGuards(JwtAuthGuard)
  desconectar(@CurrentUser() user: JwtPayloadUser) {
    return this.telegram.desconectar(user.sub);
  }
}
