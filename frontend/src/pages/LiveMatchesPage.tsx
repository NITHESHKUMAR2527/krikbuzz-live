import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowRight, MapPin } from 'lucide-react';
import { api } from '@/lib/api';
import { Badge, Card, Skeleton } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/Button';
import { cn, getTeamAccent } from '@/lib/utils';

type StatusFilter = 'ALL' | 'LIVE' | 'UPCOMING' | 'COMPLETED';

export function LiveMatchesPage() {
  const [filter, setFilter] = useState<StatusFilter>('ALL');

  const { data: matches, isLoading, error } = useQuery({
    queryKey: ['matches'],
    queryFn: api.listMatches,
    refetchInterval: 5000,
  });

  const filtered = (matches || []).filter((m) => filter === 'ALL' || m.status === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="live" className="mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5268] animate-live-dot" />
            Match Centre Directory
          </Badge>
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">Live, Upcoming &amp; Completed Matches</h1>
          <p className="text-sm text-[#9CAFC3] mt-1">All scores and statuses originate live from the backend database.</p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#101827] border border-[#9CAFC3]/15 p-1" role="tablist" aria-label="Filter matches by status">
          {(['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'] as const).map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={filter === st}
              onClick={() => setFilter(st)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors',
                filter === st ? 'bg-[#16D9A0] text-[#080D18]' : 'text-[#9CAFC3] hover:text-white'
              )}
            >
              {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-56" />)}
        </div>
      ) : error ? (
        <Card className="p-8 text-center text-sm text-[#FF5268]">
          Unable to load matches right now. Please verify the backend server is running.
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#F8FAFC]">No {filter.toLowerCase()} matches right now</p>
          <p className="text-xs text-[#9CAFC3]">Try switching the filter to see other matches.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((m) => (
            <Card key={m.id} className="p-5 flex flex-col justify-between gap-4 hover:border-[#16D9A0]/40 hover:-translate-y-0.5 transition-all">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant={m.status === 'LIVE' ? 'live' : m.status === 'UPCOMING' ? 'blue' : 'green'}>
                    {m.status === 'LIVE' && <span className="h-1.5 w-1.5 rounded-full bg-[#FF5268] animate-live-dot" />}
                    {m.status}
                  </Badge>
                  <span className="text-[11px] text-[#9CAFC3] font-mono-num">{m.matchNumber}</span>
                </div>

                <div>
                  <p className="text-[11px] text-[#9CAFC3]">{m.tournament}</p>
                  <h2 className="font-display text-lg font-bold text-[#F8FAFC] mt-0.5">{m.name}</h2>
                  <p className="text-xs text-[#9CAFC3] flex items-center gap-1 mt-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0" /> {m.venue}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#0F1726] border border-[#9CAFC3]/12 p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn('h-9 w-9 rounded-xl border bg-gradient-to-br flex items-center justify-center text-xs font-bold shrink-0', getTeamAccent(m.battingTeam === m.teamA ? m.teamACode : m.teamBCode))}>
                      {m.battingTeam === m.teamA ? m.teamACode : m.teamBCode}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F8FAFC] truncate">{m.battingTeam}</div>
                      <div className="text-[11px] text-[#9CAFC3] truncate">vs {m.bowlingTeam}</div>
                    </div>
                  </div>
                  <div className="text-right font-mono-num shrink-0">
                    <div className="text-xl font-bold text-[#F8FAFC]">{m.totalRuns}/{m.wickets}</div>
                    <div className="text-[11px] text-[#00B8FF]">{m.overs} ov</div>
                  </div>
                </div>

                {m.resultSummary && (
                  <p className="text-xs font-semibold text-[#16D9A0]">{m.resultSummary}</p>
                )}
              </div>

              <Link to={`/match/${m.id}`}>
                <Button className="w-full" variant={m.status === 'LIVE' ? 'primary' : 'secondary'}>
                  {m.status === 'LIVE' ? <><Activity className="h-4 w-4" /> Watch Live</> : 'Open Match Centre'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
