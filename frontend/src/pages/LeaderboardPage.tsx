import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Crown, Flame, Medal, Trophy } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/authStore';
import { Badge, Card, Skeleton } from '@/components/ui/Primitives';
import { cn, getInitials } from '@/lib/utils';

export function LeaderboardPage() {
  const [scope, setScope] = useState<'match' | 'overall' | 'today'>('overall');
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ['leaderboard', scope],
    queryFn: () => api.globalLeaderboard(scope, scope === 'match' ? 'demo' : undefined),
    refetchInterval: 8000,
  });

  const entries = data?.entries || [];
  const podium = entries.slice(0, 3);
  // Desktop podium order: #2 left, #1 center elevated, #3 right
  const orderedPodium =
    podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="warning" className="mb-2"><Trophy className="h-3 w-3" /> Fan Standings</Badge>
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">Prediction Leaderboard</h1>
          <p className="text-sm text-[#9CAFC3] mt-1">All ranks and points are computed server-side from verified completed overs.</p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#101827] border border-[#9CAFC3]/15 p-1" role="tablist" aria-label="Leaderboard timeframe">
          {([
            { k: 'overall', l: 'Overall' },
            { k: 'today', l: 'Today' },
            { k: 'match', l: 'Demo Match' },
          ] as const).map((item) => (
            <button
              key={item.k}
              type="button"
              role="tab"
              aria-selected={scope === item.k}
              onClick={() => setScope(item.k)}
              className={cn(
                'px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors',
                scope === item.k ? 'bg-[#16D9A0] text-[#080D18]' : 'text-[#9CAFC3] hover:text-white'
              )}
            >
              {item.l}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <Skeleton className="h-44" />
            <Skeleton className="h-56" />
            <Skeleton className="h-40" />
          </div>
          <Skeleton className="h-64" />
        </div>
      ) : entries.length === 0 ? (
        <Card className="p-12 text-center space-y-2">
          <Trophy className="h-10 w-10 text-[#9CAFC3]/30 mx-auto" />
          <h2 className="font-display text-lg font-bold text-[#F8FAFC]">No rankings yet</h2>
          <p className="text-sm text-[#9CAFC3]">Submit an over prediction inside the Live Match Centre to claim the #1 spot!</p>
        </Card>
      ) : (
        <>
          {/* Elevated Sports Podium */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {orderedPodium.map((e) => {
              const isFirst = e.rank === 1;
              const isSecond = e.rank === 2;
              const cardStyle = isFirst
                ? 'border-[#F5B942]/55 bg-gradient-to-b from-[#F5B942]/16 to-[#141F30] md:py-8 shadow-xl shadow-[#F5B942]/10'
                : isSecond
                ? 'border-[#9CAFC3]/40 bg-gradient-to-b from-[#9CAFC3]/12 to-[#141F30]'
                : 'border-[#D97746]/40 bg-gradient-to-b from-[#D97746]/12 to-[#141F30]';

              return (
                <Card key={e.userId} className={cn('p-5 text-center space-y-3', cardStyle)}>
                  <div className="flex justify-center">
                    {isFirst ? (
                      <Crown className="h-8 w-8 text-[#F5B942]" />
                    ) : (
                      <Medal className={cn('h-6 w-6', isSecond ? 'text-[#CBD5E1]' : 'text-[#D97746]')} />
                    )}
                  </div>
                  <div
                    className={cn(
                      'mx-auto rounded-2xl bg-[#0F1726] border flex items-center justify-center font-display font-bold text-[#16D9A0]',
                      isFirst ? 'h-14 w-14 border-[#F5B942]/60 text-lg' : 'h-12 w-12 border-[#9CAFC3]/25 text-base'
                    )}
                  >
                    {getInitials(e.name)}
                  </div>
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#9CAFC3]">Rank #{e.rank}</div>
                    <div className="font-display text-lg font-bold text-[#F8FAFC] truncate">{e.name}</div>
                  </div>
                  <div className={cn('font-mono-num font-bold text-[#16D9A0]', isFirst ? 'text-4xl' : 'text-3xl')}>
                    {e.totalPoints} <span className="text-xs font-normal text-[#9CAFC3]">pts</span>
                  </div>
                  <div className="flex items-center justify-center gap-3 text-[11px] text-[#9CAFC3]">
                    <span>{e.correctPredictions} exact</span>
                    <span>•</span>
                    <span>{e.accuracyPercent.toFixed(0)}% acc</span>
                  </div>
                </Card>
              );
            })}
          </div>

          {data?.currentUser && (
            <Card className="p-4 border-[#16D9A0]/40 bg-[#16D9A0]/8 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                <span className="text-[#9CAFC3]">Your Standing:</span>{' '}
                <strong className="text-[#F8FAFC] font-mono-num">Rank #{data.currentUser.rank}</strong>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono-num">
                <span className="text-[#16D9A0] font-bold">{data.currentUser.totalPoints} pts</span>
                <span className="text-[#00B8FF]">{data.currentUser.accuracyPercent.toFixed(1)}% accuracy</span>
                <span className="text-[#F5B942] flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5" /> {data.currentUser.currentStreak} streak
                </span>
              </div>
            </Card>
          )}

          {/* Full Standings Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#0D1524] text-[#9CAFC3] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Fan</th>
                    <th className="py-3 px-3 text-right">Points</th>
                    <th className="py-3 px-3 text-right">Exact</th>
                    <th className="py-3 px-3 text-right">Adjacent</th>
                    <th className="py-3 px-3 text-right">Accuracy</th>
                    <th className="py-3 px-4 text-right">Streak</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#9CAFC3]/10">
                  {entries.map((e) => (
                    <tr key={e.userId} className={cn('hover:bg-[#1B2940]/40', user?.id === e.userId && 'bg-[#16D9A0]/8')}>
                      <td className="py-3 px-4 font-mono-num font-bold text-[#F8FAFC]">#{e.rank}</td>
                      <td className="py-3 px-4 font-semibold text-[#F8FAFC]">
                        {e.name}{' '}
                        {user?.id === e.userId && <Badge variant="green" className="ml-1 py-0">You</Badge>}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-bold text-[#16D9A0]">{e.totalPoints}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#F8FAFC]">{e.correctPredictions}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#F5B942]">{e.adjacentPredictions}</td>
                      <td className="py-3 px-3 text-right font-mono-num text-[#00B8FF]">{e.accuracyPercent.toFixed(1)}%</td>
                      <td className="py-3 px-4 text-right font-mono-num text-[#A78BFA]">{e.currentStreak}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
