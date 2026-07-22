import { Client, IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

type MessageHandler = (message: unknown) => void;

class WebSocketService {
  private client: Client | null = null;
  private subscriptions: Map<string, MessageHandler[]> = new Map();
  private connected = false;

  connect(onConnect?: () => void): void {
    if (this.client?.active) return;

    this.client = new Client({
      webSocketFactory: () => new SockJS('/ws'),
      reconnectDelay: 5000,
      onConnect: () => {
        this.connected = true;
        console.log('[WS] Connected');
        onConnect?.();
      },
      onDisconnect: () => {
        this.connected = false;
        console.log('[WS] Disconnected');
      },
      onStompError: (frame) => {
        console.error('[WS] STOMP error', frame);
      },
    });

    this.client.activate();
  }

  disconnect(): void {
    this.client?.deactivate();
    this.subscriptions.clear();
    this.connected = false;
  }

  subscribe(destination: string, handler: MessageHandler): () => void {
    if (!this.subscriptions.has(destination)) {
      this.subscriptions.set(destination, []);
    }
    this.subscriptions.get(destination)!.push(handler);

    if (this.connected && this.client) {
      const sub = this.client.subscribe(destination, (msg: IMessage) => {
        try {
          const parsed = JSON.parse(msg.body);
          handler(parsed);
        } catch {
          handler(msg.body);
        }
      });
      return () => sub.unsubscribe();
    }

    // Queue subscription for when connected
    const unsubscribe = this.onConnected(() => {
      const sub = this.client!.subscribe(destination, (msg: IMessage) => {
        try {
          const parsed = JSON.parse(msg.body);
          handler(parsed);
        } catch {
          handler(msg.body);
        }
      });
      return () => sub.unsubscribe();
    });

    return unsubscribe;
  }

  private connectedCallbacks: (() => void)[] = [];

  private onConnected(callback: () => void): () => void {
    this.connectedCallbacks.push(callback);
    return () => {
      this.connectedCallbacks = this.connectedCallbacks.filter((cb) => cb !== callback);
    };
  }

  isConnected(): boolean {
    return this.connected;
  }
}

export const websocketService = new WebSocketService();
