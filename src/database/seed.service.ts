import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { Usuario } from '../usuarios/usuario.entity';
import { Categoria } from '../catalogo/categoria.entity';
import { Producto } from '../catalogo/producto.entity';
import { Configuracion } from '../config/configuracion.entity';
import { ApiToken } from '../config/api-token.entity';
import { Rol } from '../common/enums/rol.enum';

/**
 * Siembra datos iniciales al arrancar si la base de datos está vacía.
 * Equivalente a la función _seed() de database.py.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(Usuario) private usuarios: Repository<Usuario>,
    @InjectRepository(Categoria) private categorias: Repository<Categoria>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    @InjectRepository(Configuracion) private config: Repository<Configuracion>,
    @InjectRepository(ApiToken) private tokens: Repository<ApiToken>,
  ) {}

  async onApplicationBootstrap() {
    await this.seedUsuarios();
    await this.seedConfig();
    await this.seedMenu();
    this.logger.log('✅ Base de datos lista (seed verificado)');
  }

  private async seedUsuarios() {
    const count = await this.usuarios.count();
    if (count > 0) return;
    const now = new Date();
    const defaults: Array<[string, string, string, Rol]> = [
      ['Administrador', 'admin', '1234', Rol.ADMIN],
      ['Cajero Principal', 'cajero', '0000', Rol.CAJERO],
      ['Jefe de Local', 'jefe', '5678', Rol.JEFE],
    ];
    for (const [nombre, username, password, rol] of defaults) {
      await this.usuarios.save(
        this.usuarios.create({
          id: uuid(),
          nombre,
          username,
          password: await bcrypt.hash(password, 10),
          rol,
          activo: true,
          createdAt: now,
          updatedAt: now,
        }),
      );
    }
    this.logger.log('👤 Usuarios por defecto creados (admin/1234, cajero/0000, jefe/5678)');
  }

  private async seedConfig() {
    const defaults: Record<string, Record<string, any>> = {
      auth: { adminPin: '1234', cajeroPin: '0000', jefePin: '5678' },
      boleta: {
        ruc: '20123456789',
        razonSocial: 'PIZZERÍA GABRIEL S.A.C.',
        direccion: 'Av. Principal 123, Miraflores, Lima',
        telefono: '01-234-5678',
        email: 'contacto@pizzeriagabriel.pe',
        serie: 'B001',
        correlativo: 1,
        leyenda: 'Gracias por su preferencia. ¡Vuelva pronto!',
      },
      factura: {
        ruc: '20123456789',
        razonSocial: 'PIZZERÍA GABRIEL S.A.C.',
        direccion: 'Av. Principal 123, Miraflores, Lima',
        telefono: '01-234-5678',
        email: 'contacto@pizzeriagabriel.pe',
        serie: 'F001',
        correlativo: 1,
        leyenda: 'Gracias por su preferencia.',
      },
      sistema: { pdfFolder: '', autoPrint: false, printerName: '', currency: 'S/', igv: 18, apisToken: '' },
    };
    for (const [clave, valor] of Object.entries(defaults)) {
      const exists = await this.config.findOne({ where: { clave } });
      if (!exists) await this.config.save({ clave, valor });
    }

    const tokenCount = await this.tokens.count();
    if (tokenCount === 0) {
      await this.tokens.save({
        id: 'apisperu_principal',
        proveedor: 'apisperu',
        nombre: 'ApisPerú Principal',
        token: '',
        activo: true,
      });
    }
  }

  private async seedMenu() {
    const count = await this.categorias.count();
    if (count > 0) return;

    const cats: Array<[string, string]> = [
      ['Pizzas Clásicas', '🍕'],
      ['Pizzas Especiales', '⭐'],
      ['Pastas', '🍝'],
      ['Bebidas', '🥤'],
      ['Postres', '🍰'],
      ['Entradas', '🥗'],
    ];
    const catIds: Record<string, string> = {};
    let orden = 0;
    for (const [nombre, icon] of cats) {
      const id = uuid();
      catIds[nombre] = id;
      await this.categorias.save({ id, nombre, icon, orden: orden++ });
    }

    const prods: Array<[string, string, number]> = [
      ['Pizza Margherita Personal', 'Pizzas Clásicas', 18],
      ['Pizza Margherita Familiar', 'Pizzas Clásicas', 32],
      ['Pizza Napolitana Personal', 'Pizzas Clásicas', 20],
      ['Pizza Napolitana Familiar', 'Pizzas Clásicas', 36],
      ['Pizza Mozzarella Personal', 'Pizzas Clásicas', 19],
      ['Pizza Cuatro Quesos Personal', 'Pizzas Especiales', 25],
      ['Pizza Cuatro Quesos Familiar', 'Pizzas Especiales', 45],
      ['Pizza Hawaiana Personal', 'Pizzas Especiales', 22],
      ['Pizza Hawaiana Familiar', 'Pizzas Especiales', 40],
      ['Pizza BBQ Chicken Personal', 'Pizzas Especiales', 27],
      ['Pizza BBQ Chicken Familiar', 'Pizzas Especiales', 48],
      ['Pizza Pepperoni Personal', 'Pizzas Especiales', 24],
      ['Pizza Pepperoni Familiar', 'Pizzas Especiales', 42],
      ['Pasta Fettuccini Alfredo', 'Pastas', 22],
      ['Pasta Fettuccini Bolognesa', 'Pastas', 22],
      ['Pasta Penne Arrabbiata', 'Pastas', 20],
      ['Pasta Carbonara', 'Pastas', 24],
      ['Gaseosa Personal', 'Bebidas', 4],
      ['Gaseosa 1.5L', 'Bebidas', 8],
      ['Agua Mineral', 'Bebidas', 3],
      ['Jugo Natural', 'Bebidas', 7],
      ['Cerveza', 'Bebidas', 7],
      ['Tiramisú', 'Postres', 12],
      ['Brownie con Helado', 'Postres', 10],
      ['Panna Cotta', 'Postres', 10],
      ['Pan al Ajo (6 piezas)', 'Entradas', 8],
      ['Ensalada César', 'Entradas', 15],
      ['Alitas BBQ (8 piezas)', 'Entradas', 20],
    ];
    for (const [nombre, catNombre, precio] of prods) {
      await this.productos.save({ id: uuid(), nombre, precio, categoryId: catIds[catNombre] });
    }
    this.logger.log('🍕 Menú de demostración sembrado (6 categorías, 28 productos)');
  }
}
