import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, Lock, Target, Trophy } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuthStore } from '@/lib/authStore';
import { Button } from '@/components/ui/Button';
import { Badge, Card } from '@/components/ui/Primitives';
import { cn } from '@/lib/utils';
import type { MatchSummary, Prediction } from '@/types';

const BUCKETS: Array<{ value: '0-5' | '6-10' | '11+'; label: string; desc: string }> = [
  { value: '0-5', label: '0–5 runs', desc: 'Quiet / tight over' },
  { value: '6-10', label: '6–10 runs', desc: 'Balanced T20 over' },
  { value: '11+', label: '11+ runs', desc: 'Big attacking over' },
];

export function NextOverPredictor({ match, onPredicted }: { match: MatchSummary; onPredicted?: () => void }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated());
  const currentInnings = match.currentInnings;
  const currentOverInProgress = Math.floor(match.legalBalls / 6) + 1;
  const nextOpenOver = Math.min(match.oversLimit, currentOverInProgress + 1);
  const ballsBowledInOver = match.legalBalls % 6;
  const ballsLeftInCurrentOver = 6 - ballsBowledInOver;
  const overProgressPct = Math.round((ballsBowledInOver / 6) * 100);

  const [selectedOver, setSelectedOver] = useState(nextOpenOver);
  const [selectedBucket, setSelectedBucket] = useState<'0-5' | '6-10' | '11+'>('6-10');
  const [history, setHistory] = useState<Prediction[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  useEffect(() => {
    setSelectedOver((prev) => (prev < nextOpenOver ? nextOpenOver : prev));
  }, [nextOpenOver]);

  const loadMyPredictions = () => {
    if (!isAuthenticated) return;
    api.myPredictions(match.id).then(setHistory).catch(() => {});
  };

  useEffect(() => {
    loadMyPredictions();
  }, [match.id, isAuthenticated, match.overs]);

  const alreadyPredictedForSelected = history.find(
    (p) => p.innings === currentInnings && p.over === selectedOver
  );

  const totalPoints = history.reduce((acc, p) => acc + p.points, 0);
  const scoredList = history.filter((p) => p.status === 'SCORED');
  const exactCount = scoredList.filter((p) => p.points === 10).length;
  const accuracy = scoredList.length > 0 ? ((exactCount * 100) / scoredList.length).toFixed(0) : '0';

  const handleSubmit = async () => {
    setFeedback(null);
    setSubmitting(true);
    try {
      await api.submitPrediction(match.id, {
        innings: currentInnings,
        over: selectedOver,
        bucket: selectedBucket,
      });
      setFeedback({
        type: 'success',
        msg: `Locked in! Predicted ${selectedBucket} runs for Innings ${currentInnings}, Over ${selectedOver}.`,
      });
      loadMyPredictions();
      onPredicted?.();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to submit prediction.';
      setFeedback({ type: 'error', msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
              <Target className="h-5 w-5 text-[#16D9A0]" />
              Predict the Next Over
            </h2>
            <p className="text-xs text-[#9CAFC3] mt-0.5">
              Server locks each over the moment its first ball is bowled. Extras count toward over total.
            </p>
          </div>
          <Badge variant="warning" className="font-mono-num">
            <Clock className="h-3 w-3" />
            {ballsLeftInCurrentOver} ball{ballsLeftInCurrentOver !== 1 ? 's' : ''} left to lock
          </Badge>
        </div>

        {/* Real backend-derived lock progress bar + scoring pills */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-[11px] text-[#9CAFC3]">
            <span>Current Over ({currentOverInProgress}) progress</span>
            <span className="font-mono-num">{ballsBowledInOver}/6 legal balls</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#1B2940] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#16D9A0] to-[#F5B942] transition-all duration-300"
              style={{ width: `${overProgressPct}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <Badge variant="green">Exact: +10 pts</Badge>
            <Badge variant="warning">Adjacent: +3 pts</Badge>
            <Badge variant="default">Miss: 0 pts</Badge>
          </div>
        </div>

        {/* Select upcoming over */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#9CAFC3] mr-1">Innings {currentInnings} • Over:</span>
          {[nextOpenOver, nextOpenOver + 1, nextOpenOver + 2]
            .filter((ov) => ov <= match.oversLimit)
            .map((ov) => {
              const hasPred = history.some((p) => p.innings === currentInnings && p.over === ov);
              return (
                <button
                  key={ov}
                  type="button"
                  onClick={() => setSelectedOver(ov)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-semibold font-mono-num border cursor-pointer transition-all flex items-center gap-1.5',
                    selectedOver === ov
                      ? 'bg-[#00B8FF]/20 border-[#00B8FF] text-[#00B8FF]'
                      : 'bg-[#0F1726] border-[#9CAFC3]/20 text-[#9CAFC3] hover:text-white'
                  )}
                >
                  Over {ov}
                  {hasPred && <CheckCircle2 className="h-3 w-3 text-[#16D9A0]" />}
                </button>
              );
            })}
        </div>

        {/* Accessible Bucket Radio Group */}
        <div
          role="radiogroup"
          aria-label="Predicted runs bucket"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {BUCKETS.map((b) => {
            const active = selectedBucket === b.value;
            return (
              <button
                key={b.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelectedBucket(b.value)}
                disabled={Boolean(alreadyPredictedForSelected)}
                className={cn(
                  'rounded-2xl border p-4 text-left transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed',
                  active
                    ? 'bg-[#16D9A0]/14 border-[#16D9A0] shadow-sm shadow-[#16D9A0]/15'
                    : 'bg-[#0F1726] border-[#9CAFC3]/18 hover:border-[#9CAFC3]/40'
                )}
              >
                <div className={cn('font-display text-lg font-bold', active ? 'text-[#16D9A0]' : 'text-[#F8FAFC]')}>
                  {b.label}
                </div>
                <div className="text-xs text-[#9CAFC3] mt-0.5">{b.desc}</div>
              </button>
            );
          })}
        </div>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={cn(
              'flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
              feedback.type === 'success'
                ? 'bg-[#16D9A0]/12 border-[#16D9A0]/35 text-[#16D9A0]'
                : 'bg-[#FF5268]/12 border-[#FF5268]/35 text-[#FF5268]'
            )}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {feedback.msg}
          </div>
        )}

        {!isAuthenticated ? (
          <div className="rounded-xl bg-[#0F1726] border border-[#9CAFC3]/20 p-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#9CAFC3]">
              Sign in to lock predictions and climb the live fan leaderboard.
            </span>
            <Link to="/login"><Button size="sm">Login to Predict</Button></Link>
          </div>
        ) : alreadyPredictedForSelected ? (
          <div className="rounded-xl bg-[#16D9A0]/10 border border-[#16D9A0]/30 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#F8FAFC] flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#16D9A0]" />
              Prediction submitted for Over {selectedOver}:{' '}
              <strong className="text-[#16D9A0]">{alreadyPredictedForSelected.bucket} runs</strong>
            </span>
            <Badge variant={alreadyPredictedForSelected.status === 'SCORED' ? 'green' : 'warning'}>
              {alreadyPredictedForSelected.status}
            </Badge>
          </div>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={submitting || match.status === 'COMPLETED'}
            className="w-full sm:w-auto"
          >
            {submitting ? 'Submitting...' : `Lock Prediction: ${selectedBucket} (Over ${selectedOver})`}
          </Button>
        )}

        {isAuthenticated && (
          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#9CAFC3]/12">
            <div className="rounded-xl bg-[#0F1726] p-3 text-center">
              <div className="font-mono-num text-xl font-bold text-[#16D9A0]">{totalPoints}</div>
              <div className="text-[10px] uppercase tracking-wider text-[#9CAFC3]">Points</div>
            </div>
            <div className="rounded-xl bg-[#0F1726] p-3 text-center">
              <div className="font-mono-num text-xl font-bold text-[#00B8FF]">{exactCount}/{scoredList.length}</div>
              <div className="text-[10px] uppercase tracking-wider text-[#9CAFC3]">Exact Hits</div>
            </div>
            <div className="rounded-xl bg-[#0F1726] p-3 text-center">
              <div className="font-mono-num text-xl font-bold text-[#A78BFA]">{accuracy}%</div>
              <div className="text-[10px] uppercase tracking-wider text-[#9CAFC3]">Accuracy</div>
            </div>
          </div>
        )}
      </Card>

      {isAuthenticated && history.length > 0 && (
        <Card className="p-4 sm:p-5">
          <h3 className="font-display text-sm font-bold text-[#F8FAFC] flex items-center gap-2 mb-3">
            <Trophy className="h-4 w-4 text-[#F5B942]" />
            Your Prediction History
          </h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {history.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0F1726] border border-[#9CAFC3]/12 px-3.5 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-num font-bold text-[#F8FAFC]">Inn {p.innings} • Ov {p.over}</span>
                  <Badge variant="blue">{p.bucket}</Badge>
                  {p.actualRuns !== null && (
                    <span className="text-[#9CAFC3]">
                      Actual: <strong className="text-[#F8FAFC]">{p.actualRuns}</strong> ({p.actualBucket})
                    </span>
                  )}
                </div>
                {p.status === 'SCORED' ? (
                  <Badge variant={p.points === 10 ? 'green' : p.points === 3 ? 'warning' : 'danger'}>
                    {p.points === 10 ? 'Exact +10' : p.points === 3 ? 'Adjacent +3' : 'Miss 0'}
                  </Badge>
                ) : (
                  <Badge variant="default">{p.status}</Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
