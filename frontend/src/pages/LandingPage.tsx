import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Activity, ArrowRight, Brain, CheckCircle2, Crown, Layers, MessageSquare,
  Radio, ShieldCheck, Sparkles, Target, Trophy, Zap,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Badge, Card, Skeleton } from '@/components/ui/Primitives';
import { cn, getInitials, getTeamAccent } from '@/lib/utils';

export function LandingPage() {
  const { data: matches, isLoading } = useQuery({
    queryKey: ['matches'],
    queryFn: api.listMatches,
    refetchInterval: 8000,
  });

  const { data: leaders } = useQuery({
    queryKey: ['leaderboard-preview'],
    queryFn: () => api.globalLeaderboard('overall'),
    refetchInterval: 15000,
  });

  const featured = matches?.find((m) => m.id === 'demo') || matches?.[0];
  const upcoming = matches?.filter((m) => m.status === 'UPCOMING') || [];
  const completed = matches?.filter((m) => m.status === 'COMPLETED') || [];
  const topThree = leaders?.entries?.slice(0, 3) || [];

  const featuredProgress = featured
    ? Math.min(100, Math.round((featured.legalBalls / Math.max(1, featured.oversLimit * 6)) * 100))
    : 0;

  return (
    <div className="broadcast-grid-bg">
      {/* Hero Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
              <Badge variant="live" className="py-1 px-3 mb-4">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF5268] animate-live-dot" />
                India AI Open • Real-Time Cricket Intelligence
              </Badge>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#F8FAFC] leading-[1.05]">
                CRICKET NEVER STOPS.{' '}
                <span className="bg-gradient-to-r from-[#16D9A0] via-[#00B8FF] to-[#A78BFA] bg-clip-text text-transparent">
                  NEITHER DO WE.
                </span>
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#9CAFC3] max-w-2xl leading-relaxed">
                Experience every delivery in real time. Predict the next over. Challenge fellow fans.
                Discover the verified intelligence behind every match.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.08 }}
              className="flex flex-wrap items-center gap-3"
            >
              <Link to="/match/demo">
                <Button size="lg" variant="primary">
                  <Activity className="h-5 w-5" />
                  Watch Live Match
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/ai-lab">
                <Button size="lg" variant="outline">
                  <Sparkles className="h-5 w-5 text-[#A78BFA]" />
                  Explore AI Insights
                </Button>
              </Link>
            </motion.div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[#9CAFC3]">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#16D9A0]" /> Zero-loss WebSocket reconnect</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#A78BFA]" /> Grounded Ask-the-Match AI</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-[#00B8FF]" /> Redis Pub/Sub ready</span>
            </div>
          </div>

          {/* Live Match Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.12 }}
            className="lg:col-span-5"
          >
            <div className="glass-panel pitch-watermark rounded-3xl p-5 sm:p-6 relative overflow-hidden">
              <div className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-[#16D9A0]/15 blur-3xl" />
              <div className="flex items-center justify-between mb-4">
                <Badge variant="live">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FF5268] animate-live-dot" />
                  {featured?.status || 'LIVE NOW'}
                </Badge>
                <span className="text-[11px] font-mono-num text-[#9CAFC3]">
                  {featured?.matchNumber || 'Match 1'} • {featured?.oversLimit || 20} ov
                </span>
              </div>

              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-7 w-3/4" />
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : featured ? (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-[#9CAFC3]">{featured.tournament}</p>
                    <h2 className="font-display text-lg font-bold text-[#F8FAFC] mt-0.5">{featured.name}</h2>
                    <p className="text-xs text-[#9CAFC3] mt-0.5">{featured.venue}</p>
                  </div>

                  <div className="rounded-2xl bg-[#0D1524] border border-[#9CAFC3]/14 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn('h-10 w-10 rounded-xl border bg-gradient-to-br flex items-center justify-center font-display font-bold text-xs shrink-0', getTeamAccent(featured.battingTeam === featured.teamA ? featured.teamACode : featured.teamBCode))}>
                          {featured.battingTeam === featured.teamA ? featured.teamACode : featured.teamBCode}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#F8FAFC] truncate">{featured.battingTeam}</div>
                          <div className="text-[11px] text-[#9CAFC3] truncate">vs {featured.bowlingTeam}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-3xl font-bold text-[#F8FAFC]">
                          {featured.totalRuns}<span className="text-[#9CAFC3]/50">/</span><span className="text-[#16D9A0]">{featured.wickets}</span>
                        </div>
                        <div className="font-mono-num text-xs text-[#00B8FF]">
                          {featured.overs} ov • CRR {featured.runRate.toFixed(2)}
                        </div>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#1B2940] overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#16D9A0] to-[#00B8FF] transition-all duration-500"
                        style={{ width: `${featuredProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-[#0D1524]/80 border border-[#9CAFC3]/10 p-2.5">
                      <div className="font-mono-num text-sm font-bold text-[#F8FAFC]">#{featured.latestSeq}</div>
                      <div className="text-[10px] text-[#9CAFC3]">Latest Seq</div>
                    </div>
                    <div className="rounded-xl bg-[#0D1524]/80 border border-[#9CAFC3]/10 p-2.5">
                      <div className="font-mono-num text-sm font-bold text-[#16D9A0]">Inn {featured.currentInnings}</div>
                      <div className="text-[10px] text-[#9CAFC3]">Innings</div>
                    </div>
                    <div className="rounded-xl bg-[#0D1524]/80 border border-[#9CAFC3]/10 p-2.5">
                      <div className="font-mono-num text-sm font-bold text-[#A78BFA]">3s</div>
                      <div className="text-[10px] text-[#9CAFC3]">Live Feed</div>
                    </div>
                  </div>

                  <Link to={`/match/${featured.id}`} className="block">
                    <Button className="w-full" variant="primary">
                      Enter Match Centre <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-[#9CAFC3]">Connecting to live match server...</p>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Upcoming & Completed Matches */}
      {(upcoming.length > 0 || completed.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-14">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">Matches &amp; Results</h2>
            <Link to="/matches" className="text-xs font-semibold text-[#16D9A0] hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...upcoming, ...completed].map((m) => (
              <Link key={m.id} to={`/match/${m.id}`}>
                <Card className="p-5 hover:border-[#16D9A0]/40 hover:-translate-y-0.5 transition-all h-full">
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={m.status === 'UPCOMING' ? 'blue' : 'green'}>{m.status}</Badge>
                    <span className="text-[11px] font-mono-num text-[#9CAFC3]">{m.matchNumber}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#F8FAFC]">{m.name}</h3>
                  <p className="text-xs text-[#9CAFC3] mt-0.5">{m.venue}</p>
                  {m.resultSummary ? (
                    <p className="text-xs font-semibold text-[#16D9A0] mt-3">{m.resultSummary}</p>
                  ) : (
                    <p className="text-xs text-[#00B8FF] mt-3">{m.oversLimit}-over match • Starts soon</p>
                  )}
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Five Differentiators */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-14">
        <div className="max-w-2xl mb-7">
          <Badge variant="ai" className="mb-3">Why KRIKBUZZ LIVE</Badge>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
            Built like a broadcast platform. Engineered for scale.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: Radio, color: 'text-[#16D9A0]', title: 'Zero-Loss Reconnect', desc: 'Disconnect mid-over, come back anytime. Missed deliveries replay in exact ascending sequence with zero duplicates.' },
            { icon: Brain, color: 'text-[#A78BFA]', title: 'AI That Knows What It Knows', desc: 'Ask the Match queries verified database records before phrasing answers — refusing out-of-scope questions.' },
            { icon: Zap, color: 'text-[#00B8FF]', title: 'Non-Blocking AI Commentary', desc: 'Live deliveries hit WebSockets immediately after DB commit; Gemini commentary streams asynchronously.' },
            { icon: Target, color: 'text-[#F5B942]', title: 'Server-Enforced Predictions', desc: 'Predict next-over buckets (0–5, 6–10, 11+). Pessimistic locks and DB uniqueness eliminate race conditions.' },
            { icon: ShieldCheck, color: 'text-[#FF5268]', title: 'Moderated Real-Time Chat', desc: 'Rate-limited to 5 messages per 10 seconds with deterministic + AI moderation returning HTTP 422.' },
            { icon: Layers, color: 'text-[#16D9A0]', title: 'Redis Pub/Sub Architecture', desc: 'Horizontal fan-out ready with origin deduplication, PostgreSQL Flyway schema, and distributed rate limiting.' },
          ].map((f) => (
            <Card key={f.title} className="p-5 space-y-3 hover:border-[#9CAFC3]/30 transition-colors">
              <div className={cn('h-10 w-10 rounded-xl bg-[#0F1726] border border-[#9CAFC3]/15 flex items-center justify-center', f.color)}>
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="font-display text-base font-bold text-[#F8FAFC]">{f.title}</h3>
              <p className="text-xs leading-relaxed text-[#9CAFC3]">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Community Highlights — Live Backend Leaderboard Preview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <Badge variant="green">Community Arena</Badge>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
              Predict every over. Top the live fan leaderboard.
            </h2>
            <p className="text-sm text-[#9CAFC3] max-w-xl">
              Join fans inside the live chat, debate tactics, earn 10 points for exact over buckets, and track your accuracy streak in real time.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/leaderboard">
                <Button variant="secondary" size="md"><Trophy className="h-4 w-4 text-[#F5B942]" /> Full Leaderboard</Button>
              </Link>
              <Link to="/match/demo">
                <Button variant="primary" size="md"><MessageSquare className="h-4 w-4" /> Join Live Match</Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2">
            {topThree.length === 0 ? (
              <div className="rounded-2xl bg-[#0D1524] border border-dashed border-[#9CAFC3]/20 p-5 text-center text-xs text-[#9CAFC3]">
                No scored predictions yet — submit your first over prediction to claim #1!
              </div>
            ) : (
              topThree.map((entry) => (
                <div
                  key={entry.userId}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#0D1524] border border-[#9CAFC3]/14 px-4 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono-num text-xs font-bold text-[#F5B942] w-6">#{entry.rank}</span>
                    <div className="h-8 w-8 rounded-xl bg-[#1B2940] flex items-center justify-center text-[11px] font-bold text-[#16D9A0] shrink-0">
                      {getInitials(entry.name)}
                    </div>
                    <span className="text-sm font-semibold text-[#F8FAFC] truncate flex items-center gap-1.5">
                      {entry.name}
                      {entry.rank === 1 && <Crown className="h-3.5 w-3.5 text-[#F5B942] shrink-0" />}
                    </span>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-[#16D9A0] shrink-0">{entry.totalPoints} pts</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
