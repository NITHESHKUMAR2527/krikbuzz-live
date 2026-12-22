import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { Activity, Award, Brain, Flame, Sparkles, TrendingUp } from 'lucide-react';
import { api } from '@/lib/api';
import { AskMatchPanel } from '@/components/ai/AskMatchPanel';
import { Badge, Card, Skeleton } from '@/components/ui/Primitives';

export function AiLabPage() {
  const [matchId, setMatchId] = useState('demo');

  const { data: matches } = useQuery({
    queryKey: ['matches'],
    queryFn: api.listMatches,
  });

  const { data: insights, isLoading } = useQuery({
    queryKey: ['insights', matchId],
    queryFn: () => api.getInsights(matchId),
    refetchInterval: 6000,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="ai" className="mb-2"><Sparkles className="h-3 w-3" /> Intelligence Engine</Badge>
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">AI Cricket Lab</h1>
          <p className="text-sm text-[#9CAFC3] mt-1">
            Verified match statistics are clearly separated from model estimates and AI commentary.
          </p>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#9CAFC3]">
          <span>Match:</span>
          <select
            value={matchId}
            onChange={(e) => setMatchId(e.target.value)}
            aria-label="Select match for AI analysis"
            className="h-9 rounded-xl bg-[#101827] border border-[#9CAFC3]/20 px-3 text-xs font-medium text-[#F8FAFC] focus:outline-none focus:border-[#A78BFA]"
          >
            {(matches || [{ id: 'demo', name: 'India vs Australia — Live Demo' }]).map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>
      </div>

      {isLoading || !insights ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Brain className="h-4 w-4 text-[#A78BFA]" />
                  Innings Highlights
                </h2>
                <Badge variant="green">Verified Stats</Badge>
              </div>
              <div className="space-y-2.5">
                {insights.inningsHighlights.map((h, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-[#0F1726] border border-[#9CAFC3]/12 px-4 py-3 text-sm text-[#E2E8F0] flex items-start gap-3"
                  >
                    <span className="font-mono-num text-xs font-bold text-[#16D9A0] mt-0.5">0{i + 1}</span>
                    <span>{h}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-[#F5B942]/10 border border-[#F5B942]/30 px-4 py-3 text-xs text-[#F5B942] flex items-start gap-2">
                <Flame className="h-4 w-4 shrink-0 mt-0.5" />
                <span><strong>Key Turning Point:</strong> {insights.turningPoint}</span>
              </div>
            </Card>

            <Card className="lg:col-span-5 p-5 space-y-4 border-[#A78BFA]/25">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-[#F8FAFC] flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#A78BFA]" />
                  Win Probability
                </h2>
                <Badge variant="ai">Estimate</Badge>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-2xl bg-[#16D9A0]/10 border border-[#16D9A0]/30 p-4">
                  <div className="text-xs text-[#9CAFC3] truncate">{insights.winProbability.battingTeam}</div>
                  <div className="font-mono-num text-3xl font-bold text-[#16D9A0] mt-1">
                    {insights.winProbability.battingWinPercent.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-2xl bg-[#00B8FF]/10 border border-[#00B8FF]/30 p-4">
                  <div className="text-xs text-[#9CAFC3] truncate">{insights.winProbability.bowlingTeam}</div>
                  <div className="font-mono-num text-3xl font-bold text-[#00B8FF] mt-1">
                    {insights.winProbability.bowlingWinPercent.toFixed(1)}%
                  </div>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-[#9CAFC3]">
                <strong className="text-[#A78BFA]">Model note:</strong> {insights.winProbability.methodology}
              </p>
              <div className="rounded-xl bg-[#0F1726] border border-[#9CAFC3]/12 p-3 flex items-center justify-between text-xs">
                <span className="text-[#9CAFC3]">Current Partnership</span>
                <span className="font-mono-num font-bold text-[#F8FAFC]">
                  {insights.currentPartnership.runs} ({insights.currentPartnership.balls}b)
                </span>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#00B8FF]" />
                  Run Rate Progression
                </h3>
                <Badge variant="blue">Per Over</Badge>
              </div>
              <div className="h-64 w-full">
                {insights.runRateTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#9CAFC3]">
                    Waiting for first completed over...
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={insights.runRateTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(156,175,195,0.12)" />
                      <XAxis dataKey="over" stroke="#9CAFC3" fontSize={11} tickFormatter={(v) => `Ov ${v}`} />
                      <YAxis stroke="#9CAFC3" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#101827', borderColor: 'rgba(156,175,195,0.25)', borderRadius: 12, fontSize: 12 }}
                      />
                      <Line type="monotone" dataKey="runRate" name="Run Rate" stroke="#00B8FF" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>

            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#16D9A0]" />
                  Runs Per Over (Manhattan)
                </h3>
                <Badge variant="green">Verified</Badge>
              </div>
              <div className="h-64 w-full">
                {insights.runRateTrend.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-[#9CAFC3]">
                    Waiting for deliveries...
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={insights.runRateTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(156,175,195,0.12)" />
                      <XAxis dataKey="over" stroke="#9CAFC3" fontSize={11} tickFormatter={(v) => `Ov ${v}`} />
                      <YAxis stroke="#9CAFC3" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#101827', borderColor: 'rgba(156,175,195,0.25)', borderRadius: 12, fontSize: 12 }}
                      />
                      <Bar dataKey="overRuns" name="Runs" fill="#16D9A0" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-5">
              <Card className="p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#F8FAFC]">Top Batting Performers</h3>
                <div className="space-y-2">
                  {insights.topBatters.map((b) => (
                    <div key={b.name} className="flex items-center justify-between rounded-xl bg-[#0F1726] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#F8FAFC]">{b.name}</span>
                      <span className="font-mono-num text-[#16D9A0]">
                        {b.runs} ({b.balls}) • <span className="text-[#00B8FF]">SR {b.strikeRate.toFixed(1)}</span>
                      </span>
                    </div>
                  ))}
                  {insights.topBatters.length === 0 && <p className="text-xs text-[#9CAFC3]">No batting data yet.</p>}
                </div>
              </Card>

              <Card className="p-5 space-y-3">
                <h3 className="font-display text-sm font-bold text-[#F8FAFC]">Top Bowling Performers</h3>
                <div className="space-y-2">
                  {insights.topBowlers.map((bw) => (
                    <div key={bw.name} className="flex items-center justify-between rounded-xl bg-[#0F1726] px-3.5 py-2.5 text-xs">
                      <span className="font-semibold text-[#F8FAFC]">{bw.name}</span>
                      <span className="font-mono-num text-[#FF5268]">
                        {bw.wickets}/{bw.runs} ({bw.overs}) • <span className="text-[#00B8FF]">Econ {bw.economy.toFixed(2)}</span>
                      </span>
                    </div>
                  ))}
                  {insights.topBowlers.length === 0 && <p className="text-xs text-[#9CAFC3]">No bowling data yet.</p>}
                </div>
              </Card>
            </div>

            <div className="lg:col-span-6">
              <AskMatchPanel matchId={matchId} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
