import { HttpException, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomBytes, randomUUID as uuid, timingSafeEqual } from 'crypto';
import { IsNull, Repository } from 'typeorm';
import { Producto } from '../catalogo/producto.entity';
import { redondear } from '../common/fecha-lima';
import { PedidosService } from '../pedidos/pedidos.service';
import { puedeUsarBot, Usuario } from '../usuarios/usuario.entity';
import { celularPeru, enlaceWhatsapp, textoSalida } from '../common/whatsapp';
import { Venta } from '../ventas/venta.entity';
import { VentasService } from '../ventas/ventas.service';
import { Borrador, leerPedido, PLANTILLA, ProductoCarta } from './leer-pedido';
import { TelegramChat } from './telegram-chat.entity';

type Botones = ({ text: string; callback_data: string } | { text: string; url: string })[][];

const MINUTOS_CODIGO = 15;
const AYUDA = 'Pega aquí el mensaje que llenó el cliente en WhatsApp y lo mando a caja.\n\n/plantilla te da el mensaje para enviarle al cliente.';
const SIN_PERMISO = 'Este bot es solo para el personal autorizado de Pizzería Gabriel.\n\nPide al administrador que te autorice. Luego entra al sistema, pulsa el ícono del avión de papel (arriba) y conecta tu Telegram.';

@Injectable()
export class TelegramService implements OnApplicationBootstrap {
  private readonly log = new Logger('Telegram');
  private readonly token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  private readonly api = process.env.TELEGRAM_API || 'https://api.telegram.org';
  /** Telegram lo repite en cada aviso: prueba que el aviso viene de verdad de ellos. */
  private readonly secreto = createHmac('sha256', process.env.JWT_SECRET || '').update(`telegram:${this.token}`).digest('hex');
  private readonly codigos = new Map<string, { usuarioId: string; vence: number }>();
  private bot = '';

  constructor(
    @InjectRepository(TelegramChat) private chats: Repository<TelegramChat>,
    @InjectRepository(Usuario) private usuarios: Repository<Usuario>,
    @InjectRepository(Producto) private productos: Repository<Producto>,
    private pedidos: PedidosService,
    private ventas: VentasService,
  ) {}

  /** Si Telegram falla, el resto del sistema arranca y funciona igual. */
  onApplicationBootstrap() {
    if (!this.token) return this.log.log('Sin TELEGRAM_BOT_TOKEN: el bot está apagado');
    this.pedidos.alResolver((p) => void this.avisarResultado(p));
    this.ventas.alSalir((v) => this.avisarSalida(v));
    void this.conectar(1);
  }

  private async conectar(intento: number): Promise<void> {
    const dominio = process.env.RAILWAY_PUBLIC_DOMAIN || process.env.TELEGRAM_DOMINIO;
    if (!dominio) return this.log.error('Falta RAILWAY_PUBLIC_DOMAIN: Telegram no sabe a dónde enviar los mensajes');
    try {
      const yo = await this.llamar<{ username: string }>('getMe');
      await this.llamar('setWebhook', { url: `https://${dominio}/api/telegram/webhook`, secret_token: this.secreto, allowed_updates: ['message', 'callback_query'] });
      await this.llamar('setMyCommands', { commands: [{ command: 'plantilla', description: 'Mensaje para enviarle al cliente' }, { command: 'ayuda', description: 'Cómo se usa' }] });
      this.bot = yo.username;
      this.log.log(`Bot @${yo.username} conectado`);
    } catch (e) {
      this.log.error(`No se pudo conectar el bot (intento ${intento}): ${(e as Error).message}`);
      if (intento < 6) setTimeout(() => void this.conectar(intento + 1), intento * 20_000).unref();
    }
  }

