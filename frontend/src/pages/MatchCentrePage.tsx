import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  ClipboardList, MessageSquare, Radio, Shield, Sparkles, Target, Zap,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { loadOfflineScorecard, useMatchStore } from '@/lib/matchStore';
import { useAuthStore } from '@/lib/authStore';
import { MatchWebSocketClient } from '@/lib/ws';
import { requestWicketNotificationPermission, showLocalWicketNotification } from '@/lib/pwa';
import { ScoreboardHeader } from '@/components/match/ScoreboardHeader';
import { BallTimeline } from '@/components/match/BallTimeline';
import { ScorecardTable } from '@/components/match/ScorecardTable';
import { NextOverPredictor } from '@/components/prediction/NextOverPredictor';
import { FanChatPanel } from '@/components/chat/FanChatPanel';
import { AskMatchPanel } from '@/components/ai/AskMatchPanel';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Skeleton } from '@/components/ui/Primitives';
import { cn } from '@/lib/utils';

type Tab = 'live' | 'scorecard' | 'predict' | 'chat' | 'ask';

const TABS: Array<{ key: Tab; label: string; icon: any }> = [
  { key: 'live', label: 'Ball-by-Ball', icon: Radio },
  { key: 'scorecard', label: 'Scorecard', icon: ClipboardList },
  { key: 'predict', label: 'Predict Over', icon: Target },
  { key: 'chat', label: 'Fan Chat', icon: MessageSquare },
  { key: 'ask', label: 'Ask the Match', icon: Sparkles },
];

