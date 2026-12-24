/**
 * Guarda una copia de la base de datos en backend/respaldos.
 * Uso: npm run respaldo   (lee los datos de conexión de .env.respaldo)
 * Necesita mysqldump, que viene con MySQL Server.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const CONSERVAR = 30;
const { RESPALDO_HOST: host, RESPALDO_PORT: port = '3306', RESPALDO_USER: user, RESPALDO_PASSWORD: password, RESPALDO_DATABASE: base } = process.env;
if (!host || !user || !password || !base) {
  console.error('Completa RESPALDO_HOST, RESPALDO_USER, RESPALDO_PASSWORD y RESPALDO_DATABASE en .env.respaldo');
  process.exit(1);
}

const carpeta = path.join(__dirname, '..', 'respaldos');
fs.mkdirSync(carpeta, { recursive: true });
const archivo = path.join(carpeta, `pizzeria-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.sql`);
const local = ['localhost', '127.0.0.1'].includes(host);

const r = spawnSync(
  process.env.MYSQLDUMP || 'mysqldump',
  [
    `--host=${host}`, `--port=${port}`, `--user=${user}`, '--protocol=TCP',
    ...(local ? [] : ['--ssl-mode=REQUIRED']),
    '--single-transaction', '--no-tablespaces', '--set-gtid-purged=OFF', '--default-character-set=utf8mb4',
    `--result-file=${archivo}`, base,
  ],
  // La clave va por variable de entorno para que no aparezca en la lista de procesos
  { env: { ...process.env, MYSQL_PWD: password }, stdio: ['ignore', 'inherit', 'inherit'] },
);

const completo = r.status === 0 && fs.readFileSync(archivo, 'utf8').trimEnd().split('\n').pop().startsWith('-- Dump completed');
if (!completo) {
  fs.rmSync(archivo, { force: true });
  console.error(r.error?.code === 'ENOENT' ? 'No se encontró mysqldump. Indica su ruta en MYSQLDUMP dentro de .env.respaldo' : 'El respaldo falló; no se guardó nada');
  process.exit(1);
}

const viejos = fs.readdirSync(carpeta).filter((f) => /^pizzeria-.*\.sql$/.test(f)).sort().slice(0, -CONSERVAR);
for (const f of viejos) fs.rmSync(path.join(carpeta, f));
console.log(`Respaldo guardado: ${archivo} (${Math.ceil(fs.statSync(archivo).size / 1024)} KB)`);
