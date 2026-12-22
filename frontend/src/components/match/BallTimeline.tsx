import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, Pause, Play, Radio, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/Button';
import { cn, getBallBadgeMeta } from '@/lib/utils';
import type { Ball, WsStatus } from '@/types';

type EventFilter = 'all' | 'boundaries' | 'wickets' | 'extras';

interface Props {
  balls: Ball[];
  wsStatus: WsStatus;
}

export function BallTimeline({ balls, wsStatus }: Props) {
  const [autoScroll, setAutoScroll] = useState(true);
  const [filter, setFilter] = useState<EventFilter>('all');
  const topRef = useRef<HTMLDivElement>(null);
  const prevLenRef = useRef(0);

  const filtered = useMemo(() => {
    const rev = [...balls].reverse();
    switch (filter) {
      case 'boundaries': return rev.filter((b) => b.runsOffBat === 4 || b.runsOffBat === 6);
      case 'wickets':    return rev.filter((b) => b.isWicket);
      case 'extras':     return rev.filter((b) => Boolean(b.extraType));
      default:           return rev;
    }
  }, [balls, filter]);

  useEffect(() => {
    if (autoScroll && filter === 'all' && balls.length > prevLenRef.current) {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    prevLenRef.current = balls.length;
  }, [balls.length, autoScroll, filter]);

  const counts = useMemo(() => ({
    all: balls.length,
    boundaries: balls.filter((b) => b.runsOffBat === 4 || b.runsOffBat === 6).length,
    wickets: balls.filter((b) => b.isWicket).length,
    extras: balls.filter((b) => Boolean(b.extraType)).length,
  }), [balls]);

  return (
    <Card className="p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#9CAFC3]/12">
        <div>
          <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
            <Radio className="h-4 w-4 text-[#16D9A0]" />
            Ball-by-Ball &amp; Live Commentary
          </h2>
          <p className="text-xs text-[#9CAFC3] mt-0.5">
            Verified ball facts stream immediately; AI commentary attaches asynchronously.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setAutoScroll((v) => !v)}
            aria-label={autoScroll ? 'Pause auto-scroll' : 'Resume auto-scroll'}
            aria-pressed={autoScroll}
          >
            {autoScroll ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden xs:inline">{autoScroll ? 'Auto-scroll' : 'Paused'}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })}
            aria-label="Scroll to latest delivery"
          >
            <ArrowUp className="h-3.5 w-3.5" /> Latest
          </Button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar" role="group" aria-label="Filter deliveries">
        {([
          { k: 'all', label: 'All' },
          { k: 'boundaries', label: '4s & 6s' },
          { k: 'wickets', label: 'Wickets' },
          { k: 'extras', label: 'Extras' },
        ] as const).map((item) => (
          <button
            key={item.k}
            type="button"
            onClick={() => setFilter(item.k)}
            aria-pressed={filter === item.k}
            className={cn(
              'shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold cursor-pointer transition-colors',
              filter === item.k
                ? 'bg-[#16D9A0]/16 border-[#16D9A0]/45 text-[#16D9A0]'
                : 'bg-[#0F1726] border-[#9CAFC3]/16 text-[#9CAFC3] hover:text-white'
            )}
          >
            <span>{item.label}</span>
            <span className="font-mono-num text-[10px] opacity-80">{counts[item.k]}</span>
          </button>
        ))}
      </div>

      {wsStatus !== 'connected' && (
        <div role="status" className="rounded-xl border border-[#F5B942]/30 bg-[#F5B942]/10 px-3 py-2 text-xs text-[#F5B942]">
          Stream {wsStatus}. Missed deliveries replay automatically in exact ascending order on reconnect.
        </div>
      )}

      <div ref={topRef} className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1" aria-live="polite">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#9CAFC3]/20 py-12 text-center space-y-2 px-4">
            <p className="text-sm font-semibold text-[#F8FAFC]">
              {filter === 'all' ? 'Waiting for deliveries' : `No ${filter} recorded yet`}
            </p>
            <p className="text-xs text-[#9CAFC3]">
              {filter === 'all'
                ? 'Connected to the live WebSocket feed. Deliveries will stream here automatically.'
                : 'Switch back to All to inspect the complete live timeline.'}
            </p>
          </div>
        ) : (
          filtered.map((ball, idx) => {
            const meta = getBallBadgeMeta(ball);
            const isNewest = filter === 'all' && idx === 0;
            const accentLeft = ball.isWicket
              ? 'border-l-[#FF5268]'
              : ball.runsOffBat === 6
              ? 'border-l-[#A78BFA]'
              : ball.runsOffBat === 4
              ? 'border-l-[#16D9A0]'
              : ball.extraType
              ? 'border-l-[#F5B942]'
              : 'border-l-transparent';

            return (
              <motion.article
                key={ball.seq}
                initial={isNewest ? { opacity: 0, y: -10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  'rounded-2xl border border-l-[3px] p-3.5 transition-colors',
                  accentLeft,
                  isNewest
                    ? 'bg-[#18253A] border-[#16D9A0]/30 shadow-sm shadow-[#16D9A0]/10'
                    : 'bg-[#0F1726]/90 border-[#9CAFC3]/12 hover:border-[#9CAFC3]/25'
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center gap-1 shrink-0 w-12">
                    <span
                      className={cn(
                        'inline-flex h-8 min-w-8 items-center justify-center rounded-xl border px-1.5 text-xs font-extrabold font-mono-num',
                        meta.className
                      )}
                    >
                      {meta.label}
                    </span>
                    <span className="font-mono-num text-[11px] font-semibold text-[#9CAFC3]">{ball.overLabel}</span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#F8FAFC]">
                        {ball.bowler} <span className="font-normal text-[#9CAFC3]">to</span> {ball.batter}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#9CAFC3]">
                        <span className="text-[#F8FAFC] font-semibold">{ball.scoreRuns}/{ball.scoreWickets}</span>
                        <span>•</span>
                        <span>#{ball.seq}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <Badge variant="default" className="py-0">
                        {ball.runsOffBat} bat{ball.extras > 0 ? ` + ${ball.extras} ext` : ''}
                      </Badge>
                      {ball.extraType && (
                        <Badge variant="warning" className="py-0">{ball.extraType.replace('_', ' ')}</Badge>
                      )}
                      {ball.isWicket && (
                        <Badge variant="danger" className="py-0">
                          WICKET: {ball.dismissedBatter || ball.batter} ({ball.wicketType || 'OUT'})
                        </Badge>
                      )}
                      {!ball.isLegal && <Badge variant="blue" className="py-0">Re-bowled</Badge>}
                    </div>

                    {/* Distinct AI Commentary Layer */}
                    <div className="rounded-xl bg-[#A78BFA]/8 border border-[#A78BFA]/20 px-3 py-2 flex items-start gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-[#A78BFA] shrink-0 mt-0.5" />
                      {ball.commentaryText ? (
                        <p className="text-xs leading-relaxed text-[#E2E8F0]">
                          <span className="text-[#A78BFA] font-semibold mr-1.5">AI Commentary:</span>
                          {ball.commentaryText}
                        </p>
                      ) : (
                        <p className="text-xs italic text-[#9CAFC3]">
                          Generating AI commentary from verified ball data...
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })
        )}
      </div>
    </Card>
  );
}
