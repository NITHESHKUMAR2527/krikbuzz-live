package com.krikbuzz.service;

import com.krikbuzz.dto.MatchDtos.*;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.util.CricketMath;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class MatchService {

    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final ScoreboardService scoreboardService;

    public MatchService(MatchRepository matchRepository,
                        InningsRepository inningsRepository,
                        BallRepository ballRepository,
                        ScoreboardService scoreboardService) {
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.scoreboardService = scoreboardService;
    }

    @Transactional(readOnly = true)
    public List<MatchSummaryDto> listMatches() {
        return matchRepository.findAll().stream()
                .sorted(Comparator.comparing((Match m) -> "demo".equals(m.getId()) ? 0 : ("LIVE".equals(m.getStatus()) ? 1 : ("UPCOMING".equals(m.getStatus()) ? 2 : 3))))
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public MatchSummaryDto toSummary(Match m) {
        Innings current = inningsRepository.findByMatchIdAndInningsNumber(m.getId(), m.getCurrentInnings()).orElse(null);
        int runs = current != null ? current.getTotalRuns() : 0;
        int wickets = current != null ? current.getWickets() : 0;
        int legalBalls = current != null ? current.getLegalBalls() : 0;
        double rr = CricketMath.runRate(runs, legalBalls);
        Double rrr = null;
        Integer runsNeeded = null;
        Integer ballsRemaining = null;
        if (m.getCurrentInnings() == 2 && m.getTarget() != null) {
            runsNeeded = Math.max(0, m.getTarget() - runs);
            ballsRemaining = Math.max(0, m.getOversLimit() * 6 - legalBalls);
            rrr = CricketMath.requiredRunRate(m.getTarget(), runs, legalBalls, m.getOversLimit());
        }
        return new MatchSummaryDto(
                m.getId(), m.getName(), m.getTournament(), m.getVenue(),
                m.getTeamA(), m.getTeamACode(), m.getTeamB(), m.getTeamBCode(),
                m.getStatus(), m.getCurrentInnings(), m.getBattingTeam(), m.getBowlingTeam(),
                m.getTarget(), m.getOversLimit(), m.getResultSummary(), m.getMatchNumber(),
                m.getNextSeq(), runs, wickets, legalBalls, CricketMath.formatOvers(legalBalls),
                rr, rrr, runsNeeded, ballsRemaining, m.getStartTime()
        );
    }

    @Transactional(readOnly = true)
    public MatchDetailDto getMatchDetail(String matchId, int onlineFans) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));
        List<Innings> allInnings = inningsRepository.findByMatchIdOrderByInningsNumberAsc(matchId);
        List<InningsScorecardDto> scorecards = new ArrayList<>();
        List<Ball> currentBalls = List.of();
        InningsScorecardDto currentScorecard = null;

        for (Innings inn : allInnings) {
            List<Ball> innBalls = ballRepository.findByMatchIdAndRoundNumberAndInningsOrderBySeqAsc(
                    matchId, match.getCurrentRound(), inn.getInningsNumber());
            InningsScorecardDto sc = scoreboardService.computeInningsScorecard(inn, innBalls);
            scorecards.add(sc);
            if (inn.getInningsNumber() == match.getCurrentInnings()) {
                currentScorecard = sc;
                currentBalls = innBalls;
            }
        }
        if (currentScorecard == null && !scorecards.isEmpty()) {
            currentScorecard = scorecards.get(0);
        }
        if (currentScorecard == null) {
            currentScorecard = scoreboardService.computeInningsScorecard(null, List.of());
        }

        BatterStatDto striker = null;
        BatterStatDto nonStriker = null;
        if (!currentBalls.isEmpty()) {
            Ball last = currentBalls.get(currentBalls.size() - 1);
            striker = currentScorecard.batters().stream()
                    .filter(b -> b.name().equals(last.getBatter()) && !b.out())
                    .findFirst().orElse(null);
            nonStriker = currentScorecard.batters().stream()
                    .filter(b -> b.name().equals(last.getNonStriker()) && !b.out())
                    .findFirst().orElse(null);
        }
        if (striker == null) {
            striker = currentScorecard.batters().stream().filter(b -> !b.out()).findFirst().orElse(null);
        }
        if (nonStriker == null) {
            final String sName = striker != null ? striker.name() : "";
            nonStriker = currentScorecard.batters().stream()
                    .filter(b -> !b.out() && !b.name().equals(sName)).findFirst().orElse(null);
        }

        BowlerStatDto currentBowler = currentScorecard.bowlers().stream()
                .filter(BowlerStatDto::current)
                .findFirst()
                .orElse(currentScorecard.bowlers().isEmpty() ? null : currentScorecard.bowlers().get(currentScorecard.bowlers().size() - 1));

        PartnershipDto partnership = scoreboardService.computeCurrentPartnership(currentBalls);

        int fromIdx = Math.max(0, currentBalls.size() - 12);
        List<BallDto> recentBalls = currentBalls.subList(fromIdx, currentBalls.size()).stream()
                .map(b -> scoreboardService.toBallDto(b, match))
                .toList();

        OverSummaryDto lastOver = currentScorecard.oversSummary().isEmpty()
                ? null : currentScorecard.oversSummary().get(currentScorecard.oversSummary().size() - 1);

        WinProbabilityDto winProb = scoreboardService.computeWinProbability(match, currentScorecard);

        return new MatchDetailDto(
                toSummary(match), currentScorecard, scorecards,
                striker, nonStriker, currentBowler, partnership,
                recentBalls, lastOver, winProb, onlineFans
        );
    }

    @Transactional(readOnly = true)
    public InsightsDto getInsights(String matchId) {
        MatchDetailDto detail = getMatchDetail(matchId, 0);
        InningsScorecardDto sc = detail.currentInnings();

        List<BatterStatDto> topBatters = sc.batters().stream()
                .sorted(Comparator.comparingInt(BatterStatDto::runs).reversed())
                .limit(5).toList();
        List<BowlerStatDto> topBowlers = sc.bowlers().stream()
                .sorted(Comparator.comparingInt(BowlerStatDto::wickets).reversed()
                        .thenComparingDouble(BowlerStatDto::economy))
                .limit(5).toList();

        List<Map<String, Object>> rrTrend = new ArrayList<>();
        int cumRuns = 0;
        for (OverSummaryDto os : sc.oversSummary()) {
            cumRuns += os.runs();
            Map<String, Object> pt = new LinkedHashMap<>();
            pt.put("over", os.overNumber());
            pt.put("overRuns", os.runs());
            pt.put("cumulativeRuns", cumRuns);
            pt.put("runRate", CricketMath.round2(cumRuns / (double) os.overNumber()));
            pt.put("wickets", os.wickets());
            rrTrend.add(pt);
        }

        List<String> highlights = new ArrayList<>();
        if (sc.totalRuns() == 0 && sc.legalBalls() == 0) {
            highlights.add("Match is ready for the first delivery.");
        } else {
            highlights.add(sc.battingTeam() + " stand at " + sc.totalRuns() + "/" + sc.wickets()
                    + " after " + sc.overs() + " overs (RR: " + sc.runRate() + ").");
            if (!topBatters.isEmpty()) {
                BatterStatDto tb = topBatters.get(0);
                highlights.add("Top scorer: " + tb.name() + " with " + tb.runs()
                        + " off " + tb.balls() + " balls (SR " + tb.strikeRate() + ").");
            }
            if (!topBowlers.isEmpty()) {
                BowlerStatDto bw = topBowlers.get(0);
                highlights.add("Lead bowler: " + bw.name() + " with " + bw.wickets()
                        + "/" + bw.runs() + " in " + bw.overs() + " overs (Econ " + bw.economy() + ").");
            }
        }

        String turningPoint = "Not enough overs completed to identify a turning point yet.";
        Optional<OverSummaryDto> biggestOver = sc.oversSummary().stream()
                .max(Comparator.comparingInt(o -> o.runs() + o.wickets() * 8));
        if (biggestOver.isPresent()) {
            OverSummaryDto bo = biggestOver.get();
            turningPoint = "Over " + bo.overNumber() + " (" + bo.bowler() + "): "
                    + bo.runs() + " runs and " + bo.wickets() + " wicket(s).";
        }

        return new InsightsDto(
                matchId, Instant.now().toString(), true,
                detail.match(), detail.winProbability(),
                topBatters, topBowlers, detail.partnership(),
                sc.oversSummary(), rrTrend, highlights, turningPoint,
                "verified-stats-engine"
        );
    }
}
