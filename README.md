# 🍕 Pizzería Gabriel — Backend (NestJS)

API REST + WebSocket que reemplaza al servidor `api_server.py` (FastAPI) original,
manteniendo el mismo modelo de datos y las mismas reglas de negocio.

## Stack
- **NestJS 10** + TypeScript
- **TypeORM** + **MySQL** (driver `mysql2`)
- **JWT** (`@nestjs/jwt` + `passport-jwt`) en lugar de tokens de sesión en memoria
- **Roles**: `admin`, `jefe`, `cajero` (guard `@Roles(...)`)
- **Socket.IO** para tiempo real (equivalente al `ConnectionManager` de WebSockets)

## Cómo correrlo

> 📘 Guía completa paso a paso (instalar MySQL en Windows incluido): ver
> **`GUIA_INSTALACION.md`** en la raíz del proyecto.

```bash
# 1. Crea la base de datos en MySQL (una sola vez)
#    CREATE DATABASE pizzeria_gabriel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 2. Configura la conexión
cp .env.example .env
# edita .env si tu usuario/password/host de MySQL son distintos

# 3. Instala y arranca
npm install
npm run start:dev
```

La API queda en `http://localhost:3000/api`. Las tablas se crean solas
(`synchronize: true`) y al iniciar por primera vez se siembra automáticamente
(ver `src/database/seed.service.ts`):

| Rol | Usuario | Contraseña |
|-----|---------|------------|
| 👑 Admin | `admin` | `1234` |
| 👔 Jefe | `jefe` | `5678` |
| 🧑‍💼 Cajero | `cajero` | `0000` |

> Cámbialas desde el panel de **Usuarios** una vez dentro.

También se siembran 6 categorías y 28 productos de demostración, y la
configuración por defecto de boleta/factura/sistema.

> 🗃️ `seed.sql` (en esta misma carpeta) tiene estos mismos datos en SQL puro,
> por si alguna vez quieres repoblar la base a mano. **No hace falta ejecutarlo**
> en un arranque normal: el backend ya siembra solo la primera vez.

## Estructura

```
src/
├── auth/            Login + JWT + estrategia passport
├── usuarios/         CRUD de usuarios (solo admin)
├── catalogo/         Categorías y productos (lectura: todos, escritura: admin)
├── ventas/           Registro de ventas + correlativo de boleta/factura
├── gastos/           Gastos/compras de insumos del día
├── jornadas/         Cierre y reapertura de jornada
├── config/           Config de boleta/factura/sistema + tokens DNI/RUC + caché clientes
├── proxy/            Proxy a ApisPerú para consulta de DNI/RUC (oculta el token)
├── realtime/         Gateway de Socket.IO (nueva_venta, categorias_updated, etc.)
└── database/         Seed de datos iniciales (usuarios, menú de demo, config)
```

## Endpoints principales

Todos bajo el prefijo `/api`. Requieren header `Authorization: Bearer <token>`
salvo `POST /auth/login`.

- `POST /auth/login` → `{ token, role, nombre, username }`
- `GET/POST/PUT/DELETE /usuarios` (solo admin)
- `GET /categorias`, `GET /productos` (cualquier rol) · `POST/PUT/DELETE` (solo admin)
- `GET/POST /ventas` (cualquier rol) · `DELETE /ventas/:id` (jefe/admin)
- `GET/POST/PUT/DELETE /gastos`
- `GET /carta` (pública, sin sesión: categorías y precios para la página web)
- `GET /jornadas` (historial) · `GET /jornadas/:fecha` (totales del día)
- `POST /jornadas/:fecha/cerrar` (cualquier rol) · `POST /jornadas/:fecha/reabrir` (jefe/admin)
- `GET/PUT /config/:tipo` (`boleta` | `factura` | `sistema`) y `GET/PUT /config/auth`
- `GET/PUT /tokens-api`
- `GET /proxy/dni/:numero`, `GET /proxy/ruc/:numero`

## Pendiente / fuera de alcance de esta primera versión
Estas funciones del sistema original son específicas de Windows/escritorio y no
aplican igual a un backend desplegable en la nube; quedan como siguiente paso:
- Selección de impresora y carpeta vía diálogos nativos de Windows
- Emisión electrónica SUNAT