export function MatchCentrePage() {
  const { id = 'demo' } = useParams();
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());

  const {
    detail, balls, wsStatus, onlineFans, lastLatencyMs, lastSyncedAt, isOfflineCached,
    setMatchId, setDetail, ingestBallsBatch, setChatHistory,
  } = useMatchStore();

  const [tab, setTab] = useState<Tab>('live');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [simBusy, setSimBusy] = useState(false);
  const [simMsg, setSimMsg] = useState<string | null>(null);
  const wsClientRef = useRef<MatchWebSocketClient | null>(null);
  const alertsRef = useRef(false);
  alertsRef.current = alertsEnabled;

  const refreshDetail = useCallback(async () => {
    try {
      const fresh = await api.getMatch(id);
      setDetail(fresh, false);
      setError(null);
    } catch (err) {
      const cached = loadOfflineScorecard(id);
      if (cached) {
        setDetail(cached.detail, true);
      } else {
        setError(err instanceof ApiError ? err.message : 'Unable to load match data.');
      }
    }
  }, [id, setDetail]);

  useEffect(() => {
    setMatchId(id);
    setLoading(true);
    setError(null);

    let active = true;
    (async () => {
      try {
        const [matchDetail, ballsRes, chatRes] = await Promise.all([
          api.getMatch(id),
          api.getBallsSince(id, 0),
          api.getChatHistory(id, 50),
        ]);
        if (!active) return;
        setDetail(matchDetail, false);
        ingestBallsBatch(ballsRes.balls);
        setChatHistory(chatRes);
      } catch (err) {
        if (!active) return;
        const cached = loadOfflineScorecard(id);
        if (cached) {
          setDetail(cached.detail, true);
        } else {
          setError(err instanceof ApiError ? err.message : 'Failed to connect to match server.');
        }
      } finally {
        if (active) setLoading(false);
      }

      const client = new MatchWebSocketClient(id, {
        onBall: (ball) => {
          if (ball.isWicket || ball.ballNumber === 6 || ball.seq % 3 === 0) {
            api.getMatch(id).then((d) => setDetail(d, false)).catch(() => {});
          }
        },
        onWicket: (ball) => {
          if (alertsRef.current) {
            showLocalWicketNotification(
              'WICKET! KRIKBUZZ LIVE',
              `${ball.dismissedBatter || ball.batter} out (${ball.wicketType || 'OUT'}) — ${ball.scoreRuns}/${ball.scoreWickets}`
            );
          }
        },
        onInningsEnded: () => {
          api.getMatch(id).then((d) => setDetail(d, false)).catch(() => {});
        },
      });
      wsClientRef.current = client;
      client.connect();
    })();

    const onOnline = () => {
      refreshDetail();
      wsClientRef.current?.forceReconnect();
    };
    window.addEventListener('online', onOnline);

    return () => {
      active = false;
      window.removeEventListener('online', onOnline);
      wsClientRef.current?.disconnect();
    };
  }, [id]);

  const handleEnableAlerts = async () => {
    const perm = await requestWicketNotificationPermission();
    if (perm === 'granted') {
      setAlertsEnabled(true);
      if (isAuthenticated) {
        api.subscribePush({ matchId: id, wicketsEnabled: true }).catch(() => {});
      }
    }
  };

  const handleSimulate = async (action: string) => {
    setSimBusy(true);
    setSimMsg(null);
    try {
      const res = await api.simulate(id, { action, count: 1 });
      setSimMsg(`Simulated ${action} (seq #${res.latestSeq})`);
      await refreshDetail();
    } catch (err) {
      setSimMsg(err instanceof ApiError ? err.message : 'Simulation failed');
    } finally {
      setSimBusy(false);
    }
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setTab(TABS[(idx + 1) % TABS.length].key);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setTab(TABS[(idx - 1 + TABS.length) % TABS.length].key);
    }
  };

  if (loading && !detail) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-5" aria-busy="true" aria-label="Loading match centre">
        <Skeleton className="h-72 rounded-3xl" />
        <div className="flex gap-2 overflow-hidden">
          {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-10 w-32 shrink-0 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Skeleton className="lg:col-span-8 h-[520px] rounded-2xl" />
          <Skeleton className="hidden lg:block lg:col-span-4 h-[520px] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Card className="p-8 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#F8FAFC]">Unable to load match</h2>
          <p className="text-sm text-[#9CAFC3]">{error || 'Match not found.'}</p>
          <Button onClick={refreshDetail}>Retry Connection</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-5 sm:py-6 space-y-5">
      <ScoreboardHeader
        detail={detail}
        wsStatus={wsStatus}
        onlineFans={onlineFans}
        lastLatencyMs={lastLatencyMs}
        lastSyncedAt={lastSyncedAt}
        isOfflineCached={isOfflineCached}
        recentBalls={balls.length > 0 ? balls : detail.recentBalls}
        onReconnect={() => {
          refreshDetail();
          wsClientRef.current?.forceReconnect();
        }}
        onEnableAlerts={handleEnableAlerts}
        alertsEnabled={alertsEnabled}
      />

      {/* Admin-only simulation controls (never visible to regular fans) */}
      {isAdmin && (
        <Card className="p-3.5 border-[#A78BFA]/35 bg-[#A78BFA]/6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            <Shield className="h-4 w-4 text-[#A78BFA]" />
            <span className="font-semibold text-[#F8FAFC]">Admin Simulator</span>
            {simMsg && <Badge variant="ai">{simMsg}</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {['AUTO', 'FOUR', 'SIX', 'WICKET', 'WIDE', 'NO_BALL'].map((act) => (
              <Button
                key={act}
                size="sm"
                variant={act === 'WICKET' ? 'danger' : 'secondary'}
                disabled={simBusy}
                onClick={() => handleSimulate(act)}
              >
                <Zap className="h-3 w-3" /> {act}
              </Button>
            ))}
          </div>
        </Card>
      )}

      {/* Accessible Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Match centre views"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
      >
        {TABS.map((t, idx) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            id={`tab-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`panel-${t.key}`}
            onClick={() => setTab(t.key)}
            onKeyDown={(e) => handleTabKeyDown(e, idx)}
            className={cn(
              'shrink-0 inline-flex items-center gap-2 rounded-xl px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-semibold border transition-all cursor-pointer',
              tab === t.key
                ? 'bg-[#16D9A0]/15 border-[#16D9A0]/45 text-[#16D9A0] shadow-sm shadow-[#16D9A0]/10'
                : 'bg-[#141F30] border-[#9CAFC3]/14 text-[#9CAFC3] hover:text-white hover:bg-[#1B2940]'
            )}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Responsive Layout: single focused panel on mobile/tablet; 2-column broadcast layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className="lg:col-span-8 space-y-5"
        >
          {tab === 'live' && <BallTimeline balls={balls} wsStatus={wsStatus} />}
          {tab === 'scorecard' && <ScorecardTable inningsList={detail.innings} />}
          {tab === 'predict' && <NextOverPredictor match={detail.match} onPredicted={refreshDetail} />}
          {tab === 'chat' && <FanChatPanel matchId={id} />}
          {tab === 'ask' && <AskMatchPanel matchId={id} />}
        </div>

        {/* Desktop-only sticky companion rail (prevents duplicate panels on mobile!) */}
        <aside className="hidden lg:block lg:col-span-4 space-y-5 lg:sticky lg:top-20" aria-label="Match companion panels">
          {tab !== 'ask' && <AskMatchPanel matchId={id} />}
          {tab !== 'chat' && <FanChatPanel matchId={id} />}
        </aside>
      </div>
    </div>
  );
}
