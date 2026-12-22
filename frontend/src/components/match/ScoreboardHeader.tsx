import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertTriangle, Bell, Flame, RefreshCw, Sparkles, Users, Wifi, WifiOff,
} from 'lucide-react';
import { Badge } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/Button';
import { cn, formatTimeShort, getBallBadgeMeta, getTeamAccent } from '@/lib/utils';
import type { Ball, MatchDetail, WsStatus } from '@/types';

interface Props {
  detail: MatchDetail;
  wsStatus: WsStatus;
  onlineFans: number;
  lastLatencyMs: number | null;
  lastSyncedAt: string | null;
  isOfflineCached: boolean;
  recentBalls: Ball[];
  onReconnect: () => void;
  onEnableAlerts?: () => void;
  alertsEnabled?: boolean;
}

export function ScoreboardHeader({
  detail,
  wsStatus,
  onlineFans,
  lastLatencyMs,
  lastSyncedAt,
  isOfflineCached,
  recentBalls,
  onReconnect,
  onEnableAlerts,
  alertsEnabled,
}: Props) {
  const { match, winProbability, striker, nonStriker, currentBowler, partnership, lastOver } = detail;
  const isLive = match.status === 'LIVE';
  const latestBall = recentBalls[recentBalls.length - 1];
  const progressPct = Math.min(100, Math.round((match.legalBalls / Math.max(1, match.oversLimit * 6)) * 100));

  // Transient broadcast banner for WICKET / SIX / FOUR
  const [flashEvent, setFlashEvent] = useState<{ seq: number; label: string; sub: string; tone: string } | null>(null);
  useEffect(() => {
    if (!latestBall) return;
    if (latestBall.isWicket) {
      setFlashEvent({
        seq: latestBall.seq,
        label: 'WICKET!',
        sub: `${latestBall.dismissedBatter || latestBall.batter} (${latestBall.wicketType || 'OUT'})`,
        tone: 'bg-[#FF5268] text-white border-[#FF5268]',
      });
    } else if (latestBall.runsOffBat === 6) {
      setFlashEvent({
        seq: latestBall.seq,
        label: 'SIX!',
        sub: `${latestBall.batter} clears the ropes`,
        tone: 'bg-[#A78BFA] text-[#080D18] border-[#A78BFA]',
      });
    } else if (latestBall.runsOffBat === 4) {
      setFlashEvent({
        seq: latestBall.seq,
        label: 'FOUR!',
        sub: `${latestBall.batter} finds the boundary`,
        tone: 'bg-[#16D9A0] text-[#080D18] border-[#16D9A0]',
      });
    } else {
      return;
    }
    const timer = window.setTimeout(() => setFlashEvent(null), 3000);
    return () => window.clearTimeout(timer);
  }, [latestBall?.seq]);

  return (
    <div className="space-y-3">
      {/* Offline stale cache warning — NEVER pretend cached data is live */}
      {isOfflineCached && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5B942]/40 bg-[#F5B942]/10 px-4 py-2.5 text-xs text-[#F5B942]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>Offline cached scorecard</strong> — showing last synced score from{' '}
              {lastSyncedAt ? formatTimeShort(lastSyncedAt) : 'cache'}. Will sync automatically when reconnected.
            </span>
          </div>
          <Button variant="outline" size="sm" onClick={onReconnect} className="border-[#F5B942]/40 text-[#F5B942]">
            Retry
          </Button>
        </div>
      )}

      {/* Main Broadcast Scoreboard */}
      <section
        aria-label="Live match scoreboard"
        className="glass-panel pitch-watermark rounded-3xl p-4 sm:p-6 relative overflow-hidden"
      >
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#16D9A0]/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[#00B8FF]/10 blur-3xl" />

        {/* Meta Top Bar */}
        <div className="relative flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#9CAFC3]/12">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            {isLive && !isOfflineCached ? (
              <Badge variant="live">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5268] animate-live-dot" />
                LIVE
              </Badge>
            ) : (
              <Badge variant={match.status === 'COMPLETED' ? 'green' : 'blue'}>
                {isOfflineCached ? 'CACHED' : match.status}
              </Badge>
            )}
            <span className="text-xs font-semibold text-[#F8FAFC] truncate">{match.tournament}</span>
            {match.matchNumber && <span className="hidden xs:inline text-xs text-[#9CAFC3]">• {match.matchNumber}</span>}
            <span className="hidden md:inline text-xs text-[#9CAFC3]">• {match.venue}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge variant="default" className="font-mono-num" aria-label={`${onlineFans} fans watching live`}>
              <Users className="h-3 w-3 text-[#00B8FF]" />
              {onlineFans} live
            </Badge>
            <button
              type="button"
              onClick={onReconnect}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors',
                wsStatus === 'connected'
                  ? 'bg-[#16D9A0]/12 border-[#16D9A0]/35 text-[#16D9A0] hover:bg-[#16D9A0]/20'
                  : wsStatus === 'reconnecting' || wsStatus === 'connecting'
                  ? 'bg-[#F5B942]/12 border-[#F5B942]/35 text-[#F5B942]'
                  : 'bg-[#FF5268]/12 border-[#FF5268]/35 text-[#FF5268]'
              )}
              title="Click to force WebSocket reconnect from last processed sequence"
              aria-label={`Realtime connection ${wsStatus}. Click to reconnect.`}
            >
              {wsStatus === 'connected' ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              <span className="capitalize">{wsStatus}</span>
              {wsStatus === 'connected' && lastLatencyMs !== null && (
                <span className="hidden sm:inline opacity-85 font-mono-num">• {lastLatencyMs}ms</span>
              )}
              {wsStatus !== 'connected' && <RefreshCw className="h-3 w-3 animate-spin" />}
            </button>
            {onEnableAlerts && (
              <button
                type="button"
                onClick={onEnableAlerts}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors',
                  alertsEnabled
                    ? 'bg-[#A78BFA]/15 border-[#A78BFA]/40 text-[#A78BFA]'
                    : 'bg-[#1B2940] border-[#9CAFC3]/20 text-[#9CAFC3] hover:text-white'
                )}
                aria-label={alertsEnabled ? 'Wicket alerts enabled' : 'Enable wicket alerts'}
              >
                <Bell className="h-3 w-3" />
                <span className="hidden sm:inline">{alertsEnabled ? 'Alerts On' : 'Alerts'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Transient Broadcast Event Flash */}
        <AnimatePresence>
          {flashEvent && (
            <motion.div
              key={flashEvent.seq}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className={cn(
                'relative mt-3 rounded-xl px-4 py-2 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold shadow-lg border',
                flashEvent.tone
              )}
              role="status"
              aria-live="assertive"
            >
              <span className="flex items-center gap-2 tracking-wide">
                <Flame className="h-4 w-4 shrink-0" />
                {flashEvent.label}
              </span>
              <span className="font-semibold opacity-95 truncate">{flashEvent.sub}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Score Row */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-center py-5">
          {/* Teams & Big Score */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <div
                className={cn(
                  'h-11 w-11 rounded-2xl border bg-gradient-to-br flex items-center justify-center font-display font-bold text-sm shrink-0',
                  getTeamAccent(match.battingTeam === match.teamA ? match.teamACode : match.teamBCode)
                )}
              >
                {match.battingTeam === match.teamA ? match.teamACode : match.teamBCode}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] truncate">
                    {match.battingTeam}
                  </h1>
                  <Badge variant="green">Batting • Inn {match.currentInnings}</Badge>
                </div>
                <p className="text-xs text-[#9CAFC3]">
                  vs {match.bowlingTeam} • {match.oversLimit}-over match
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-x-5 gap-y-3" aria-live="polite">
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={`${match.totalRuns}-${match.wickets}`}
                  initial={{ y: -8, opacity: 0.6 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.22 }}
                  className="font-mono-num text-5xl sm:text-6xl font-bold tracking-tight text-[#F8FAFC] leading-none"
                >
                  {match.totalRuns}
                  <span className="text-[#9CAFC3]/50">/</span>
                  <span className="text-[#16D9A0]">{match.wickets}</span>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center gap-4 text-sm pb-1">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#9CAFC3]">Overs</span>
                  <span className="font-mono-num text-lg font-bold text-[#F8FAFC]">{match.overs}</span>
                  <span className="text-xs text-[#9CAFC3]">/{match.oversLimit}</span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#9CAFC3]">CRR</span>
                  <span className="font-mono-num text-lg font-bold text-[#00B8FF]">{match.runRate.toFixed(2)}</span>
                </div>
                {match.target !== null && (
                  <>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#9CAFC3]">Target</span>
                      <span className="font-mono-num text-lg font-bold text-[#F5B942]">{match.target}</span>
                    </div>
                    {match.requiredRunRate !== null && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#9CAFC3]">RRR</span>
                        <span className="font-mono-num text-lg font-bold text-[#FF5268]">
                          {match.requiredRunRate.toFixed(2)}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Innings Progress Bar */}
            <div className="max-w-md space-y-1">
              <div className="flex justify-between text-[10px] text-[#9CAFC3] font-mono-num">
                <span>Innings Progress</span>
                <span>{progressPct}% ({match.legalBalls}/{match.oversLimit * 6} balls)</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#1B2940] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#16D9A0] to-[#00B8FF] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {match.target !== null && match.runsNeeded !== null && match.ballsRemaining !== null && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#00B8FF]/10 border border-[#00B8FF]/30 px-3 py-1.5 text-xs font-medium text-[#00B8FF]">
                {match.battingTeam} need <strong className="font-mono-num">{match.runsNeeded}</strong> runs from{' '}
                <strong className="font-mono-num">{match.ballsRemaining}</strong> balls
              </div>
            )}

            {match.resultSummary && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#16D9A0]/12 border border-[#16D9A0]/35 px-3 py-1.5 text-xs font-semibold text-[#16D9A0]">
                {match.resultSummary}
              </div>
            )}
          </div>

          {/* Right Panel: Latest Event + Win Probability */}
          <div className="lg:col-span-5 space-y-3.5">
            {latestBall && (
              <motion.div
                key={latestBall.seq}
                initial={{ scale: 0.97, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22 }}
                className="rounded-2xl bg-[#0D1524]/92 border border-[#9CAFC3]/18 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-[#9CAFC3]">
                    Latest • Over {latestBall.overLabel} • Seq #{latestBall.seq}
                  </span>
                  <span
                    className={cn(
                      'inline-flex h-6 min-w-7 items-center justify-center rounded-lg border px-1.5 text-xs font-bold font-mono-num',
                      getBallBadgeMeta(latestBall).className
                    )}
                  >
                    {getBallBadgeMeta(latestBall).label}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-[#F8FAFC]">
                  {latestBall.bowler} <span className="text-[#9CAFC3]">to</span> {latestBall.batter} —{' '}
                  <span className={latestBall.isWicket ? 'text-[#FF5268] font-bold' : 'text-[#16D9A0] font-semibold'}>
                    {latestBall.isWicket
                      ? `WICKET (${latestBall.wicketType || 'OUT'})`
                      : `${latestBall.totalRuns} run${latestBall.totalRuns !== 1 ? 's' : ''}${
                          latestBall.extraType ? ` (${latestBall.extraType.replace('_', ' ')})` : ''
                        }`}
                  </span>
                </p>
              </motion.div>
            )}

            {/* Win Probability Estimate */}
            <div className="rounded-2xl bg-[#0D1524]/92 border border-[#A78BFA]/22 p-3.5">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#A78BFA]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Win Probability
                </span>
                <Badge variant="ai" className="py-0 px-2 text-[9px]">Model Estimate</Badge>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5 font-mono-num">
                <span className="text-[#16D9A0]">
                  {winProbability.battingTeam} {winProbability.battingWinPercent.toFixed(1)}%
                </span>
                <span className="text-[#00B8FF]">
                  {winProbability.bowlingWinPercent.toFixed(1)}% {winProbability.bowlingTeam}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#1B2940] overflow-hidden flex">
                <div
                  className="h-full bg-gradient-to-r from-[#16D9A0] to-[#12b886] transition-all duration-500"
                  style={{ width: `${winProbability.battingWinPercent}%` }}
                />
                <div
                  className="h-full bg-gradient-to-r from-[#0094d4] to-[#00B8FF] transition-all duration-500"
                  style={{ width: `${winProbability.bowlingWinPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Crease & Bowler Strip */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-[#9CAFC3]/12">
          <div className="rounded-xl bg-[#0D1524]/75 border border-[#9CAFC3]/12 px-3.5 py-2.5 space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#9CAFC3] font-semibold">At the Crease</div>
            {[striker, nonStriker].filter(Boolean).map((bat, idx) => (
              <div key={bat!.name} className="flex items-center justify-between text-xs gap-2">
                <span className={cn('truncate font-medium', idx === 0 ? 'text-[#F8FAFC]' : 'text-[#9CAFC3]')}>
                  {bat!.name}
                  {idx === 0 ? <span className="text-[#16D9A0] ml-1 font-bold">*</span> : ''}
                </span>
                <span className="font-mono-num text-[#F8FAFC] shrink-0">
                  <strong>{bat!.runs}</strong> <span className="text-[#9CAFC3]">({bat!.balls})</span>
                </span>
              </div>
            ))}
            {!striker && !nonStriker && <p className="text-xs text-[#9CAFC3]">Waiting for first ball...</p>}
          </div>

          <div className="rounded-xl bg-[#0D1524]/75 border border-[#9CAFC3]/12 px-3.5 py-2.5 space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-[#9CAFC3] font-semibold">Current Bowler</div>
            {currentBowler ? (
              <>
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-[#F8FAFC] truncate">{currentBowler.name}</span>
                  <span className="font-mono-num text-[#00B8FF] font-bold shrink-0">
                    {currentBowler.wickets}/{currentBowler.runs}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#9CAFC3] font-mono-num">
                  <span>Overs: {currentBowler.overs}</span>
                  <span>Econ: {currentBowler.economy.toFixed(2)}</span>
                </div>
              </>
            ) : (
              <p className="text-xs text-[#9CAFC3]">Bowler taking mark...</p>
            )}
          </div>

          <div className="rounded-xl bg-[#0D1524]/75 border border-[#9CAFC3]/12 px-3.5 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-[#9CAFC3] font-semibold">
              <span>Partnership</span>
              {lastOver && <span className="font-mono-num">Ov {lastOver.overNumber}: {lastOver.runs}r</span>}
            </div>
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="font-mono-num text-[#16D9A0] font-bold shrink-0">
                {partnership.runs} <span className="text-[#9CAFC3] font-normal">({partnership.balls}b)</span>
              </span>
              {lastOver && (
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {lastOver.balls.slice(-6).map((tok, i) => (
                    <span
                      key={i}
                      className={cn(
                        'inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[10px] font-bold font-mono-num shrink-0',
                        tok === 'W'
                          ? 'bg-[#FF5268] text-white'
                          : tok === '6'
                          ? 'bg-[#A78BFA] text-[#080D18]'
                          : tok === '4'
                          ? 'bg-[#16D9A0] text-[#080D18]'
                          : 'bg-[#1B2940] text-[#9CAFC3]'
                      )}
                    >
                      {tok}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent Balls Strip */}
        <div className="relative flex items-center gap-2 pt-3 mt-3 border-t border-[#9CAFC3]/10 overflow-x-auto no-scrollbar">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#9CAFC3] shrink-0">
            Recent
          </span>
          <div className="flex items-center gap-1.5">
            {recentBalls.slice(-12).map((b, i, arr) => {
              const meta = getBallBadgeMeta(b);
              const isNewest = i === arr.length - 1;
              return (
                <motion.span
                  key={b.seq}
                  initial={isNewest ? { scale: 0.55, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  title={`Over ${b.overLabel}: ${b.bowler} to ${b.batter} — ${meta.title}`}
                  className={cn(
                    'inline-flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-xs font-bold font-mono-num shrink-0',
                    meta.className,
                    isNewest && 'ring-2 ring-[#F8FAFC]/70 ring-offset-1 ring-offset-[#080D18]'
                  )}
                >
                  {meta.label}
                </motion.span>
              );
            })}
            {recentBalls.length === 0 && (
              <span className="text-xs text-[#9CAFC3]">Deliveries will stream here in real time...</span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
