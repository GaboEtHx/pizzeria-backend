import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID as uuid } from 'crypto';
import { Usuario } from './usuario.entity';
import { Rol } from '../common/enums/rol.enum';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(@InjectRepository(Usuario) private repo: Repository<Usuario>) {}

  async all() {
    const rows = await this.repo.find({ order: { createdAt: 'ASC' } });
    return rows.map(({ password, sesionVersion, ...rest }) => rest);
  }

  findByUsername(username: string) {
    return this.repo.findOne({ where: { username, activo: true } });
  }

  /** Usuario de una sesión, solo si sigue activo y su clave no cambió desde que entró. */
  async deSesion(id: string, version: number) {
    if (!id) return null;
    const user = await this.repo.findOne({ where: { id, activo: true } });
    return user && user.sesionVersion === version ? user : null;
  }

  async create(dto: CreateUsuarioDto) {
    const username = dto.username.trim().toLowerCase();
    const exists = await this.repo.findOne({ where: { username } });
    if (exists) throw new BadRequestException('Ya existe un usuario con ese nombre de usuario');

    const user = this.repo.create({
      id: uuid(),
      nombre: dto.nombre.trim(),
      username,
      password: await bcrypt.hash(dto.password, 12),
      rol: dto.rol,
      activo: true,
    });
    await this.repo.save(user);
    return { ok: true, id: user.id };
  }

  async update(id: string, dto: UpdateUsuarioDto) {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new BadRequestException('Usuario no encontrado');

    if (dto.rol !== Rol.ADMIN || dto.activo === false) await this.exigirOtroAdmin(user);

    user.nombre = dto.nombre.trim();
    user.rol = dto.rol;
    if (dto.activo !== undefined) {
      if (user.activo && !dto.activo) user.sesionVersion++;
      user.activo = dto.activo;
    }
    if (dto.botPedidos !== undefined) user.botPedidos = dto.botPedidos;
    if (dto.password) {
      user.sesionVersion++;
      user.password = await bcrypt.hash(dto.password, 12);
    }
    await this.repo.save(user);
    return { ok: true };
  }

  async softDelete(id: string) {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new BadRequestException('Usuario no encontrado');
    await this.exigirOtroAdmin(user);
    user.activo = false;
    user.sesionVersion++;
    await this.repo.save(user);
    return { ok: true };
  }

  /** Evita que el sistema se quede sin nadie que pueda administrarlo. */
  private async exigirOtroAdmin(user: Usuario) {
    if (user.rol !== Rol.ADMIN || !user.activo) return;
    if ((await this.repo.count({ where: { rol: Rol.ADMIN, activo: true } })) <= 1) {
      throw new BadRequestException('Es el único administrador activo. Crea otro antes de desactivarlo o cambiarle el rol');
    }
  }
}
