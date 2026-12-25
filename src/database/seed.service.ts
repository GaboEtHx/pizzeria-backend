import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID as uuid } from 'crypto';
import { Usuario } from '../usuarios/usuario.entity';
import { Categoria } from '../catalogo/categoria.entity';
import { Producto } from '../catalogo/producto.entity';
import { BEBIDAS, deducirControl } from '../catalogo/control-stock';
import { Configuracion } from '../config/configuracion.entity';
import { ApiToken } from '../config/api-token.entity';
import { CLAVE_MIN } from '../usuarios/dto/usuario.dto';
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

  /** En una base vacía crea solo al administrador; los demás se crean desde el panel. */
  private async seedUsuarios() {
    if ((await this.usuarios.count()) > 0) return this.avisarClavesDeFabrica();

    const password = process.env.ADMIN_PASSWORD_INICIAL || '';
    if (password.length < CLAVE_MIN) {
      throw new Error(`Base de datos nueva: define ADMIN_PASSWORD_INICIAL (mínimo ${CLAVE_MIN} caracteres) para crear al usuario "admin"`);
    }
    await this.usuarios.save({
      id: uuid(),
      nombre: 'Administrador',
      username: 'admin',
      password: await bcrypt.hash(password, 12),
      rol: Rol.ADMIN,
      activo: true,
    });
    this.logger.log('👤 Usuario "admin" creado. Ya puedes borrar ADMIN_PASSWORD_INICIAL');
  }

  /** Las claves con las que se instalaba antes el sistema son públicas. */
  private async avisarClavesDeFabrica() {
    for (const u of await this.usuarios.find({ where: { activo: true } })) {
      for (const clave of ['1234', '0000', '5678']) {
        if (await bcrypt.compare(clave, u.password)) {
          this.logger.warn(`⚠️ El usuario "${u.username}" sigue con una contraseña de fábrica. Cámbiala ya en Usuarios`);
        }
      }
    }
  }

  private async seedConfig() {
    const defaults: Record<string, Record<string, any>> = {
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
      sistema: { pdfFolder: '', autoPrint: false, printerName: '', currency: 'S/', igv: 18 },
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
      ['Bebidas', '🥤'],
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

    for (const [nombre, precio] of BEBIDAS) prods.push([nombre, 'Bebidas', precio]);

    for (const [nombre, catNombre, precio] of prods) {
      await this.productos.save({ id: uuid(), nombre, precio, categoryId: catIds[catNombre], control: deducirControl(nombre, catNombre) });
    }
    this.logger.log(`🍕 Carta oficial de Pizzería Gabriel sembrada (${cats.length} categorías, ${prods.length} productos)`);
  }
}
