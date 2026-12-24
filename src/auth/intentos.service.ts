import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const VENTANA_MS = 15 * 60 * 1000;
const MAX_POR_USUARIO = 5;
/** Más alto porque todas las cajas del local salen a internet con la misma IP. */
const MAX_POR_IP = 50;

/**
 * Frena a quien prueba claves. Cuenta por IP + usuario (así nadie bloquea desde fuera
 * a un cajero) y por IP. Vive en memoria: sirve mientras haya una sola instancia.
 */
@Injectable()
export class IntentosService {
  private intentos = new Map<string, { n: number; hasta: number }>();

  /** Llamar ANTES de revisar la clave, para que varios intentos simultáneos también cuenten. */
  registrar(ip: string, username: string) {
    const ahora = Date.now();
    if (this.intentos.size > 5000) {
      for (const [k, v] of this.intentos) if (v.hasta <= ahora) this.intentos.delete(k);
    }
    const claves: Array<[string, number]> = [[`${ip}|${username}`, MAX_POR_USUARIO], [ip, MAX_POR_IP]];
    for (const [clave, max] of claves) {
      const r = this.intentos.get(clave);
      if (r && r.hasta > ahora && r.n >= max) {
        const min = Math.ceil((r.hasta - ahora) / 60000);
        throw new HttpException(`Demasiados intentos. Vuelve a probar en ${min} min`, HttpStatus.TOO_MANY_REQUESTS);
      }
    }
    for (const [clave] of claves) {
      const r = this.intentos.get(clave);
      if (r && r.hasta > ahora) r.n++;
      else this.intentos.set(clave, { n: 1, hasta: ahora + VENTANA_MS });
    }
  }

  /** La clave era correcta: ese intento no cuenta. */
  acierto(ip: string, username: string) {
    this.intentos.delete(`${ip}|${username}`);
    const r = this.intentos.get(ip);
    if (r) r.n = Math.max(0, r.n - 1);
  }
}
