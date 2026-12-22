import { getWsBaseUrl } from '@/lib/api';
import { useMatchStore } from '@/lib/matchStore';
import type { Ball, ChatMessage } from '@/types';

export interface MatchWsCallbacks {
  onBall?: (ball: Ball) => void;
  onWicket?: (ball: Ball) => void;
  onLeaderboardUpdated?: () => void;
  onInningsEnded?: () => void;
}

export class MatchWebSocketClient {
  private matchId: string;
  private ws: WebSocket | null = null;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private attempts = 0;
  private closedManually = false;
  private callbacks: MatchWsCallbacks;

  constructor(matchId: string, callbacks: MatchWsCallbacks = {}) {
    this.matchId = matchId;
    this.callbacks = callbacks;
  }

  public connect() {
    this.closedManually = false;
    this.openSocket();
  }

  public forceReconnect() {
    this.attempts = 0;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.cleanupSocket();
    this.openSocket();
  }

  public disconnect() {
    this.closedManually = true;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.cleanupSocket();
    useMatchStore.getState().setWsStatus('offline');
  }

  private openSocket() {
    if (this.closedManually) return;
    const store = useMatchStore.getState();
    const since = store.lastSeq || 0;
    store.setWsStatus(this.attempts === 0 ? 'connecting' : 'reconnecting');

    const url = `${getWsBaseUrl()}/ws?matchId=${encodeURIComponent(this.matchId)}&since=${since}`;
    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        this.attempts = 0;
        useMatchStore.getState().setWsStatus('connected');
        this.startHeartbeat();
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          this.handleMessage(msg);
        } catch {
          // ignore malformed frames
        }
      };

      ws.onclose = () => {
        this.stopHeartbeat();
        if (!this.closedManually) {
          this.scheduleReconnect();
        }
      };

      ws.onerror = () => {
        this.stopHeartbeat();
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private handleMessage(msg: any) {
    const store = useMatchStore.getState();
    switch (msg?.type) {
      case 'connected':
      case 'presence':
        if (typeof msg.onlineCount === 'number') {
          store.setOnlineFans(msg.onlineCount);
        }
        break;
      case 'ball': {
        const ball = msg as Ball;
        const alreadyHave = store.balls.some((b) => b.seq === ball.seq);
        store.ingestBall(ball);
        if (!alreadyHave) {
          this.callbacks.onBall?.(ball);
          if (ball.isWicket) {
            this.callbacks.onWicket?.(ball);
          }
        }
        break;
      }
      case 'commentary':
        store.applyCommentary(msg.ballId, msg.seq, msg.text, msg.status);
        break;
      case 'chat':
        store.addChatMessage(msg as ChatMessage);
        break;
      case 'leaderboard_updated':
        store.bumpLeaderboardVersion();
        this.callbacks.onLeaderboardUpdated?.();
        break;
      case 'innings_ended':
        this.callbacks.onInningsEnded?.();
        break;
      case 'pong':
        break;
      default:
        break;
    }
  }

  private startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 20000);
  }

  private stopHeartbeat() {
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect() {
    if (this.closedManually) return;
    useMatchStore.getState().setWsStatus('reconnecting');
    const delay = Math.min(1000 * Math.pow(1.6, this.attempts), 10000);
    this.attempts++;
    this.reconnectTimer = window.setTimeout(() => this.openSocket(), delay);
  }

  private cleanupSocket() {
    if (this.ws) {
      try {
        this.ws.onopen = null;
        this.ws.onmessage = null;
        this.ws.onclose = null;
        this.ws.onerror = null;
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
