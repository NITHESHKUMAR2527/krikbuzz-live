import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Target, Trophy, ArrowRight } from 'lucide-react';
import { api } from '@/lib/api';
import { NextOverPredictor } from '@/components/prediction/NextOverPredictor';
import { Badge, Card, Skeleton } from '@/components/ui/Primitives';
import { Button } from '@/components/ui/Button';

export function PredictionsPage() {
  const { data: detail, isLoading, refetch } = useQuery({
    queryKey: ['match-detail-demo'],
    queryFn: () => api.getMatch('demo'),
    refetchInterval: 4000,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge variant="green" className="mb-2"><Target className="h-3 w-3" /> Live Over Predictions</Badge>
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC]">Predict Every Over</h1>
          <p className="text-sm text-[#9CAFC3] mt-1">
            One prediction per innings and over. Automatically locked the moment the over begins.
          </p>
        </div>
        <Link to="/leaderboard">
          <Button variant="secondary" size="sm">
            <Trophy className="h-4 w-4 text-[#F5B942]" /> View Leaderboard <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {isLoading || !detail ? (
        <Skeleton className="h-96" />
      ) : (
        <>
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#101827]">
            <div>
              <div className="text-xs text-[#9CAFC3]">{detail.match.tournament}</div>
              <div className="font-display font-bold text-[#F8FAFC]">{detail.match.name}</div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right font-mono-num">
                <div className="text-xl font-bold text-[#F8FAFC]">
                  {detail.match.totalRuns}/{detail.match.wickets}
                </div>
                <div className="text-xs text-[#00B8FF]">{detail.match.overs} ov • Inn {detail.match.currentInnings}</div>
              </div>
              <Link to="/match/demo"><Button size="sm" variant="outline">Match Centre</Button></Link>
            </div>
          </Card>
          <NextOverPredictor match={detail.match} onPredicted={() => refetch()} />
        </>
      )}
    </div>
  );
}
