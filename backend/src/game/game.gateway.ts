import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';

@WebSocketGateway({ cors: { origin: '*' } })
export class GameGateway {
  @WebSocketServer()
  server: Server;

  private sockets: Socket[] = [];

  constructor(private readonly gameService: GameService) {
    // Register broadcast callback so each state snapshot is sent to all sockets
    this.gameService.onBroadcast((playerId, state) => {
      const target = this.sockets.find((sock) => sock.id === playerId);
      if (target) {
        target.emit('gameState', state);
      }
    });
  }

  handleConnection(socket: Socket) {
    this.sockets.push(socket);
  }

  handleDisconnect(socket: Socket) {
    this.sockets = this.sockets.filter((s) => s.id !== socket.id);
    this.gameService.leave(socket.id);
  }

  @SubscribeMessage('joinGame')
  handleJoin(@ConnectedSocket() socket: Socket, @MessageBody() data: { nickname: string }) {
    const nickname = data?.nickname?.slice(0, 16) || 'Guest';
    const { room, player } = this.gameService.joinGame(socket.id, nickname);
    socket.emit('matchReady', { roomId: room.id, player });
  }

  @SubscribeMessage('placeTower')
  handlePlace(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { x: number; y: number },
  ) {
    const success = this.gameService.placeTower(socket.id, data.x, data.y);
    socket.emit('actionResult', { action: 'placeTower', success });
  }

  @SubscribeMessage('upgradeTower')
  handleUpgrade(@ConnectedSocket() socket: Socket, @MessageBody() data: { towerId: string }) {
    const success = this.gameService.upgradeTower(socket.id, data.towerId);
    socket.emit('actionResult', { action: 'upgradeTower', success });
  }

  @SubscribeMessage('buyUnit')
  handleBuyUnit(@ConnectedSocket() socket: Socket) {
    const success = this.gameService.buyUnit(socket.id);
    socket.emit('actionResult', { action: 'buyUnit', success });
  }
}
