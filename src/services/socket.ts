import { WsMessage, RoomState } from '../types';
import { soundEngine, playVirtualHostAnnouncement } from '../utils/audio';

type StateListener = (state: RoomState) => void;
type ReactionListener = (emoji: string, sender: string) => void;
type SoundListener = (sound: string) => void;
type VirtualHostListener = (payload: { text: string; audioUrl?: string; cueType?: string }) => void;

class SocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private stateListeners: Set<StateListener> = new Set();
  private reactionListeners: Set<ReactionListener> = new Set();
  private soundListeners: Set<SoundListener> = new Set();
  private virtualHostListeners: Set<VirtualHostListener> = new Set();
  private messageQueue: WsMessage[] = [];
  public isConnected: boolean = false;
  private currentRoomCode: string = 'PULSE';

  public connect(roomCode: string = 'PULSE') {
    this.currentRoomCode = roomCode;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        this.isConnected = true;
        // Flush queued messages
        while (this.messageQueue.length > 0) {
          const msg = this.messageQueue.shift();
          if (msg) this.send(msg);
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const msg: WsMessage = JSON.parse(event.data);
          this.handleIncoming(msg);
        } catch (e) {
          console.warn('Failed to parse incoming WS packet', e);
        }
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.ws = null;
        this.scheduleReconnect();
      };

      this.ws.onerror = (err) => {
        console.warn('WebSocket connection status:', err);
        if (this.ws) this.ws.close();
      };
    } catch (e) {
      console.warn('WebSocket init exception:', e);
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    this.reconnectTimeout = setTimeout(() => {
      this.connect(this.currentRoomCode);
    }, 2000);
  }

  private handleIncoming(msg: WsMessage) {
    switch (msg.type) {
      case 'ROOM_STATE':
        this.stateListeners.forEach((fn) => fn(msg.payload));
        break;
      case 'TRIGGER_SOUND':
        soundEngine.play(msg.payload.sound);
        this.soundListeners.forEach((fn) => fn(msg.payload.sound));
        break;
      case 'TRIGGER_SOUND_PAD':
        if (msg.payload.audioUrl) {
          soundEngine.playCustomAudio(msg.payload.audioUrl);
        } else if (msg.payload.synthSoundId) {
          soundEngine.play(msg.payload.synthSoundId);
        } else if (msg.payload.sound) {
          soundEngine.play(msg.payload.sound);
        }
        break;
      case 'VIRTUAL_HOST_SPEAK':
        this.virtualHostListeners.forEach((fn) => fn(msg.payload));
        playVirtualHostAnnouncement(msg.payload.text, msg.payload.audioUrl);
        break;
      case 'SEND_REACTION':
        this.reactionListeners.forEach((fn) => fn(msg.payload.emoji, msg.payload.sender));
        break;
    }
  }

  private safeStringify(obj: any): string {
    const seen = new WeakSet();
    return JSON.stringify(obj, (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (
          (typeof window !== 'undefined' && value instanceof Node) ||
          'nativeEvent' in value ||
          ('target' in value && 'currentTarget' in value) ||
          key.startsWith('__reactFiber') ||
          key.startsWith('__reactProps')
        ) {
          return undefined;
        }
        if (seen.has(value)) {
          return undefined;
        }
        seen.add(value);
      }
      return value;
    });
  }

  public send(msg: WsMessage) {
    try {
      const jsonStr = this.safeStringify(msg);
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(jsonStr);
      } else {
        this.messageQueue.push(JSON.parse(jsonStr));
      }
    } catch (err) {
      console.warn('Failed to stringify websocket message:', err);
    }
  }

  public onState(listener: StateListener) {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  public onReaction(listener: ReactionListener) {
    this.reactionListeners.add(listener);
    return () => this.reactionListeners.delete(listener);
  }

  public onSound(listener: SoundListener) {
    this.soundListeners.add(listener);
    return () => this.soundListeners.delete(listener);
  }

  public onVirtualHostSpeak(listener: VirtualHostListener) {
    this.virtualHostListeners.add(listener);
    return () => this.virtualHostListeners.delete(listener);
  }

  public disconnect() {
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export const socketClient = new SocketClient();
