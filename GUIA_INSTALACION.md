# 📘 Guía de instalación y ejecución — Sistema Pizzería Gabriel

Esta guía te lleva de cero a tener el sistema completo (backend + frontend)
corriendo en tu computadora con Windows, usando **MySQL** como base de datos.

No necesitas saber nada técnico de más: sigue los pasos en orden.

---

## 0. Qué vas a instalar

| Programa | Para qué sirve | Ya lo tienes? |
|---|---|---|
| **Node.js** (v20.19 o superior) | Correr el backend y el frontend | Revisa con `node -v` en una terminal |
| **MySQL** (Server 8.0) | La base de datos | ❌ Pendiente (lo instalamos abajo) |
| **MySQL Workbench** (opcional) | Ver tus tablas con una interfaz gráfica | Opcional, viene con el instalador |

---

## 1. Instalar MySQL en Windows

1. Entra a **https://dev.mysql.com/downloads/installer/** y descarga el
   **MySQL Installer for Windows** (el archivo `.msi`, versión "web" o "full",
   cualquiera de las dos sirve).
2. Ábrelo y elige el tipo de instalación **"Developer Default"** (instala el
   servidor + Workbench + shell, todo junto).
3. Avanza con los botones **Next / Execute** hasta la pantalla **"Accounts and
   Roles"**. Ahí te pedirá una contraseña para el usuario `root`:
   - Escribe una contraseña y **apúntala en un lugar seguro**, la vas a
     necesitar en el paso 2.
4. Deja el resto de opciones por defecto y termina la instalación
   (**Execute** → **Finish**).
5. Al terminar, MySQL queda corriendo como un **servicio de Windows**, así que
   se inicia solo cada vez que prendes la PC (no tienes que "abrir" MySQL
   manualmente).

### Verificar que quedó instalado

Abre una terminal (`cmd` o PowerShell) y escribe:

```powershell
mysql -u root -p
```

Te pedirá la contraseña que pusiste en el paso 3. Si entras y ves algo como
`mysql>`, quedó instalado correctamente. Escribe `exit` para salir.

> 💡 Si `mysql` no se reconoce como comando, añade la carpeta
> `C:\Program Files\MySQL\MySQL Server 8.0\bin` a la variable de entorno
> `PATH` de Windows, o usa directamente **MySQL Workbench** para los pasos
> siguientes (abre una "Query Tab" contra tu conexión local).

---

## 2. Crear la base de datos y el usuario del sistema

Con MySQL instalado, entra de nuevo:

```powershell
mysql -u root -p
```

Y pega este bloque completo (crea la base de datos y un usuario dedicado
para la pizzería, en vez de usar `root` directamente — más seguro):

```sql
CREATE DATABASE pizzeria_gabriel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'pizzeria'@'localhost' IDENTIFIED BY 'ESCRIBE_AQUI_TU_CLAVE';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON pizzeria_gabriel.* TO 'pizzeria'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

> 🔑 Cambia `ESCRIBE_AQUI_TU_CLAVE` por una contraseña larga y propia, y
> recuerda ponerla igual en el archivo `.env` del paso 4.

Con esto la base de datos queda **vacía pero creada**. Las tablas las crea
automáticamente el backend la primera vez que arranca (no hace falta crear
tablas a mano).

---

## 3. Instalar las dependencias del backend y del frontend

Abre una terminal **dentro de la carpeta del proyecto** (la del Escritorio,
`Sistema_Pizzeria_v2`) y corre:

```powershell
cd backend
npm install
cd ../frontend
npm install
```

Esto descarga todas las librerías necesarias (puede tardar 1-3 minutos la
primera vez).

---

## 4. Configurar la conexión a MySQL (backend)

Dentro de la carpeta `backend`, copia el archivo de ejemplo:

```powershell
cd backend
copy .env.example .env
```

Abre el nuevo archivo `.env` con el Bloc de notas y completa lo que está vacío.
La contraseña de MySQL es la que creaste en el paso 2:

```ini
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=pizzeria
DB_PASSWORD=la-clave-del-paso-2
DB_DATABASE=pizzeria_gabriel

JWT_SECRET=pega-aqui-el-secreto-generado
ADMIN_PASSWORD_INICIAL=una-clave-de-10-o-mas-caracteres
```

Para generar `JWT_SECRET`, corre esto y pega el resultado:

```powershell
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Si usaste otro usuario/contraseña en el paso 2, cámbialos aquí para que
coincidan exactamente.

---

## 5. Arrancar el backend

Desde la carpeta `backend`:

```powershell
npm run start:dev
```

La primera vez que arranca vas a ver en la consola líneas como:

```
[SeedService] 👤 Usuario "admin" creado. Ya puedes borrar ADMIN_PASSWORD_INICIAL
[SeedService] 🍕 Carta oficial de Pizzería Gabriel sembrada (5 categorías, 114 productos)
[SeedService] ✅ Base de datos lista (seed verificado)
🌐 Escuchando en  → http://localhost:3000/api
```

