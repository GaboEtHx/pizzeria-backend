import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { randomUUID as uuid } from 'crypto';
import { Categoria } from './categoria.entity';
import { Producto } from './producto.entity';
import { deducirControl } from './control-stock';
import { CreateCategoriaDto, CreateProductoDto, UpdateCategoriaDto, UpdateProductoDto } from './dto/catalogo.dto';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class CatalogoService {
  constructor(
    @InjectRepository(Categoria) private categorias: Repository<Categoria>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    private realtime: RealtimeGateway,
  ) {}

  allCategorias() {
    return this.categorias.find({ order: { orden: 'ASC', createdAt: 'ASC' } });
  }

  async addCategoria(dto: CreateCategoriaDto) {
    const max = await this.categorias
      .createQueryBuilder('c')
      .select('COALESCE(MAX(c.orden), 0)', 'max')
      .getRawOne();
    const cat = this.categorias.create({
      id: uuid(),
      nombre: dto.nombre,
      icon: dto.icon || '🍕',
      orden: (max?.max || 0) + 1,
    });
    await this.categorias.save(cat);
    this.realtime.broadcast('categorias_updated');
    return { ok: true, id: cat.id };
  }

  async updateCategoria(id: string, dto: UpdateCategoriaDto) {
    await this.categorias.update({ id }, { nombre: dto.nombre, icon: dto.icon || '🍕' });
    this.realtime.broadcast('categorias_updated');
    return { ok: true };
  }

  async deleteCategoria(id: string) {
    await this.categorias.delete({ id });
    this.realtime.broadcast('categorias_updated');
    return { ok: true };
  }

  /** Carta para la página web: solo lo que un cliente debe ver, sin fechas internas. */
  async cartaPublica() {
    const [categorias, productos] = await Promise.all([this.allCategorias(), this.allProductos()]);
    return {
      categorias: categorias.map(({ id, nombre, icon, orden }) => ({ id, nombre, icon, orden })),
      // La gaseosa de regalo no se vende sola
      productos: productos.filter((p) => p.control !== 'bebida_promo').map(({ id, nombre, precio, categoryId }) => ({ id, nombre, precio, categoryId })),
    };
  }

  allProductos() {
    return this.productos.find({ order: { createdAt: 'ASC' } });
  }

  async addProducto(dto: CreateProductoDto) {
    const categoria = await this.categorias.findOne({ where: { id: dto.categoryId } });
    const prod = this.productos.create({
      id: uuid(),
      nombre: dto.nombre,
      precio: dto.precio,
      categoryId: dto.categoryId,
      control: dto.control !== undefined ? dto.control : deducirControl(dto.nombre, categoria?.nombre),
    });
    await this.productos.save(prod);
    await this.dejarUnaPromo(prod);
    this.realtime.broadcast('productos_updated');
    return { ok: true, id: prod.id };
  }

  async updateProducto(id: string, dto: UpdateProductoDto) {
    await this.productos.update({ id }, { nombre: dto.nombre, precio: dto.precio, categoryId: dto.categoryId, control: dto.control });
    await this.dejarUnaPromo({ id, control: dto.control });
    this.realtime.broadcast('productos_updated');
    return { ok: true };
  }

  /** Solo una bebida sale gratis con las extra grandes: marcar otra desmarca la anterior. */
  private async dejarUnaPromo({ id, control }: Pick<Producto, 'id' | 'control'>) {
    if (control === 'bebida_promo') await this.productos.update({ id: Not(id), control }, { control: 'bebida' });
  }

  async deleteProducto(id: string) {
    await this.productos.delete({ id });
    this.realtime.broadcast('productos_updated');
    return { ok: true };
  }
}
