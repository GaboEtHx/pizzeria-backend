import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

/**
 * Gateway de tiempo real: equivalente al ConnectionManager de WebSockets del
 * api_server.py original. Cuando el cajero procesa una venta o se actualiza
 * el catálogo, se notifica a todos los clientes conectados (jefe/admin viendo
 * estadísticas en otro dispositivo).
 */
@WebSocketGateway({ cors: { origin: '*' } })
export class RealtimeGateway {
  @WebSocketServer()
  server: Server;

  broadcast(event: string, data: Record<string, any> = {}) {
    this.server?.emit(event, { event, data, ts: new Date().toISOString() });
  }
}
