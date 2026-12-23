
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useMatchStore } from '@/lib/matchStore';
import { useAuthStore } from '@/lib/authStore';
import { getBallBadgeMeta } from '@/lib/utils';

import { BallTimeline } from '@/components/match/BallTimeline';
import { AskMatchPanel } from '@/components/ai/AskMatchPanel';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';

import { LandingPage } from '@/pages/LandingPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';

import type { Ball } from '@/types';

const sampleBall = (
  seq: number,
  over: number,
  num: number,
  runs: number,
  isWicket = false
): Ball => ({
  id: `ball-${seq}`,
  type: 'ball',
  matchId: 'demo',
  innings: 1,
  seq,
  overNumber: over,
  ballNumber: num,
  overLabel: `${over}.${num}`,
  batter: 'Rohit Sharma',
  nonStriker: 'Shubman Gill',
  bowler: 'Mitchell Starc',
  runsOffBat: runs,
  extras: 0,
  totalRuns: runs,
  extraType: null,
  isLegal: true,
  isWicket,
  wicketType: isWicket ? 'BOWLED' : null,
  dismissedBatter: isWicket ? 'Rohit Sharma' : null,
  eventTag: isWicket ? 'WICKET' : String(runs),
  commentaryStatus: 'READY',
  commentaryText: `Sample commentary for seq ${seq}`,
  scoreRuns: runs * seq,
  scoreWickets: isWicket ? 1 : 0,
  scoreLegalBalls: num,
  scoreOvers: `${over}.${num}`,
  runRate: 9.0,
  requiredRunRate: null,
  target: null,
  runsNeeded: null,
  ballsRemaining: null,
  createdAt: new Date().toISOString(),
  publishedAt: new Date().toISOString(),
});

