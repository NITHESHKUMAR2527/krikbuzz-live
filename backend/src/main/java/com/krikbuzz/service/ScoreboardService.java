package com.krikbuzz.service;

import com.krikbuzz.dto.MatchDtos.*;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.util.CricketMath;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ScoreboardService {

    public static final List<String> INDIA_BATTERS = List.of(
        "Rohit Sharma", "Shubman Gill", "Virat Kohli", "Suryakumar Yadav",
        "Rishabh Pant", "Hardik Pandya", "Ravindra Jadeja", "Axar Patel",
        "Kuldeep Yadav", "Jasprit Bumrah", "Arshdeep Singh"
    );

    public static final List<String> AUS_BATTERS = List.of(
        "Travis Head", "David Warner", "Mitchell Marsh", "Steve Smith",
        "Glenn Maxwell", "Marcus Stoinis", "Matthew Wade", "Pat Cummins",
        "Mitchell Starc", "Adam Zampa", "Josh Hazlewood"
    );

    public static final List<String> INDIA_BOWLERS = List.of(
        "Jasprit Bumrah", "Arshdeep Singh", "Hardik Pandya", "Kuldeep Yadav", "Axar Patel"
    );

    public static final List<String> AUS_BOWLERS = List.of(
        "Mitchell Starc", "Josh Hazlewood", "Pat Cummins", "Adam Zampa", "Glenn Maxwell"
    );

    public InningsScorecardDto computeInningsScorecard(Innings innings, List<Ball> balls) {
        Map<String, BatterAcc> batterMap = new LinkedHashMap<>();
        Map<String, BowlerAcc> bowlerMap = new LinkedHashMap<>();
        List<FallOfWicketDto> fow = new ArrayList<>();
        Map<Integer, OverAcc> overMap = new TreeMap<>();

        int totalRuns = 0;
        int wickets = 0;
        int legalBalls = 0;
        int extras = 0;
        String lastStriker = null;
        String lastBowler = null;

        for (Ball b : balls) {
            totalRuns += b.getTotalRuns();
            extras += b.getExtras();
            if (b.isLegal()) {
                legalBalls++;
            }

            // Batter accounting
            BatterAcc bat = batterMap.computeIfAbsent(b.getBatter(), BatterAcc::new);
            batterMap.computeIfAbsent(b.getNonStriker(), BatterAcc::new);
            // Wide does NOT count as a ball faced by the batter; No-ball DOES count as a ball faced
            if (!"WIDE".equals(b.getExtraType())) {
                bat.balls++;
            }
            bat.runs += b.getRunsOffBat();
            if (b.getRunsOffBat() == 4) bat.fours++;
            if (b.getRunsOffBat() == 6) bat.sixes++;

            // Bowler accounting
            BowlerAcc bowl = bowlerMap.computeIfAbsent(b.getBowler(), BowlerAcc::new);
            if (b.isLegal()) {
                bowl.legalBalls++;
            }
            // Byes and leg-byes are NOT charged to bowler
            boolean chargedToBowler = !"BYE".equals(b.getExtraType()) && !"LEG_BYE".equals(b.getExtraType());
            if (chargedToBowler) {
                bowl.runs += b.getTotalRuns();
            }

            // Wicket accounting
            if (b.isWicket()) {
                wickets++;
                String dismissed = (b.getDismissedBatter() != null && !b.getDismissedBatter().isBlank())
                        ? b.getDismissedBatter() : b.getBatter();
                BatterAcc dismissedAcc = batterMap.computeIfAbsent(dismissed, BatterAcc::new);
                dismissedAcc.out = true;
                dismissedAcc.dismissal = formatDismissal(b);
                // Run-outs are NOT credited to the bowler
                if (!"RUN_OUT".equals(b.getWicketType())) {
                    bowl.wickets++;
                }
                fow.add(new FallOfWicketDto(wickets, dismissed, totalRuns, formatBallLabel(b)));
            }

            // Over summary accounting (1-indexed over number for display)
            int displayOver = b.getOverNumber() + 1;
            OverAcc oa = overMap.computeIfAbsent(displayOver, k -> new OverAcc(b.getInnings(), k, b.getBowler()));
            oa.runs += b.getTotalRuns();
            oa.extras += b.getExtras();
            oa.bowler = b.getBowler();
            if (b.isWicket()) oa.wickets++;
            if (chargedToBowler) oa.bowlerRuns += b.getTotalRuns();
            if (b.isLegal()) oa.legalBalls++;
            oa.balls.add(formatShortToken(b));

            lastStriker = b.getBatter();
            lastBowler = b.getBowler();
        }

        // Compute maidens
        for (OverAcc oa : overMap.values()) {
            if (oa.legalBalls == 6 && oa.bowlerRuns == 0) {
                BowlerAcc ba = bowlerMap.get(oa.bowler);
                if (ba != null) ba.maidens++;
            }
        }

        // When no balls exist yet, use stored innings values (for seeded completed matches like nz-pak-2026)
        if (balls.isEmpty() && innings != null) {
            totalRuns = innings.getTotalRuns();
            wickets = innings.getWickets();
            legalBalls = innings.getLegalBalls();
            extras = innings.getExtras();
        }

        final String strikerRef = lastStriker;
        List<BatterStatDto> batterDtos = batterMap.values().stream()
                .map(a -> new BatterStatDto(
                        a.name, a.runs, a.balls, a.fours, a.sixes,
                        CricketMath.strikeRate(a.runs, a.balls),
                        a.out, a.dismissal,
                        !a.out && a.name.equals(strikerRef)
                )).toList();

        final String bowlerRef = lastBowler;
        List<BowlerStatDto> bowlerDtos = bowlerMap.values().stream()
                .map(a -> new BowlerStatDto(
                        a.name, a.legalBalls, CricketMath.formatOvers(a.legalBalls),
                        a.maidens, a.runs, a.wickets,
                        CricketMath.economy(a.runs, a.legalBalls),
                        a.name.equals(bowlerRef)
                )).toList();

        List<OverSummaryDto> overDtos = overMap.values().stream()
                .map(o -> new OverSummaryDto(o.innings, o.overNumber, o.runs, o.wickets, o.extras, o.bowler, o.balls))
                .toList();

        return new InningsScorecardDto(
                innings != null ? innings.getInningsNumber() : 1,
                innings != null ? innings.getBattingTeam() : "",
                innings != null ? innings.getBowlingTeam() : "",
                totalRuns,
                wickets,
                legalBalls,
                CricketMath.formatOvers(legalBalls),
                extras,
                innings != null ? innings.getStatus() : "IN_PROGRESS",
                CricketMath.runRate(totalRuns, legalBalls),
                batterDtos,
                bowlerDtos,
                fow,
                overDtos
        );
    }

    public PartnershipDto computeCurrentPartnership(List<Ball> balls) {
        if (balls.isEmpty()) {
            return new PartnershipDto("—", "—", 0, 0);
        }
        int lastWicketIdx = -1;
        for (int i = balls.size() - 1; i >= 0; i--) {
            if (balls.get(i).isWicket()) {
                lastWicketIdx = i;
                break;
            }
        }
        int runs = 0;
        int legalOrFaced = 0;
        String bA = balls.get(balls.size() - 1).getBatter();
        String bB = balls.get(balls.size() - 1).getNonStriker();
        for (int i = lastWicketIdx + 1; i < balls.size(); i++) {
            Ball b = balls.get(i);
            runs += b.getTotalRuns();
            if (b.isLegal()) legalOrFaced++;
        }
        return new PartnershipDto(bA, bB, runs, legalOrFaced);
    }

    public WinProbabilityDto computeWinProbability(Match match, InningsScorecardDto current) {
        int runs = current.totalRuns();
        int wickets = current.wickets();
        int legalBalls = current.legalBalls();
        int maxBalls = Math.max(6, match.getOversLimit() * 6);
        int wicketsInHand = Math.max(0, 10 - wickets);

        double battingWin;
        String methodology;

        if ("COMPLETED".equals(match.getStatus())) {
            boolean battingWon = match.getTarget() != null && runs >= match.getTarget();
            battingWin = battingWon ? 100.0 : 0.0;
            methodology = "Match completed — final verified outcome.";
        } else if (match.getCurrentInnings() == 2 && match.getTarget() != null) {
            int runsNeeded = Math.max(0, match.getTarget() - runs);
            int ballsLeft = Math.max(0, maxBalls - legalBalls);
            if (runsNeeded == 0) {
                battingWin = 100.0;
            } else if (ballsLeft == 0 || wicketsInHand == 0) {
                battingWin = 0.0;
            } else {
                double rrr = (runsNeeded * 6.0) / ballsLeft;
                double crr = legalBalls > 0 ? (runs * 6.0) / legalBalls : 7.5;
                double pressure = (rrr - crr) * 5.2;
                double wicketBonus = (wicketsInHand - 5) * 4.5;
                battingWin = clamp(52.0 - pressure + wicketBonus, 3.0, 97.0);
            }
            methodology = "Estimate from required run rate, current run rate, balls remaining, and wickets in hand.";
        } else {
            double crr = legalBalls > 0 ? (runs * 6.0) / legalBalls : 8.0;
            double rrComponent = (crr - 8.2) * 5.0;
            double wicketComponent = (wicketsInHand - 6.5) * 4.2;
            battingWin = clamp(50.0 + rrComponent + wicketComponent, 12.0, 88.0);
            methodology = "First-innings logistic estimate from run rate vs T20 par (8.2 rpo) and wickets in hand.";
        }

        double bRounded = CricketMath.round1(battingWin);
        double oRounded = CricketMath.round1(100.0 - bRounded);
        return new WinProbabilityDto(
                match.getBattingTeam(), bRounded,
                match.getBowlingTeam(), oRounded,
                methodology, true
        );
    }

    public BallDto toBallDto(Ball b, Match match) {
        double rr = CricketMath.runRate(b.getScoreRuns(), b.getScoreLegalBalls());
        Double rrr = null;
        Integer runsNeeded = null;
        Integer ballsRemaining = null;
        Integer target = (b.getInnings() == 2) ? match.getTarget() : null;
        if (target != null) {
            runsNeeded = Math.max(0, target - b.getScoreRuns());
            ballsRemaining = Math.max(0, (match.getOversLimit() * 6) - b.getScoreLegalBalls());
            rrr = CricketMath.requiredRunRate(target, b.getScoreRuns(), b.getScoreLegalBalls(), match.getOversLimit());
        }
        return new BallDto(
                b.getId(),
                "ball",
                b.getMatchId(),
                b.getInnings(),
                b.getSeq(),
                b.getOverNumber(),
                b.getBallNumber(),
                formatBallLabel(b),
                b.getBatter(),
                b.getNonStriker(),
                b.getBowler(),
                b.getRunsOffBat(),
                b.getExtras(),
                b.getTotalRuns(),
                b.getExtraType(),
                b.isLegal(),
                b.isWicket(),
                b.getWicketType(),
                b.getDismissedBatter(),
                b.getEventTag(),
                b.getCommentaryStatus(),
                b.getCommentaryText(),
                b.getScoreRuns(),
                b.getScoreWickets(),
                b.getScoreLegalBalls(),
                CricketMath.formatOvers(b.getScoreLegalBalls()),
                rr,
                rrr,
                target,
                runsNeeded,
                ballsRemaining,
                b.getCreatedAt(),
                java.time.Instant.now().toString()
        );
    }

    public String formatBallLabel(Ball b) {
        return b.getOverNumber() + "." + b.getBallNumber();
    }

    public String formatShortToken(Ball b) {
        if (b.isWicket()) return "W";
        if ("WIDE".equals(b.getExtraType())) return b.getTotalRuns() > 1 ? b.getTotalRuns() + "wd" : "wd";
        if ("NO_BALL".equals(b.getExtraType())) return b.getTotalRuns() > 1 ? b.getTotalRuns() + "nb" : "nb";
        if ("BYE".equals(b.getExtraType())) return b.getExtras() + "b";
        if ("LEG_BYE".equals(b.getExtraType())) return b.getExtras() + "lb";
        return String.valueOf(b.getRunsOffBat());
    }

    private String formatDismissal(Ball b) {
        String type = b.getWicketType() != null ? b.getWicketType() : "OUT";
        return switch (type) {
            case "BOWLED" -> "b " + b.getBowler();
            case "LBW" -> "lbw b " + b.getBowler();
            case "CAUGHT" -> "c field b " + b.getBowler();
            case "STUMPED" -> "st wk b " + b.getBowler();
            case "RUN_OUT" -> "run out";
            default -> type.toLowerCase() + " b " + b.getBowler();
        };
    }

    private double clamp(double v, double min, double max) {
        return Math.max(min, Math.min(max, v));
    }

    private static class BatterAcc {
        final String name;
        int runs, balls, fours, sixes;
        boolean out;
        String dismissal;
        BatterAcc(String name) { this.name = name; }
    }

    private static class BowlerAcc {
        final String name;
        int legalBalls, maidens, runs, wickets;
        BowlerAcc(String name) { this.name = name; }
    }

    private static class OverAcc {
        final int innings, overNumber;
        String bowler;
        int runs, wickets, extras, bowlerRuns, legalBalls;
        final List<String> balls = new ArrayList<>();
        OverAcc(int innings, int overNumber, String bowler) {
            this.innings = innings;
            this.overNumber = overNumber;
            this.bowler = bowler;
        }
    }
}
