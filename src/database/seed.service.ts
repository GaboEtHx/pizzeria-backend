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
        direccion: 'Urb. Las Casuarinas II Etapa Mz Q Lt 12, Nuevo Chimbote',
        telefono: '01-234-5678',
        email: 'contacto@pizzeriagabriel.pe',
        serie: 'B001',
        correlativo: 1,
        leyenda: 'Gracias por su preferencia. ¡Vuelva pronto!',
      },
      factura: {
        ruc: '20123456789',
        razonSocial: 'PIZZERÍA GABRIEL S.A.C.',
        direccion: 'Urb. Las Casuarinas II Etapa Mz Q Lt 12, Nuevo Chimbote',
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

  /**
   * Menú real de Pizzería Gabriel (carta oficial).
   * Las pizzas se venden en 4 tamaños con precio fijo por tamaño dentro
   * de cada categoría (Clásicas / Especiales / VIP); el resto son platos
   * de precio único.
   */
  private async seedMenu() {
    const count = await this.categorias.count();
    if (count > 0) return;

    const cats: Array<[string, string]> = [
      ['Pizzas Clásicas', '🍕'],
      ['Pizzas Especiales', '⭐'],
      ['Pizzas VIP', '👑'],
      ['Exclusivas', '🍽️'],
      ['Extra Grandes', '🧀'],
    ];
    const catIds: Record<string, string> = {};
    let orden = 0;
    for (const [nombre, icon] of cats) {
      const id = uuid();
      catIds[nombre] = id;
      await this.categorias.save({ id, nombre, icon, orden: orden++ });
    }

    type Tamanios = [personal: number, pequena: number, mediana: number, grande: number];

    // Pizzas Clásicas: Personal 8.50 / Pequeña 30 / Mediana 40 / Grande 50
    const clasicas: string[] = [
      'Margarita',
      'Tocino con Chorizo',
      'Americana',
      'Salame',
      'Hawaina',
      'Tropical',
      'Pepperoni',
    ];
    const precioClasicas: Tamanios = [8.5, 30, 40, 50];

    // Pizzas Especiales: Personal 9 / Pequeña 32 / Mediana 42 / Grande 52
    const especiales: string[] = [
      'Bolognesa',
      'Milanesa',
      'Alemana',
      'Caribeña',
      'Continental',
      'Queen',
      'Mozarella',
      'Pollo',
      'Carne',
    ];
    const precioEspeciales: Tamanios = [9, 32, 42, 52];

    // Pizzas VIP: mismos precios que Especiales
    const vip: string[] = [
      "D' Gabriel",
      'Criolla',
      'Mexicana',
      'Mediterránea',
      'Brócoli',
      'Vegetariana',
      'Champiñones',
      'Atún',
      'Lomito',
    ];
    const precioVip: Tamanios = [9, 32, 42, 52];

    const tamanioNombre = ['Personal', 'Pequeña', 'Mediana', 'Grande'];

    const prods: Array<[string, string, number]> = [];

    const agregarPizzas = (nombres: string[], categoria: string, precios: Tamanios) => {
      for (const nombre of nombres) {
        tamanioNombre.forEach((tamanio, i) => {
          prods.push([`Pizza ${nombre} ${tamanio}`, categoria, precios[i]]);
        });
      }
    };

    agregarPizzas(clasicas, 'Pizzas Clásicas', precioClasicas);
    agregarPizzas(especiales, 'Pizzas Especiales', precioEspeciales);
    agregarPizzas(vip, 'Pizzas VIP', precioVip);

    // Exclusivas: precio único
    prods.push(
      ['Lasagña Bolognesa', 'Exclusivas', 22],
      ['Chicken Roll', 'Exclusivas', 12],
      ['Pizza Gallega', 'Exclusivas', 12],
      ['Beef Roll', 'Exclusivas', 12],
      ['Quesadilla', 'Exclusivas', 8],
      ['Pan al Ajo Clásico', 'Exclusivas', 5],
      ['Pan al Ajo Especial', 'Exclusivas', 6],
    );

    // Extra Grandes: doble queso + gaseosa + pan al ajo, precio único S/55
    const extraGrandes: string[] = [
      'Ginebra',
      'Italiana',
      'Gabrielazo',
      'Cuatro Estaciones',
      'Cuatro Quesos',
      'Mitad por Mitad',
      'Cuarteta',
    ];
    for (const nombre of extraGrandes) {
      prods.push([nombre, 'Extra Grandes', 55]);
    }

    for (const [nombre, catNombre, precio] of prods) {
      await this.productos.save({ id: uuid(), nombre, precio, categoryId: catIds[catNombre] });
    }
    this.logger.log(`🍕 Carta oficial de Pizzería Gabriel sembrada (${cats.length} categorías, ${prods.length} productos)`);
  }
}