  /** La dirección lleva la clave del bot: ningún error debe mostrarla. */
  private async llamar<T = unknown>(metodo: string, datos: object = {}): Promise<T> {
    let r: { ok: boolean; result: T; description?: string };
    try {
      const res = await fetch(`${this.api}/bot${this.token}/${metodo}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
        signal: AbortSignal.timeout(10_000),
      });
      r = await res.json();
    } catch {
      throw new Error(`${metodo}: Telegram no responde`);
    }
    if (!r.ok) throw new Error(`${metodo}: ${r.description}`);
    return r.result;
  }

  private decir(chatId: string, text: string, botones?: Botones) {
    return this.llamar('sendMessage', { chat_id: chatId, text: text.slice(0, 4000), ...(botones && { reply_markup: { inline_keyboard: botones } }) });
  }

  // ── Desde el sistema: conectar el Telegram de un usuario ──

  async estado(usuarioId: string) {
    return { activo: !!this.bot, autorizado: !!(await this.autorizado(usuarioId)), bot: this.bot, conectados: await this.chats.count({ where: { usuarioId } }), plantilla: PLANTILLA };
  }

  crearCodigo(usuarioId: string) {
    const ahora = Date.now();
    for (const [c, d] of this.codigos) if (d.vence < ahora || d.usuarioId === usuarioId) this.codigos.delete(c);
    const codigo = randomBytes(9).toString('base64url');
    this.codigos.set(codigo, { usuarioId, vence: ahora + MINUTOS_CODIGO * 60_000 });
    return { enlace: `https://t.me/${this.bot}?start=${codigo}`, orden: `/start ${codigo}`, minutos: MINUTOS_CODIGO };
  }

  /** Usuarios con algún Telegram conectado. */
  async conectados() {
    return [...new Set((await this.chats.find()).map((c) => c.usuarioId))];
  }

  async desconectarTodos() {
    this.codigos.clear();
    await this.chats.clear();
    return { ok: true };
  }

  async desconectar(usuarioId: string) {
    for (const [c, d] of this.codigos) if (d.usuarioId === usuarioId) this.codigos.delete(c);
    await this.chats.delete({ usuarioId });
    return { ok: true };
  }

  // ── Desde Telegram ──

  esDeTelegram(secreto: unknown) {
    const a = Buffer.from(String(secreto || ''));
    const b = Buffer.from(this.secreto);
    return !!this.token && a.length === b.length && timingSafeEqual(a, b);
  }

  async recibir(aviso: any) {
    const mensaje = aviso?.message ?? aviso?.callback_query?.message;
    if (mensaje?.chat?.type !== 'private') return; // en grupos cualquiera podría pulsar los botones
    const chatId = String(mensaje.chat.id);
    try {
      if (aviso.callback_query) {
        await this.llamar('answerCallbackQuery', { callback_query_id: aviso.callback_query.id }).catch(() => {});
        await this.alPulsar(chatId, String(aviso.callback_query.data || ''));
      } else await this.alEscribir(chatId, String(mensaje.text || '').trim());
    } catch (e) {
      // Los errores del sistema (caja cerrada, precio cambiado) ya vienen escritos para la persona
      const deNegocio = e instanceof HttpException && e.getStatus() < 500;
      if (!deNegocio) this.log.error((e as Error).message);
      await this.decir(chatId, deNegocio ? `⚠️ ${e.message}` : '⚠️ Algo falló. Inténtalo otra vez.').catch(() => {});
    }
  }

  private async autorizado(usuarioId: string) {
    const u = await this.usuarios.findOne({ where: { id: usuarioId } });
    return u && puedeUsarBot(u) ? u : null;
  }

  /** Sin autorización tampoco recibe avisos, que llevan datos de clientes. */
  private async chatsDe(usuarioId: string) {
    return (await this.autorizado(usuarioId)) ? this.chats.find({ where: { usuarioId } }) : [];
  }

  private async quien(chatId: string) {
    const chat = await this.chats.findOne({ where: { chatId } });
    const usuario = chat && (await this.autorizado(chat.usuarioId));
    return usuario ? { chat, usuario } : null;
  }

  private async alEscribir(chatId: string, texto: string) {
    const codigo = texto.match(/^\/start\s+([\w-]{12})$/)?.[1];
    if (codigo) return this.vincular(chatId, codigo);
    const actual = await this.quien(chatId);
    if (!actual) return this.decir(chatId, SIN_PERMISO);
    if (/^\/plantilla\b/i.test(texto)) return this.decir(chatId, PLANTILLA);
    if (!texto || texto.startsWith('/')) return this.decir(chatId, AYUDA);

    if (/^\+?[\d\s().-]{5,20}$/.test(texto) && actual.chat.borrador) return this.ponerCelular(chatId, actual.chat, texto);

    const borrador = leerPedido(texto, await this.carta());
    if (!borrador) return this.decir(chatId, `No encontré la línea "Pedido:" en ese mensaje.\n\n${AYUDA}`);
    if (!borrador.lineas.length) return this.decir(chatId, 'El pedido no tiene productos. Escríbelos debajo de "Pedido:", uno por línea.');
    const id = uuid();
    await this.chats.update({ chatId }, { borradorId: id, borrador });
    return this.mostrar(chatId, id, borrador);
  }

  private async ponerCelular(chatId: string, chat: TelegramChat, texto: string) {
    const celular = celularPeru(texto);
    if (!celular) return this.decir(chatId, 'Ese número no parece un celular: debe tener 9 dígitos y empezar con 9. Escríbelo otra vez.');
    const borrador = { ...chat.borrador!, telefono: celular };
    const r = await this.chats.update({ chatId, borradorId: chat.borradorId! }, { borrador });
    if (r.affected) await this.mostrar(chatId, chat.borradorId!, borrador);
  }

  private async vincular(chatId: string, codigo: string) {
    const d = this.codigos.get(codigo);
    this.codigos.delete(codigo);
    const usuario = d && d.vence > Date.now() && (await this.autorizado(d.usuarioId));
    if (!usuario) return this.decir(chatId, 'Ese código ya venció o ya se usó. Pide uno nuevo en el sistema.');
    await this.chats.save({ chatId, usuarioId: usuario.id, borradorId: null, borrador: null });
    return this.decir(chatId, `✅ Listo, ${usuario.nombre}. Tu Telegram quedó conectado.\n\n${AYUDA}`);
  }

  private async alPulsar(chatId: string, data: string) {
    const actual = await this.quien(chatId);
    if (!actual) return this.decir(chatId, SIN_PERMISO);
    const [accion, id, a, b] = data.split(':');
    const { chat, usuario } = actual;
    if (!chat.borrador || chat.borradorId !== id) return this.decir(chatId, 'Ese pedido ya se envió o se reemplazó por otro.');
    const borrador = chat.borrador;

    if (accion === 'no') {
      await this.chats.update({ chatId, borradorId: id }, { borradorId: null, borrador: null });
      return this.decir(chatId, 'Pedido descartado.');
    }
    if (accion === 'ok') return this.enviar(chatId, id, borrador, usuario);

    if (accion === 'sc') {
      const sin = { ...borrador, sinCelular: true };
      await this.chats.update({ chatId, borradorId: id }, { borrador: sin });
      return this.mostrar(chatId, id, sin);
    }

    // op: elige una opción de la línea · qt: quita la línea
    const linea = borrador.lineas[Number(a)];
    if (!linea || linea.productId) return this.mostrar(chatId, id, borrador);
    if (accion === 'op' && linea.opciones?.[Number(b)]) Object.assign(linea, { productId: linea.opciones[Number(b)], opciones: undefined });
    if (accion === 'qt') borrador.lineas.splice(Number(a), 1);
    if (!borrador.lineas.length) {
      await this.chats.update({ chatId, borradorId: id }, { borradorId: null, borrador: null });
      return this.decir(chatId, 'El pedido quedó sin productos, así que lo descarté.');
    }
    // Id nuevo: los botones del mensaje anterior dejan de valer, porque las líneas cambiaron de sitio
    const nuevo = uuid();
    const r = await this.chats.update({ chatId, borradorId: id }, { borradorId: nuevo, borrador });
    if (r.affected) await this.mostrar(chatId, nuevo, borrador);
  }

  private async carta(): Promise<ProductoCarta[]> {
    const todos = await this.productos.find({ order: { nombre: 'ASC' } });
    return todos.filter((p) => p.control !== 'bebida_promo');
  }

  /** Pregunta por la primera línea dudosa, luego por el celular y, si todo está claro, pide confirmar. */
  private async mostrar(chatId: string, id: string, b: Borrador) {
    const porId = new Map((await this.carta()).map((p) => [p.id, p]));
    const i = b.lineas.findIndex((l) => !l.productId);
    if (i >= 0) {
      const l = b.lineas[i];
      const opciones = (l.opciones || []).map((o, n) => ({ p: porId.get(o), n })).filter((x) => x.p);
      const botones: Botones = opciones.map(({ p, n }) => [{ text: `${p!.nombre} (S/ ${p!.precio.toFixed(2)})`, callback_data: `op:${id}:${i}:${n}` }]);
      botones.push([{ text: '🗑 Quitar esta línea', callback_data: `qt:${id}:${i}` }]);
      return this.decir(chatId, opciones.length ? `¿Cuál es "${l.cantidad} ${l.texto}"?` : `"${l.texto}" no está en la carta. Quítalo o pega el mensaje corregido.`, botones);
    }
    if (b.direccion && !b.sinCelular && !celularPeru(b.telefono)) {
      return this.decir(chatId, `${b.telefono ? `"${b.telefono}" no parece un celular.` : 'Falta el celular del cliente.'} Escríbelo aquí (9 dígitos): sirve para avisarle cuando salga su pedido.`, [
        [{ text: 'Seguir sin celular', callback_data: `sc:${id}` }],
        [{ text: '❌ Descartar', callback_data: `no:${id}` }],
      ]);
    }
    const { total, filas } = this.sumar(b, porId);
    const bloques = [
      [`🧾 Pedido de ${b.nombre || 'cliente sin nombre'}`, b.documento && `${b.documento.length === 11 ? 'Factura, RUC' : 'DNI'} ${b.documento}`],
      filas,
      [
        `Total: S/ ${total.toFixed(2)}${b.direccion ? ' + delivery (lo pone caja)' : ''}`,
        `Pago: ${b.metodoPago}`,
        b.direccion ? `🛵 ${b.direccion}` : '🏠 Sin dirección: recoge en el local',
        b.telefono && `📞 ${b.telefono}`,
        b.nota && `📝 ${b.nota}`,
      ],
      b.avisos.map((a) => `⚠️ ${a}`),
    ];
    const resumen = bloques.map((x) => x.filter(Boolean).join('\n')).filter(Boolean);
    return this.decir(chatId, resumen.join('\n\n'), [[{ text: '✅ Enviar a caja', callback_data: `ok:${id}` }], [{ text: '❌ Descartar', callback_data: `no:${id}` }]]);
  }

  private sumar(b: Borrador, porId: Map<string, ProductoCarta>) {
    let total = 0;
    const filas = b.lineas.map((l) => {
      const p = porId.get(l.productId!);
      total += (p?.precio || 0) * l.cantidad;
      return `${l.cantidad} x ${p?.nombre || l.texto}: ${((p?.precio || 0) * l.cantidad).toFixed(2)}`;
    });
    return { total: redondear(total), filas };
  }

  private async enviar(chatId: string, id: string, b: Borrador, usuario: Usuario) {
    if (b.lineas.some((l) => !l.productId)) return this.mostrar(chatId, id, b);
    // Se retira antes de crear el pedido: si pulsan dos veces, el segundo ya no lo encuentra
    const r = await this.chats.update({ chatId, borradorId: id }, { borradorId: null, borrador: null });
    if (!r.affected) return;
    const cantidades = new Map<string, number>();
    for (const l of b.lineas) cantidades.set(l.productId!, (cantidades.get(l.productId!) || 0) + l.cantidad);
    const porId = new Map((await this.carta()).map((p) => [p.id, p]));
    try {
      await this.pedidos.crear(
        {
          tipoComprobante: b.documento.length === 11 && b.nombre ? 'factura' : 'boleta',
          metodoPago: b.metodoPago,
          delivery: !!b.direccion,
          deliveryDireccion: b.direccion || undefined,
          deliveryContacto: b.telefono || undefined,
          clienteDocumento: b.documento || undefined,
          clienteNombre: b.nombre || undefined,
          items: [...cantidades].map(([productId, cantidad]) => ({ productId, cantidad })),
          total: this.sumar(b, porId).total,
          mesa: b.nota || undefined,
          enviar: true,
        },
        { sub: usuario.id, username: usuario.username, nombre: usuario.nombre, rol: usuario.rol },
        { id, origen: 'whatsapp' },
      );
    } catch (e) {
      await this.chats.update({ chatId, borradorId: IsNull() }, { borradorId: id, borrador: b }).catch(() => {});
      throw e;
    }
    await this.decir(chatId, `✅ Pedido de ${b.nombre || 'cliente'} enviado a caja. Te aviso cuando lo acepten.`);
  }

  /** El delivery salió: quien atiende al cliente recibe el mensaje listo para reenviárselo por WhatsApp. */
  private async avisarSalida(v: Venta): Promise<boolean> {
    if (v.origen !== 'whatsapp' || !this.bot) return false;
    const usuarioId = await this.pedidos.autorDe(v.id);
    const chats = usuarioId ? await this.chatsDe(usuarioId) : [];
    const celular = celularPeru(v.deliveryContacto);
    const paraCliente = textoSalida(v);
    let avisado = false;
    for (const { chatId } of chats) {
      try {
        if (celular) {
          await this.decir(chatId, `🛵 Salió del local el pedido de ${v.clienteNombre || 'cliente sin nombre'} (${v.numeroComprobante}).`, [[{ text: '💬 Avisar al cliente por WhatsApp', url: enlaceWhatsapp(celular, paraCliente) }]]);
        } else {
          await this.decir(chatId, `🛵 Salió del local el pedido de ${v.clienteNombre || 'cliente sin nombre'} (${v.numeroComprobante}). No tiene celular; copia este mensaje y envíaselo:`);
          await this.decir(chatId, paraCliente);
        }
        avisado = true;
      } catch (e) {
        this.log.error((e as Error).message);
      }
    }
    return avisado;
  }

  /** Cuenta a quien lo mandó qué pasó con su pedido de WhatsApp. */
  private async avisarResultado(p: { origen: string | null; mozoId: string; cliente: string; comprobante?: string; total?: number; costoDelivery?: number | null; motivo?: string }) {
    if (p.origen !== 'whatsapp') return;
    try {
      const quien = p.cliente || 'cliente sin nombre';
      const texto = p.comprobante
        ? `👨‍🍳 Pedido de ${quien} aceptado: ${p.comprobante}\nTotal a cobrar: S/ ${p.total!.toFixed(2)}${p.costoDelivery ? ` (incluye S/ ${p.costoDelivery.toFixed(2)} de delivery)` : ''}`
        : `↩️ Caja rechazó el pedido de ${quien}: ${p.motivo}\n\nCorrige el mensaje y pégalo otra vez.`;
      for (const { chatId } of await this.chatsDe(p.mozoId)) await this.decir(chatId, texto);
    } catch (e) {
      this.log.error((e as Error).message);
    }
  }
}