Esto significa que:
- Se conectó a MySQL correctamente.
- Creó automáticamente todas las tablas necesarias.
- Sembró los **datos semilla**: el administrador, la carta oficial y la configuración por defecto de boleta/factura/sistema.

> ⚠️ Esta siembra automática **solo ocurre una vez** (si las tablas ya tienen
> datos, no vuelve a insertar nada). Si alguna vez quieres "resetear todo",
> ve a la sección **Reiniciar los datos desde cero** más abajo.

### Usuarios con los que puedes entrar

| Rol | Usuario | Contraseña |
|---|---|---|
| 👑 Administrador | `admin` | La que pusiste en `ADMIN_PASSWORD_INICIAL` |

Los demás usuarios (jefe, cajeros) créalos tú en el panel **Usuarios**.

Déjalo corriendo esta ventana de terminal — el backend debe quedar abierto
mientras usas el sistema.

---

## 6. Arrancar el frontend

Abre **otra** terminal nueva (deja la del backend corriendo), y ve a la
carpeta `frontend`:

```powershell
cd frontend
copy .env.example .env
```

Abre `frontend/.env` y asegúrate de que diga:

```ini
VITE_USE_MOCKS=false
```

(con `false` el frontend habla con tu backend real en MySQL; con `true`
usaría datos de mentira guardados en el navegador, útil solo si alguna vez
quieres probar el diseño sin tener el backend prendido).

Luego arranca:

```powershell
npm run dev
```

Vas a ver algo como:

```
VITE ready
➜  Local:   http://localhost:5173/
```

Abre esa dirección en tu navegador (**http://localhost:5173**) e inicia
sesión con `admin` y la clave que elegiste.

---

## 7. Verificar que todo quedó conectado

1. Entra con `admin` y tu clave, y crea un usuario cajero.
2. Ve a **Categorías y Productos**: deberías ver la carta oficial.
3. Haz una venta de prueba desde el panel de **Cajero**.
4. Entra a MySQL Workbench (o `mysql -u pizzeria -p pizzeria_gabriel`) y
   corre `SELECT * FROM ventas;` — debería aparecer la venta que acabas de
   registrar. Si aparece, **todo el circuito backend ↔ MySQL ↔ frontend
   está funcionando correctamente**.

---

## Reiniciar los datos desde cero (opcional)

Si en algún momento quieres borrar todo y volver a empezar con los datos
semilla originales:

```sql
-- En mysql -u root -p
DROP DATABASE pizzeria_gabriel;
CREATE DATABASE pizzeria_gabriel CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Y vuelve a arrancar el backend (`npm run start:dev`): va a recrear las
tablas y sembrar los datos automáticamente, igual que la primera vez.

Si en cambio solo quieres reinsertar los datos semilla **sin perder la
estructura de tablas** (por ejemplo, borraste productos sin querer), usa el archivo `backend/seed.sql` incluido:

```powershell
mysql -u root -p pizzeria_gabriel < seed.sql
```

> Este archivo es un plan B manual — en el 99% de los casos no lo vas a
> necesitar, porque el backend ya siembra automáticamente.

---

## Solución de problemas comunes

**"JWT_SECRET falta, es muy corto o es un valor de ejemplo"**
→ Completa `JWT_SECRET` en `backend/.env` (paso 4).

**"Base de datos nueva: define ADMIN_PASSWORD_INICIAL"**
→ Completa `ADMIN_PASSWORD_INICIAL` en `backend/.env` (paso 4).

**"Error: connect ECONNREFUSED 127.0.0.1:3306"**
→ MySQL no está corriendo. En Windows, abre "Servicios" (busca `services.msc`
en el menú Inicio), busca **MySQL80** y dale clic derecho → **Iniciar**.

**"Access denied for user 'pizzeria'@'localhost'"**
→ El usuario o la contraseña en `backend/.env` no coinciden con los que
creaste en MySQL. Revisa el paso 2 y 4, o vuelve a crear el usuario.

**"Unknown database 'pizzeria_gabriel'"**
→ Te faltó el paso 2 (crear la base de datos). Entra a `mysql -u root -p` y
corre el `CREATE DATABASE` de ese paso.

**El frontend carga pero no aparece ningún producto / dice "Error de red"**
→ Revisa que el backend esté corriendo (ventana de terminal del paso 5) y que
`frontend/.env` tenga `VITE_USE_MOCKS=false`.

**Quiero cambiar el puerto 3000 o 5173**
→ Backend: cambia `PORT=3000` en `backend/.env`. Frontend: cambia el script
`dev` en `frontend/package.json` (`vite --port 5174`) o usa `npm run dev --
--port 5174`. Si cambias el puerto del backend, actualiza también
`CORS_ORIGIN` en `backend/.env` y el proxy de `frontend/vite.config.ts`.

---

## Resumen rápido (una vez que ya instalaste todo una vez)

Cada vez que quieras trabajar en el sistema, solo necesitas:

```powershell
# Terminal 1
cd backend
npm run start:dev

# Terminal 2
cd frontend
npm run dev
```

MySQL ya queda corriendo solo como servicio de Windows, no hace falta
arrancarlo a mano.
