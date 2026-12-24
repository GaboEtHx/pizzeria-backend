import { OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { origenesPermitidos } from '../common/env';

/**
 * Tiempo real: avisa a las pantallas conectadas cuando hay una venta o cambia la carta.
 * Solo se conecta quien tiene sesión: io(URL, { auth: { token } }).
 */
@WebSocketGateway({ cors: { origin: (_o: string, cb: (e: Error | null, ok?: any) => void) => cb(null, origenesPermitidos()) } })
export class RealtimeGateway implements OnGatewayInit {
  @WebSocketServer()
  server: Server;

  constructor(private auth: AuthService) {}

  afterInit(server: Server) {
    server.use((socket, next) => {
      this.auth.usuarioDeToken(socket.handshake.auth?.token).then(
        () => next(),
        () => next(new Error('No autorizado')),
      );
    });
  }

  broadcast(event: string, data: Record<string, any> = {}) {
    this.server?.emit(event, { event, data, ts: new Date().toISOString() });
  }
}
