import { WebSocketServer, type WebSocket } from 'ws';
import type { Server } from 'http';

type Client = { 
  send: (data: string) => void;
  userId?: number;
};

export class WsHub {
  private wss?: WebSocketServer;
  private clients: Set<Client> = new Set();

  attach(server: Server) {
    this.wss = new WebSocketServer({ server });
    this.wss.on('connection', (socket: WebSocket, request) => {
      const client: Client = socket as any;
      
      // Extract user ID from query parameters
      const url = new URL(request.url || '', `http://${request.headers.host}`);
      const userId = url.searchParams.get('userId');
      if (userId) {
        client.userId = parseInt(userId, 10);
        console.log(`WebSocket client connected with userId: ${userId}`);
      } else {
        console.log('WebSocket client connected without userId');
      }
      
      this.clients.add(client);
      console.log(`Total WebSocket clients: ${this.clients.size}`);
      
      socket.on('close', () => {
        this.clients.delete(client);
        console.log(`WebSocket client disconnected. Total clients: ${this.clients.size}`);
      });
    });
  }

  broadcast(event: any) {
    const payload = JSON.stringify(event);
    console.log(`Broadcasting to ${this.clients.size} clients:`, event);
    let sent = 0;
    for (const c of this.clients) {
      try { 
        c.send(payload); 
        sent++;
      } catch (error) {
        console.error('Failed to send message to client:', error);
      }
    }
    console.log(`Messages sent: ${sent}/${this.clients.size}`);
  }

  broadcastToUser(userId: number, event: any) {
    const payload = JSON.stringify(event);
    console.log(`Broadcasting to user ${userId}:`, event);
    console.log(`Total clients connected: ${this.clients.size}`);
    
    let sent = 0;
    for (const c of this.clients) {
      console.log(`Client userId: ${c.userId}, target: ${userId}, match: ${c.userId === userId}`);
      if (c.userId === userId) {
        try { 
          c.send(payload); 
          sent++;
          console.log(`Message sent to user ${userId}`);
        } catch (error) {
          console.error(`Failed to send to user ${userId}:`, error);
        }
      }
    }
    console.log(`Messages sent to user ${userId}: ${sent}`);
    
    // If no messages were sent, try broadcasting to all clients as fallback
    if (sent === 0) {
      console.log(`No client found for user ${userId}, broadcasting to all clients as fallback`);
      this.broadcast(event);
    }
  }
}

export const wsHub = new WsHub();

