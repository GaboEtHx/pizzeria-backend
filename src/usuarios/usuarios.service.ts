import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { Usuario } from './usuario.entity';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(@InjectRepository(Usuario) private repo: Repository<Usuario>) {}

  async all() {
    const rows = await this.repo.find({ order: { createdAt: 'ASC' } });
    return rows.map(({ password, ...rest }) => rest);
  }

  findByUsername(username: string) {
    return this.repo.findOne({ where: { username, activo: true } });
  }

  async create(dto: CreateUsuarioDto) {
    const username = dto.username.trim().toLowerCase();
    const exists = await this.repo.findOne({ where: { username } });
    if (exists) throw new BadRequestException('Ya existe un usuario con ese nombre de usuario');

    const user = this.repo.create({
      id: uuid(),
      nombre: dto.nombre.trim(),
      username,
      password: await bcrypt.hash(dto.password, 10),
      rol: dto.rol,
      activo: true,
    });
    await this.repo.save(user);
    return { ok: true, id: user.id };
  }

  async update(id: string, dto: UpdateUsuarioDto) {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new BadRequestException('Usuario no encontrado');

    user.nombre = dto.nombre.trim();
    user.rol = dto.rol;
    if (dto.activo !== undefined) user.activo = dto.activo;
    if (dto.password && dto.password.trim()) {
      user.password = await bcrypt.hash(dto.password, 10);
    }
    await this.repo.save(user);
    return { ok: true };
  }

  async softDelete(id: string) {
    await this.repo.update({ id }, { activo: false });
    return { ok: true };
  }
}
