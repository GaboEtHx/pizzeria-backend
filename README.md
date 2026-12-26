# 🍕 Pizzería Gabriel — Backend (NestJS)

API REST + WebSocket que reemplaza al servidor `api_server.py` (FastAPI) original,
manteniendo el mismo modelo de datos y las mismas reglas de negocio.

## Stack
- **NestJS 10** + TypeScript
- **TypeORM** + **MySQL** (driver `mysql2`)
- **JWT** (`@nestjs/jwt` + `passport-jwt`) en lugar de tokens de sesión en memoria
- **Roles**: `admin`, `jefe`, `cajero`, `mozo` (guard `@Roles(...)`)
- **Socket.IO** para tiempo real (equivalente al `ConnectionManager` de WebSockets)

## Cómo correrlo

> 📘 Guía completa paso a paso (instalar MySQL en Windows incluido): ver
> **`GUIA_INSTALACION.md`** en la raíz del proyecto.

```bash
# 1. Crea la base de datos en MySQL (una sola vez)
#    CREATE DATABASE pizzeria_gabriel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 2. Configura la conexión
cp .env.example .env
# completa JWT_SECRET, ADMIN_PASSWORD_INICIAL y los datos de MySQL

# 3. Instala y arranca
npm install
npm run start:dev
```

La API queda en `http://localhost:3000/api`. Las tablas se crean con
migraciones (`src/database/migrations`). La primera vez se siembran la carta, la
configuración por defecto y el usuario `admin` con la clave de
`ADMIN_PASSWORD_INICIAL`; los demás usuarios se crean desde el panel.

> 🔒 Antes de publicar, lee `SEGURIDAD.md` en la raíz del proyecto.

### Cambiar las tablas
`synchronize` está desactivado a propósito porque puede borrar datos. Para agregar o
cambiar una columna: edita la entidad, crea una migración nueva y agrégala al final
de `src/database/migrations/index.ts`.

> 🗃️ `seed.sql` (en esta misma carpeta) tiene una carta de demostración en SQL puro (sin usuarios),
> por si alguna vez quieres repoblar la base a mano. **No hace falta ejecutarlo**
> en un arranque normal: el backend ya siembra solo la primera vez.

## Estructura

```
src/
├── auth/            Login + JWT + estrategia passport
├── usuarios/         CRUD de usuarios (solo admin)
├── catalogo/         Categorías y productos (lectura: todos, escritura: admin)
├── ventas/           Registro de ventas + correlativo de boleta/factura
├── pedidos/          Pedidos del mozo que caja acepta y convierte en ventas
├── gastos/           Gastos/compras de insumos del día
├── jornadas/         Cierre y reapertura de jornada
├── config/           Config de boleta/factura/sistema + tokens DNI/RUC + caché clientes
├── proxy/            Proxy a ApisPerú para consulta de DNI/RUC (oculta el token)
├── realtime/         Gateway de Socket.IO (nueva_venta, categorias_updated, etc.)
└── database/         Seed de datos iniciales (usuarios, menú de demo, config)
```

## Endpoints principales

Todos bajo el prefijo `/api`. Requieren header `Authorization: Bearer <token>`
salvo `POST /auth/login` y `GET /carta`.

- `POST /auth/login` → `{ token, role, nombre, username }`
- `GET/POST/PUT/DELETE /usuarios` (solo admin)
- `GET /categorias`, `GET /productos` (cualquier rol) · `POST/PUT/DELETE` (solo admin)
- `GET/POST /ventas` (todos menos el mozo) · `GET /ventas/anuladas` y `POST /ventas/:id/anular` (jefe/admin)
- `GET /pedidos/mios`, `POST /pedidos`, `PUT /pedidos/:id`, `POST /pedidos/:id/{enviar,recuperar,cancelar}` (mozo, solo los suyos)
- `GET /pedidos/pendientes`, `POST /pedidos/:id/{aceptar,devolver}` (cajero, jefe, admin)
- `GET /telegram/estado`, `POST /telegram/codigo`, `DELETE /telegram/conexion` (todos) y `POST /telegram/webhook` (solo Telegram)
- `GET/POST/PUT/DELETE /gastos` (todos menos el mozo)
- `GET /carta` (pública, sin sesión: categorías y precios para la página web)
- `GET /jornadas` (historial) · `GET /jornadas/:fecha` (totales y stock del día); solo jefe/admin
- `PUT /jornadas/:fecha/stock` (jefe/admin): masas y gaseosas que entran ese día
- `POST /jornadas/:fecha/cerrar` (solo jefe) · `POST /jornadas/:fecha/reabrir` (jefe/admin)
- `GET/PUT /config/:tipo` (`boleta` | `factura` | `sistema`)
- `GET/PUT /tokens-api` (solo admin; nunca devuelve el token)
- `GET /proxy/dni/:numero`, `GET /proxy/ruc/:numero`

