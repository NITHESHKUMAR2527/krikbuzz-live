package com.krikbuzz.dto;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class MatchDtos {

    private MatchDtos() {}

    public record MatchSummaryDto(
        String id,
        String name,
        String tournament,
        String venue,
        String teamA,
        String teamACode,
        String teamB,
        String teamBCode,
        String status,
        int currentInnings,
        String battingTeam,
        String bowlingTeam,
        Integer target,
        int oversLimit,
        String resultSummary,
        String matchNumber,
        int latestSeq,
        int totalRuns,
        int wickets,
        int legalBalls,
        String overs,
        double runRate,
        Double requiredRunRate,
        Integer runsNeeded,
        Integer ballsRemaining,
        Instant startTime
    ) {}

    public record BallDto(
        String id,
        String type,
        String matchId,
        int innings,
        int seq,
        int overNumber,
        int ballNumber,
        String overLabel,
        String batter,
        String nonStriker,
        String bowler,
        int runsOffBat,
        int extras,
        int totalRuns,
        String extraType,
        boolean isLegal,
        boolean isWicket,
        String wicketType,
        String dismissedBatter,
        String eventTag,
        String commentaryStatus,
        String commentaryText,
        int scoreRuns,
        int scoreWickets,
        int scoreLegalBalls,
        String scoreOvers,
        double runRate,
        Double requiredRunRate,
        Integer target,
        Integer runsNeeded,
        Integer ballsRemaining,
        Instant createdAt,
        String publishedAt
    ) {}

    public record BallsResponse(
        List<BallDto> balls
    ) {}

    public record BatterStatDto(
        String name,
        int runs,
        int balls,
        int fours,
        int sixes,
        double strikeRate,
        boolean out,
        String dismissal,
        boolean onStrike
    ) {}

    public record BowlerStatDto(
        String name,
        int legalBalls,
        String overs,
        int maidens,
        int runs,
        int wickets,
        double economy,
        boolean current
    ) {}

    public record FallOfWicketDto(
        int wicketNumber,
        String batter,
        int score,
        String overLabel
    ) {}

    public record OverSummaryDto(
        int innings,
        int overNumber, // 1-indexed
        int runs,
        int wickets,
        int extras,
        String bowler,
        List<String> balls
    ) {}

    public record PartnershipDto(
        String batterA,
        String batterB,
        int runs,
        int balls
    ) {}

    public record InningsScorecardDto(
        int inningsNumber,
        String battingTeam,
        String bowlingTeam,
        int totalRuns,
        int wickets,
        int legalBalls,
        String overs,
        int extras,
        String status,
        double runRate,
        List<BatterStatDto> batters,
        List<BowlerStatDto> bowlers,
        List<FallOfWicketDto> fallOfWickets,
        List<OverSummaryDto> oversSummary
    ) {}

    public record WinProbabilityDto(
        String battingTeam,
        double battingWinPercent,
        String bowlingTeam,
        double bowlingWinPercent,
        String methodology,
        boolean estimate
    ) {}

    public record MatchDetailDto(
        MatchSummaryDto match,
        InningsScorecardDto currentInnings,
        List<InningsScorecardDto> innings,
        BatterStatDto striker,
        BatterStatDto nonStriker,
        BowlerStatDto currentBowler,
        PartnershipDto partnership,
        List<BallDto> recentBalls,
        OverSummaryDto lastOver,
        WinProbabilityDto winProbability,
        int onlineFans
    ) {}

    public record SimulateRequest(
        String action, // STEP, WICKET, FOUR, SIX, WIDE, NO_BALL, RESET
        Integer count
    ) {}

    public record InsightsDto(
        String matchId,
        String generatedAt,
        boolean isEstimateIncluded,
        MatchSummaryDto scoreboardSnapshot,
        WinProbabilityDto winProbability,
        List<BatterStatDto> topBatters,
        List<BowlerStatDto> topBowlers,
        PartnershipDto currentPartnership,
        List<OverSummaryDto> overSummaries,
        List<Map<String, Object>> runRateTrend,
        List<String> inningsHighlights,
        String turningPoint,
        String aiSummarySource
    ) {}
}
