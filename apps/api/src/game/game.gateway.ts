import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { GameService } from './game.service';
import { JoinGameDto, PlaceTowerDto, UpgradeTowerDto } from './dto';

/**
 * WebSocket Gateway for handling game events
 * Implements NestJS gateway lifecycle hooks
 */
@WebSocketGateway({ cors: { origin: '*' } })
export class GameGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GameGateway.name);
  private readonly sockets: Map<string, Socket> = new Map();

  constructor(private readonly gameService: GameService) {}

  /**
   * Called after the gateway is initialized
   * Sets up the broadcast callback for game state updates
   */
  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway initialized');
    
    // Register broadcast callback so each state snapshot is sent to all sockets
    this.gameService.onBroadcast((playerId, state) => {
      const target = this.sockets.get(playerId);
      if (target) {
        target.emit('gameState', state);
      }
    });
  }

  /**
   * Handle new client connections
   */
  handleConnection(socket: Socket) {
    this.sockets.set(socket.id, socket);
    this.logger.log(`Client connected: ${socket.id}`);
  }

  /**
   * Handle client disconnections
   * Removes the player from the game room
   */
  handleDisconnect(socket: Socket) {
    this.sockets.delete(socket.id);
    this.gameService.leave(socket.id);
    this.logger.log(`Client disconnected: ${socket.id}`);
  }

  /**
   * Handle player joining the game
   * Assigns the player to a room and waits for opponent
   */
  @SubscribeMessage('joinGame')
  handleJoin(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: JoinGameDto,
  ) {
    const nickname = data?.nickname?.slice(0, 16) || 'Guest';
    const { room, player } = this.gameService.joinGame(socket.id, nickname);
    
    socket.emit('matchReady', { roomId: room.id, player });
    this.logger.log(`Player ${nickname} joined game room ${room.id}`);
  }

  /**
   * Handle tower placement
   * Validates position and deducts gold if successful
   */
  @SubscribeMessage('placeTower')
  handlePlaceTower(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: PlaceTowerDto,
  ) {
    const success = this.gameService.placeTower(socket.id, data.x, data.y);
    socket.emit('actionResult', { action: 'placeTower', success });
  }

  /**
   * Handle tower upgrade
   * Increases tower stats if player has enough gold
   */
  @SubscribeMessage('upgradeTower')
  handleUpgradeTower(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: UpgradeTowerDto,
  ) {
    const success = this.gameService.upgradeTower(socket.id, data.towerId);
    socket.emit('actionResult', { action: 'upgradeTower', success });
  }

  /**
   * Handle unit purchase
   * Spawns a new unit if player has enough gold
   */
  @SubscribeMessage('buyUnit')
  handleBuyUnit(@ConnectedSocket() socket: Socket) {
    const success = this.gameService.buyUnit(socket.id);
    socket.emit('actionResult', { action: 'buyUnit', success });
  }
}
