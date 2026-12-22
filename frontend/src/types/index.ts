export interface User {
  id: string;
  name: string;
  email: string;
  role: 'fan' | 'admin' | string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface MatchSummary {
  id: string;
  name: string;
  tournament: string;
  venue: string;
  teamA: string;
  teamACode: string;
  teamB: string;
  teamBCode: string;
  status: 'LIVE' | 'UPCOMING' | 'COMPLETED' | string;
  currentInnings: number;
  battingTeam: string;
  bowlingTeam: string;
  target: number | null;
  oversLimit: number;
  resultSummary: string | null;
  matchNumber: string | null;
  latestSeq: number;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  runRate: number;
  requiredRunRate: number | null;
  runsNeeded: number | null;
  ballsRemaining: number | null;
  startTime: string | null;
}

export interface Ball {
  id: string;
  type: 'ball';
  matchId: string;
  innings: number;
  seq: number;
  overNumber: number;
  ballNumber: number;
  overLabel: string;
  batter: string;
  nonStriker: string;
  bowler: string;
  runsOffBat: number;
  extras: number;
  totalRuns: number;
  extraType: 'WIDE' | 'NO_BALL' | 'BYE' | 'LEG_BYE' | null;
  isLegal: boolean;
  isWicket: boolean;
  wicketType: string | null;
  dismissedBatter: string | null;
  eventTag: string;
  commentaryStatus: 'PENDING' | 'READY' | 'FALLBACK' | string;
  commentaryText: string | null;
  scoreRuns: number;
  scoreWickets: number;
  scoreLegalBalls: number;
  scoreOvers: string;
  runRate: number;
  requiredRunRate: number | null;
  target: number | null;
  runsNeeded: number | null;
  ballsRemaining: number | null;
  createdAt: string;
  publishedAt?: string;
}

export interface BatterStat {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  out: boolean;
  dismissal: string | null;
  onStrike: boolean;
}

export interface BowlerStat {
  name: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
  current: boolean;
}

export interface FallOfWicket {
  wicketNumber: number;
  batter: string;
  score: number;
  overLabel: string;
}

export interface OverSummary {
  innings: number;
  overNumber: number;
  runs: number;
  wickets: number;
  extras: number;
  bowler: string;
  balls: string[];
}

export interface Partnership {
  batterA: string;
  batterB: string;
  runs: number;
  balls: number;
}

export interface InningsScorecard {
  inningsNumber: number;
  battingTeam: string;
  bowlingTeam: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  overs: string;
  extras: number;
  status: string;
  runRate: number;
  batters: BatterStat[];
  bowlers: BowlerStat[];
  fallOfWickets: FallOfWicket[];
  oversSummary: OverSummary[];
}

export interface WinProbability {
  battingTeam: string;
  battingWinPercent: number;
  bowlingTeam: string;
  bowlingWinPercent: number;
  methodology: string;
  estimate: boolean;
}

export interface MatchDetail {
  match: MatchSummary;
  currentInnings: InningsScorecard;
  innings: InningsScorecard[];
  striker: BatterStat | null;
  nonStriker: BatterStat | null;
  currentBowler: BowlerStat | null;
  partnership: Partnership;
  recentBalls: Ball[];
  lastOver: OverSummary | null;
  winProbability: WinProbability;
  onlineFans: number;
}

export interface Prediction {
  id: string;
  userId: string;
  matchId: string;
  innings: number;
  over: number;
  bucket: '0-5' | '6-10' | '11+';
  actualRuns: number | null;
  actualBucket: string | null;
  points: number;
  status: 'OPEN' | 'LOCKED' | 'SCORED' | string;
  createdAt: string;
  scoredAt: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  totalPoints: number;
  totalPredictions: number;
  correctPredictions: number;
  adjacentPredictions: number;
  accuracyPercent: number;
  currentStreak: number;
  rankMovement: number;
}

export interface LeaderboardResponse {
  scope: string;
  matchId: string | null;
  entries: LeaderboardEntry[];
  currentUser: LeaderboardEntry | null;
}

export interface ChatMessage {
  id: string;
  type?: 'chat';
  matchId: string;
  userId: string;
  userName: string;
  text: string;
  moderationStatus: string;
  createdAt: string;
  optimistic?: boolean;
  failed?: boolean;
}

export interface AskResponse {
  answer: string;
  intent: string;
  grounded: boolean;
  refused: boolean;
  facts: string[];
  source: string;
}

export interface InsightsData {
  matchId: string;
  generatedAt: string;
  isEstimateIncluded: boolean;
  scoreboardSnapshot: MatchSummary;
  winProbability: WinProbability;
  topBatters: BatterStat[];
  topBowlers: BowlerStat[];
  currentPartnership: Partnership;
  overSummaries: OverSummary[];
  runRateTrend: Array<{
    over: number;
    overRuns: number;
    cumulativeRuns: number;
    runRate: number;
    wickets: number;
  }>;
  inningsHighlights: string[];
  turningPoint: string;
  aiSummarySource: string;
}

export interface UserProfile {
  user: User;
  totalPoints: number;
  totalPredictions: number;
  correctPredictions: number;
  adjacentPredictions: number;
  accuracyPercent: number;
  matchesParticipated: number;
  achievements: string[];
  predictionHistory: Prediction[];
}

export interface NotificationItem {
  id: string;
  matchId: string;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export type WsStatus = 'connecting' | 'connected' | 'reconnecting' | 'offline';