function renderWithProviders(ui: React.ReactElement, route = '/') {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        {ui}
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('KRIKBUZZ LIVE Frontend Suite', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useMatchStore.getState().reset();
    useAuthStore.getState().logout();
  });

  it('deduplicates and orders real-time deliveries strictly by seq', () => {
    const store = useMatchStore.getState();

    store.setMatchId('demo');
    store.ingestBall(sampleBall(3, 0, 3, 4));
    store.ingestBall(sampleBall(1, 0, 1, 1));
    store.ingestBall(sampleBall(3, 0, 3, 4));
    store.ingestBall(sampleBall(2, 0, 2, 6));

    const seqs = useMatchStore.getState().balls.map((b) => b.seq);

    expect(seqs).toEqual([1, 2, 3]);
    expect(useMatchStore.getState().lastSeq).toBe(3);
  });

  it('applies async AI commentary without duplicating deliveries', () => {
    const store = useMatchStore.getState();

    store.setMatchId('demo');
    store.ingestBall({
      ...sampleBall(5, 0, 5, 6),
      commentaryText: null,
      commentaryStatus: 'PENDING',
    });

    store.applyCommentary(
      'ball-5',
      5,
      'Huge maximum over mid-wicket!',
      'READY'
    );

    const b = useMatchStore.getState().balls[0];

    expect(b.commentaryText).toBe('Huge maximum over mid-wicket!');
    expect(b.commentaryStatus).toBe('READY');
  });

  it('maps event badges accurately for wickets, boundaries, extras, and dots', () => {
    expect(
      getBallBadgeMeta({
        isWicket: true,
        extraType: null,
        runsOffBat: 0,
        extras: 0,
        totalRuns: 0,
      }).label
    ).toBe('W');

    expect(
      getBallBadgeMeta({
        isWicket: false,
        extraType: null,
        runsOffBat: 6,
        extras: 0,
        totalRuns: 6,
      }).label
    ).toBe('6');

    expect(
      getBallBadgeMeta({
        isWicket: false,
        extraType: null,
        runsOffBat: 4,
        extras: 0,
        totalRuns: 4,
      }).label
    ).toBe('4');

    expect(
      getBallBadgeMeta({
        isWicket: false,
        extraType: 'WIDE',
        runsOffBat: 0,
        extras: 1,
        totalRuns: 1,
      }).label
    ).toBe('wd');

    expect(
      getBallBadgeMeta({
        isWicket: false,
        extraType: 'NO_BALL',
        runsOffBat: 1,
        extras: 1,
        totalRuns: 2,
      }).label
    ).toBe('2nb');

    expect(
      getBallBadgeMeta({
        isWicket: false,
        extraType: null,
        runsOffBat: 0,
        extras: 0,
        totalRuns: 0,
      }).label
    ).toBe('•');
  });

  it('renders BallTimeline with factual data separated from AI commentary', () => {
    renderWithProviders(
      <BallTimeline
        balls={[sampleBall(1, 0, 1, 4)]}
        wsStatus="connected"
      />
    );

    expect(screen.getByText(/Mitchell Starc/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Commentary:/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Sample commentary for seq 1/i)
    ).toBeInTheDocument();
  });

  it('renders LandingPage hero headline and backend match preview', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);

      if (url.includes('/leaderboard')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            scope: 'overall',
            matchId: null,
            entries: [],
            currentUser: null,
          }),
        } as Response;
      }

      return {
        ok: true,
        status: 200,
        json: async () => [
          {
            id: 'demo',
            name: 'India vs Australia — Live Demo',
            tournament: 'India AI Open T20',
            venue: 'Wankhede',
            teamA: 'India',
            teamACode: 'IND',
            teamB: 'Australia',
            teamBCode: 'AUS',
            status: 'LIVE',
            currentInnings: 1,
            battingTeam: 'India',
            bowlingTeam: 'Australia',
            target: null,
            oversLimit: 20,
            resultSummary: null,
            matchNumber: 'Match 1',
            latestSeq: 12,
            totalRuns: 24,
            wickets: 1,
            legalBalls: 12,
            overs: '2.0',
            runRate: 12.0,
            requiredRunRate: null,
            runsNeeded: null,
            ballsRemaining: null,
            startTime: null,
          },
        ],
      } as Response;
    });

    renderWithProviders(<LandingPage />);

    expect(
      screen.getByText(/CRICKET NEVER STOPS/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByText(/India vs Australia — Live Demo/i)
      ).toBeInTheDocument();
    });
  });

  it('blocks unauthenticated users on ProtectedRoute', () => {
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <div>Secret Profile</div>
              </ProtectedRoute>
            }
          />

          <Route
            path="/login"
            element={<div>Login Page</div>}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Secret Profile')).not.toBeInTheDocument();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('submits Ask the Match question and displays verified facts', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        answer: 'Rohit Sharma is the top scorer with 42 runs off 20 balls.',
        intent: 'TOP_SCORER',
        grounded: true,
        refused: false,
        facts: ['Top scorer: Rohit Sharma (42 runs off 20 balls)'],
        source: 'verified-engine',
      }),
    } as Response);

    renderWithProviders(<AskMatchPanel matchId="demo" />);

    const input = screen.getByLabelText(/Ask the Match question/i);

    await userEvent.type(input, 'Who is the top scorer?');
    await userEvent.keyboard('{Enter}');

    await waitFor(() => {
      expect(
        screen.getByText(/Rohit Sharma is the top scorer/i)
      ).toBeInTheDocument();

      expect(
        screen.getByText(
          /Top scorer: Rohit Sharma \(42 runs off 20 balls\)/i
        )
      ).toBeInTheDocument();
    });
  });

  it('renders Leaderboard podium and entries from API', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        scope: 'overall',
        matchId: null,
        entries: [
          {
            rank: 1,
            userId: 'u1',
            name: 'Alice',
            totalPoints: 30,
            totalPredictions: 3,
            correctPredictions: 3,
            adjacentPredictions: 0,
            accuracyPercent: 100,
            currentStreak: 3,
            rankMovement: 0,
          },
          {
            rank: 2,
            userId: 'u2',
            name: 'Bob',
            totalPoints: 13,
            totalPredictions: 2,
            correctPredictions: 1,
            adjacentPredictions: 1,
            accuracyPercent: 50,
            currentStreak: 0,
            rankMovement: 0,
          },
        ],
        currentUser: null,
      }),
    } as Response);

    renderWithProviders(<LeaderboardPage />);

    await waitFor(() => {
      expect(screen.getAllByText('Alice').length).toBeGreaterThan(0);
      expect(screen.getAllByText('Bob').length).toBeGreaterThan(0);
    });
  });
});
