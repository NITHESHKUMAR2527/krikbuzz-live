import { useAuthStore } from '@/lib/authStore';
import type {
  AskResponse,
  AuthResponse,
  Ball,
  ChatMessage,
  InsightsData,
  LeaderboardResponse,
  MatchDetail,
  MatchSummary,
  NotificationItem,
  Prediction,
  UserProfile,
} from '@/types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && token && !path.includes('/auth/login')) {
    useAuthStore.getState().logout();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.error || data?.message || `Request failed (${res.status})`,
      data?.code
    );
  }
  return data as T;
}

export function getWsBaseUrl(): string {
  const configured = import.meta.env.VITE_WS_BASE_URL;
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  if (API_BASE) {
    return API_BASE.replace(/^http/i, 'ws');
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}`;
}

export const api = {
  health: () => request<{ status: string }>('/api/health'),

  // Auth
  signup: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request<UserProfile>('/api/auth/me'),

  // Matches
  listMatches: () => request<MatchSummary[]>('/api/matches'),
  getMatch: (id: string) => request<MatchDetail>(`/api/matches/${encodeURIComponent(id)}`),
  getBallsSince: (id: string, since = 0) =>
    request<{ balls: Ball[] }>(`/api/matches/${encodeURIComponent(id)}/balls?since=${since}`),
  getInsights: (id: string) =>
    request<InsightsData>(`/api/matches/${encodeURIComponent(id)}/insights`),
  simulate: (id: string, payload: { action?: string; count?: number }) =>
    request<{ matchId: string; simulatedCount: number; latestSeq: number; balls: Ball[] }>(
      `/api/matches/${encodeURIComponent(id)}/simulate`,
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  // Predictions & Leaderboard
  submitPrediction: (matchId: string, payload: { innings: number; over: number; bucket: '0-5' | '6-10' | '11+' }) =>
    request<Prediction>(`/api/matches/${encodeURIComponent(matchId)}/predictions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  myPredictions: (matchId: string) =>
    request<Prediction[]>(`/api/matches/${encodeURIComponent(matchId)}/predictions/me`),
  matchLeaderboard: (matchId: string) =>
    request<LeaderboardResponse>(`/api/matches/${encodeURIComponent(matchId)}/leaderboard`),
  globalLeaderboard: (scope: 'overall' | 'today' | 'match', matchId?: string) =>
    request<LeaderboardResponse>(
      `/api/leaderboard?scope=${scope}${matchId ? `&matchId=${encodeURIComponent(matchId)}` : ''}`
    ),

  // Chat
  getChatHistory: (matchId: string, limit = 50) =>
    request<ChatMessage[]>(`/api/matches/${encodeURIComponent(matchId)}/chat?limit=${limit}`),
  sendChat: (matchId: string, text: string) =>
    request<ChatMessage>(`/api/matches/${encodeURIComponent(matchId)}/chat`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  // Ask the Match
  askMatch: (matchId: string, question: string) =>
    request<AskResponse>(`/api/matches/${encodeURIComponent(matchId)}/ask`, {
      method: 'POST',
      body: JSON.stringify({ question }),
    }),

  // Notifications
  getNotifications: () => request<NotificationItem[]>('/api/notifications'),
  subscribePush: (payload: { matchId: string; endpoint?: string; p256dh?: string; auth?: string; wicketsEnabled: boolean }) =>
    request<{ status: string }>('/api/notifications/subscribe', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  markNotificationRead: (id: string) =>
    request<{ status: string }>(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' }),
};
