import { create } from 'zustand';
import type { Ball, ChatMessage, MatchDetail, WsStatus } from '@/types';

interface MatchState {
  matchId: string | null;
  detail: MatchDetail | null;
  balls: Ball[];
  lastSeq: number;
  latestBallId: string | null;
  chatMessages: ChatMessage[];
  onlineFans: number;
  wsStatus: WsStatus;
  lastLatencyMs: number | null;
  lastSyncedAt: string | null;
  isOfflineCached: boolean;
  leaderboardVersion: number;

  setMatchId: (matchId: string) => void;
  setDetail: (detail: MatchDetail, offlineCached?: boolean) => void;
  ingestBall: (ball: Ball) => void;
  ingestBallsBatch: (balls: Ball[]) => void;
  applyCommentary: (ballId: string, seq: number, text: string, status: string) => void;
  setChatHistory: (msgs: ChatMessage[]) => void;
  addChatMessage: (msg: ChatMessage) => void;
  replaceOptimisticChat: (tempId: string, real: ChatMessage) => void;
  removeChatMessage: (id: string) => void;
  setOnlineFans: (count: number) => void;
  setWsStatus: (status: WsStatus) => void;
  bumpLeaderboardVersion: () => void;
  reset: () => void;
}

const OFFLINE_CACHE_PREFIX = 'krikbuzz-offline-score:';

export function saveOfflineScorecard(matchId: string, detail: MatchDetail) {
  try {
    localStorage.setItem(
      OFFLINE_CACHE_PREFIX + matchId,
      JSON.stringify({ detail, savedAt: new Date().toISOString() })
    );
  } catch {
    // ignore storage quota
  }
}

export function loadOfflineScorecard(matchId: string): { detail: MatchDetail; savedAt: string } | null {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_PREFIX + matchId);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const useMatchStore = create<MatchState>((set, get) => ({
  matchId: null,
  detail: null,
  balls: [],
  lastSeq: 0,
  latestBallId: null,
  chatMessages: [],
  onlineFans: 0,
  wsStatus: 'connecting',
  lastLatencyMs: null,
  lastSyncedAt: null,
  isOfflineCached: false,
  leaderboardVersion: 0,

  setMatchId: (matchId) => {
    if (get().matchId !== matchId) {
      set({
        matchId,
        detail: null,
        balls: [],
        lastSeq: 0,
        latestBallId: null,
        chatMessages: [],
        onlineFans: 0,
        lastLatencyMs: null,
        isOfflineCached: false,
      });
    }
  },

  setDetail: (detail, offlineCached = false) => {
    const now = new Date().toISOString();
    if (!offlineCached) {
      saveOfflineScorecard(detail.match.id, detail);
    }
    set((state) => ({
      detail,
      onlineFans: state.onlineFans || detail.onlineFans || 0,
      lastSyncedAt: now,
      isOfflineCached: offlineCached,
    }));
  },

  ingestBall: (ball) => {
    const state = get();
    // Deduplicate strictly by seq
    if (state.balls.some((b) => b.seq === ball.seq)) {
      return;
    }
    const nextBalls = [...state.balls, ball].sort((a, b) => a.seq - b.seq);
    const nextSeq = Math.max(state.lastSeq, ball.seq);
    let latency: number | null = state.lastLatencyMs;
    if (ball.publishedAt) {
      const diff = Date.now() - Date.parse(ball.publishedAt);
      if (Number.isFinite(diff) && diff >= 0 && diff < 30000) {
        latency = Math.round(diff);
      }
    }

    // Immediately update scoreboard header snapshot from the live ball packet
    const updatedDetail = state.detail
      ? {
          ...state.detail,
          match: {
            ...state.detail.match,
            latestSeq: nextSeq,
            totalRuns: ball.scoreRuns,
            wickets: ball.scoreWickets,
            legalBalls: ball.scoreLegalBalls,
            overs: ball.scoreOvers,
            runRate: ball.runRate,
            requiredRunRate: ball.requiredRunRate ?? state.detail.match.requiredRunRate,
            target: ball.target ?? state.detail.match.target,
            runsNeeded: ball.runsNeeded ?? state.detail.match.runsNeeded,
            ballsRemaining: ball.ballsRemaining ?? state.detail.match.ballsRemaining,
            currentInnings: ball.innings,
          },
          recentBalls: nextBalls.slice(-12),
        }
      : state.detail;

    try {
      localStorage.setItem(`krikbuzz-seq:${ball.matchId}`, String(nextSeq));
    } catch {
      // ignore
    }

    set({
      balls: nextBalls,
      lastSeq: nextSeq,
      latestBallId: ball.id,
      detail: updatedDetail,
      lastLatencyMs: latency,
      lastSyncedAt: new Date().toISOString(),
      isOfflineCached: false,
    });
  },

  ingestBallsBatch: (incoming) => {
    if (!incoming.length) return;
    const state = get();
    const map = new Map<number, Ball>();
    for (const b of state.balls) map.set(b.seq, b);
    for (const b of incoming) {
      if (!map.has(b.seq)) map.set(b.seq, b);
    }
    const sorted = Array.from(map.values()).sort((a, b) => a.seq - b.seq);
    const maxSeq = sorted.length ? sorted[sorted.length - 1].seq : state.lastSeq;
    const last = sorted[sorted.length - 1];
    set({
      balls: sorted,
      lastSeq: maxSeq,
      latestBallId: last?.id || state.latestBallId,
      lastSyncedAt: new Date().toISOString(),
    });
  },

  applyCommentary: (ballId, seq, text, status) => {
    set((state) => ({
      balls: state.balls.map((b) =>
        b.id === ballId || b.seq === seq ? { ...b, commentaryText: text, commentaryStatus: status } : b
      ),
    }));
  },

  setChatHistory: (msgs) => set({ chatMessages: msgs }),

  addChatMessage: (msg) =>
    set((state) => {
      if (state.chatMessages.some((m) => m.id === msg.id)) return state;
      return { chatMessages: [...state.chatMessages, msg].slice(-120) };
    }),

  replaceOptimisticChat: (tempId, real) =>
    set((state) => ({
      chatMessages: state.chatMessages
        .filter((m) => m.id !== tempId && m.id !== real.id)
        .concat(real),
    })),

  removeChatMessage: (id) =>
    set((state) => ({ chatMessages: state.chatMessages.filter((m) => m.id !== id) })),

  setOnlineFans: (count) => set({ onlineFans: count }),
  setWsStatus: (status) => set({ wsStatus: status }),
  bumpLeaderboardVersion: () => set((s) => ({ leaderboardVersion: s.leaderboardVersion + 1 })),
  reset: () =>
    set({
      matchId: null,
      detail: null,
      balls: [],
      lastSeq: 0,
      latestBallId: null,
      chatMessages: [],
      onlineFans: 0,
      wsStatus: 'offline',
      lastLatencyMs: null,
    }),
}));