## Control de masas y gaseosas
- Queda = sobró de ayer + ingresado hoy + comprado − vendido − gratis. Se calcula en `jornadas/stock.service.ts`
  con las ventas y los gastos; anular una venta o borrar la compra lo corrige solo.
- Qué descuenta cada producto está en `productos.control` (ver `catalogo/control-stock.ts`) y se cambia al editar el producto.
- Se preparan masas pequeñas, medianas y grandes. Una personal gasta 1/8 de grande (una tajada) y una extra grande, 1 grande (`CONSUMO`).
- Cada pizza extra grande descuenta además una `bebida_promo` (Pepsi de litro y medio), que no aparece en la carta porque no se vende sola.
- Al cerrar la caja se guarda una foto del stock. Si se corrige un día pasado, hay que reabrir y cerrar también los siguientes.
- Vender sin stock no se bloquea: el faltante aparece en rojo y al día siguiente pasa 0.

## Pago y edición de ventas
- Una venta nace **pendiente de pago** (`monto_pagado = 0`). `POST /ventas/:id/cobro` cobra el saldo con uno o varios métodos y `DELETE /ventas/:id/cobro` lo deshace.
- `PUT /ventas/:id` cambia el pedido con el mismo número, mientras la caja del día esté abierta y no se haya enviado a SUNAT. Si ya había pagado, queda pendiente solo la diferencia. Responde qué se agregó y qué se quitó, para el ticket de cocina.
- Tipos: `boleta`, `factura` y `simple` (pedido simple: solo nombre de referencia, serie `P001`, `sunat_estado = NO_APLICA`).
- `metodo_pago` y `pagos_json` siempre suman el total; de ahí sale el cierre.

## Pedidos del mozo
- Estados: `tomado` → `enviado` → `en_caja`. Caja puede devolverlo (vuelve a `tomado` con el motivo) y el mozo puede cancelarlo mientras no lo envíe.
- Al aceptarlo se crea la venta con el mismo id del pedido y `ventas.mozo` = nombre del mozo. Las ventas hechas en caja tienen `mozo` vacío.
- El pedido no usa número de boleta ni descuenta stock: eso ocurre recién al aceptarlo.
- Si se limpian las ventas de prueba, hay que vaciar también `pedidos`.

## Bot de Telegram (pedidos de WhatsApp)
- `src/telegram/`. El personal pega el mensaje que llenó el cliente, el bot lo lee (`leer-pedido.ts`), pregunta lo dudoso y, al confirmar, crea un pedido `enviado` con `origen = 'whatsapp'`.
- Se enciende con la variable `TELEGRAM_BOT_TOKEN` (la da @BotFather). Usa `RAILWAY_PUBLIC_DOMAIN`, que Railway ya define, para recibir los mensajes. Sin la clave, el bot queda apagado y lo demás funciona igual.
- En delivery pide el celular del cliente si falta. Al marcar **Salió del local** (`POST /ventas/:id/salio`), manda a quien pasó el pedido un botón que abre el WhatsApp del cliente con el mensaje escrito.
- Solo responde a Telegrams conectados desde el sistema (ícono del avión de papel). El administrador autoriza a cada cajero o mozo en Usuarios (`usuarios.bot_pedidos`); jefe y admin no lo necesitan. Si se desactiva al usuario, su Telegram deja de funcionar.
- Al limpiar las ventas de prueba no hace falta tocar `telegram_chats`.

## Pendiente / fuera de alcance de esta primera versión
Estas funciones del sistema original son específicas de Windows/escritorio y no
aplican igual a un backend desplegable en la nube; quedan como siguiente paso:
- Selección de impresora y carpeta vía diálogos nativos de Windows
- Emisión electrónica SUNAT
