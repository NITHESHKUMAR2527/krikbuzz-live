import { useState } from 'react';
import { Card, Badge } from '@/components/ui/Primitives';
import { cn } from '@/lib/utils';
import type { InningsScorecard } from '@/types';

export function ScorecardTable({ inningsList }: { inningsList: InningsScorecard[] }) {
  const [selected, setSelected] = useState(inningsList[inningsList.length - 1]?.inningsNumber || 1);
  const inn = inningsList.find((i) => i.inningsNumber === selected) || inningsList[0];

  if (!inn) {
    return (
      <Card className="p-8 text-center text-sm text-[#9CAFC3]">
        No innings scorecard data available yet.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {inningsList.length > 1 && (
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Select innings">
          {inningsList.map((item) => (
            <button
              key={item.inningsNumber}
              type="button"
              role="tab"
              aria-selected={inn.inningsNumber === item.inningsNumber}
              onClick={() => setSelected(item.inningsNumber)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer',
                inn.inningsNumber === item.inningsNumber
                  ? 'bg-[#16D9A0]/15 border-[#16D9A0]/40 text-[#16D9A0]'
                  : 'bg-[#141F30] border-[#9CAFC3]/15 text-[#9CAFC3] hover:text-white'
              )}
            >
              Inn {item.inningsNumber}: {item.battingTeam} ({item.totalRuns}/{item.wickets})
            </button>
          ))}
        </div>
      )}

      {/* Batting Table */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3.5 border-b border-[#9CAFC3]/12 bg-[#101827]/70">
          <h3 className="font-display text-sm font-bold text-[#F8FAFC]">{inn.battingTeam} Batting</h3>
          <span className="font-mono-num text-sm font-bold text-[#16D9A0]">
            {inn.totalRuns}/{inn.wickets}{' '}
            <span className="text-xs text-[#9CAFC3] font-normal">
              ({inn.overs} ov • Extras {inn.extras})
            </span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#0D1524] text-[#9CAFC3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-4">Batter</th>
                <th className="py-2.5 px-3 text-right">R</th>
                <th className="py-2.5 px-3 text-right">B</th>
                <th className="py-2.5 px-3 text-right">4s</th>
                <th className="py-2.5 px-3 text-right">6s</th>
                <th className="py-2.5 px-4 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9CAFC3]/10">
              {inn.batters.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#9CAFC3]">
                    Innings has not started yet.
                  </td>
                </tr>
              ) : (
                inn.batters.map((b) => (
                  <tr key={b.name} className={cn('hover:bg-[#1B2940]/40 transition-colors', b.onStrike && 'bg-[#16D9A0]/5')}>
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                        {b.name}
                        {b.onStrike && <Badge variant="green" className="py-0 px-1.5 text-[9px]">On Strike</Badge>}
                      </div>
                      <div className="text-[11px] text-[#9CAFC3]">{b.out ? b.dismissal : 'not out'}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[#F8FAFC]">{b.runs}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#9CAFC3]">{b.balls}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#9CAFC3]">{b.fours}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#A78BFA]">{b.sixes}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-[#00B8FF]">{b.strikeRate.toFixed(1)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bowling Table */}
      <Card className="overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#9CAFC3]/12 bg-[#101827]/70">
          <h3 className="font-display text-sm font-bold text-[#F8FAFC]">{inn.bowlingTeam} Bowling</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#0D1524] text-[#9CAFC3] uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-2.5 px-4">Bowler</th>
                <th className="py-2.5 px-3 text-right">O</th>
                <th className="py-2.5 px-3 text-right">M</th>
                <th className="py-2.5 px-3 text-right">R</th>
                <th className="py-2.5 px-3 text-right">W</th>
                <th className="py-2.5 px-4 text-right">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#9CAFC3]/10">
              {inn.bowlers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#9CAFC3]">
                    No overs bowled yet.
                  </td>
                </tr>
              ) : (
                inn.bowlers.map((bw) => (
                  <tr key={bw.name} className={cn('hover:bg-[#1B2940]/40 transition-colors', bw.current && 'bg-[#00B8FF]/5')}>
                    <td className="py-2.5 px-4 font-semibold text-[#F8FAFC]">
                      {bw.name}{' '}
                      {bw.current && <Badge variant="blue" className="ml-1 py-0 px-1.5 text-[9px]">Bowling</Badge>}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#9CAFC3]">{bw.overs}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#9CAFC3]">{bw.maidens}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num text-[#F8FAFC]">{bw.runs}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num font-bold text-[#FF5268]">{bw.wickets}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-[#00B8FF]">{bw.economy.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Fall of Wickets */}
      {inn.fallOfWickets.length > 0 && (
        <Card className="p-4 sm:p-5">
          <h4 className="font-display text-sm font-bold text-[#F8FAFC] mb-3">Fall of Wickets</h4>
          <div className="flex flex-wrap gap-2">
            {inn.fallOfWickets.map((f) => (
              <div key={f.wicketNumber} className="rounded-xl bg-[#FF5268]/10 border border-[#FF5268]/25 px-3 py-1.5 text-xs">
                <strong className="font-mono-num text-[#FF5268]">{f.score}-{f.wicketNumber}</strong>{' '}
                <span className="text-[#F8FAFC]">{f.batter}</span>{' '}
                <span className="text-[#9CAFC3] font-mono-num">({f.overLabel})</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Over-by-Over Summary */}
      {inn.oversSummary.length > 0 && (
        <Card className="p-4 sm:p-5">
          <h4 className="font-display text-sm font-bold text-[#F8FAFC] mb-3">Over-by-Over Summary</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {[...inn.oversSummary].reverse().map((ov) => (
              <div
                key={`${ov.innings}-${ov.overNumber}`}
                className="rounded-xl bg-[#0F1726] border border-[#9CAFC3]/12 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#F8FAFC]">
                    Over {ov.overNumber} <span className="text-[#9CAFC3] font-normal">• {ov.bowler}</span>
                  </span>
                  <span className="font-mono-num font-bold text-[#16D9A0]">
                    {ov.runs}r{ov.wickets > 0 ? ` / ${ov.wickets}w` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {ov.balls.map((tok, i) => (
                    <span
                      key={i}
                      className={cn(
                        'inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 text-[10px] font-bold font-mono-num',
                        tok === 'W'
                          ? 'bg-[#FF5268] text-white'
                          : tok === '6'
                          ? 'bg-[#A78BFA] text-[#080D18]'
                          : tok === '4'
                          ? 'bg-[#16D9A0] text-[#080D18]'
                          : tok.includes('wd') || tok.includes('nb')
                          ? 'bg-[#F5B942]/20 text-[#F5B942]'
                          : 'bg-[#1B2940] text-[#9CAFC3]'
                      )}
                    >
                      {tok}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
