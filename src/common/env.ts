import { Logger } from '@nestjs/common';

/** Valores que aparecieron en el código o en la documentación: cualquiera los conoce. */
const SECRETOS_CONOCIDOS = ['dev-secret', 'pizzeria-gabriel-super-secreto-cambiar-en-produccion'];

/** Se ejecuta al arrancar. Si falta algo que dejaría el sistema abierto, el backend no inicia. */
export function validarEnv(env: Record<string, any>) {
  const secreto = String(env.JWT_SECRET || '');
  if (secreto.length < 32 || SECRETOS_CONOCIDOS.includes(secreto)) {
    throw new Error(
      'JWT_SECRET falta, es muy corto o es un valor de ejemplo. Genera uno con: ' +
        `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`,
    );
  }
  return env;
}

/** Direcciones web autorizadas a usar la API (CORS_ORIGIN, separadas por comas). */
export function origenesPermitidos(): string[] {
  return (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

/**
 * Cómo se protege la conexión con MySQL. En la misma máquina o en la red privada de Railway
 * no hace falta TLS; por cualquier otra ruta (TCP Proxy público) la conexión va cifrada.
 */
export function seguridadMysql(host: string) {
  if (/^(localhost|127\.0\.0\.1|::1|.+\.railway\.internal)$/i.test(host)) return { extra: { allowPublicKeyRetrieval: true } };
  new Logger('MySQL').warn('⚠️ La base se usa por una dirección pública. Cambia DB_HOST a la red privada (*.railway.internal)');
  return { ssl: { rejectUnauthorized: false } }; // el certificado de MySQL en Railway es autofirmado
}
