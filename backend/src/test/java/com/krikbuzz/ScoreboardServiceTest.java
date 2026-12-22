package com.krikbuzz;

import com.krikbuzz.dto.MatchDtos.InningsScorecardDto;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.service.ScoreboardService;
import com.krikbuzz.util.CricketMath;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ScoreboardServiceTest {

    private final ScoreboardService service = new ScoreboardService();

    private Ball makeBall(int seq, int over, int ballNum, String batter, String nonStriker, String bowler,
                          int runsOffBat, int extras, String extraType, boolean isLegal,
                          boolean isWicket, String wicketType, String dismissed) {
        Ball b = new Ball();
        b.setMatchId("demo");
        b.setInnings(1);
        b.setSeq(seq);
        b.setOverNumber(over);
        b.setBallNumber(ballNum);
        b.setBatter(batter);
        b.setNonStriker(nonStriker);
        b.setBowler(bowler);
        b.setRunsOffBat(runsOffBat);
        b.setExtras(extras);
        b.setTotalRuns(runsOffBat + extras);
        b.setExtraType(extraType);
        b.setLegal(isLegal);
        b.setWicket(isWicket);
        b.setWicketType(wicketType);
        b.setDismissedBatter(dismissed);
        b.setEventTag(isWicket ? "WICKET" : (extraType != null ? extraType : String.valueOf(runsOffBat)));
        return b;
    }

    @Test
    void calculatesLegalBallsExtrasWidesNoBallsAndByesAccurately() {
        Innings inn = new Innings("demo", 1, "India", "Australia", "IN_PROGRESS");
        List<Ball> balls = List.of(
            // Legal ball 1: FOUR
            makeBall(1, 0, 1, "Rohit", "Gill", "Starc", 4, 0, null, true, false, null, null),
            // Illegal: WIDE (1 extra, NOT legal, NOT faced by batter, charged to bowler)
            makeBall(2, 0, 1, "Rohit", "Gill", "Starc", 0, 1, "WIDE", false, false, null, null),
            // Illegal: NO_BALL + 2 off bat (3 total, NOT legal, faced by batter, charged to bowler)
            makeBall(3, 0, 1, "Rohit", "Gill", "Starc", 2, 1, "NO_BALL", false, false, null, null),
            // Legal ball 2: 2 BYES (NOT charged to bowler)
            makeBall(4, 0, 2, "Rohit", "Gill", "Starc", 0, 2, "BYE", true, false, null, null),
            // Legal ball 3: SIX
            makeBall(5, 0, 3, "Rohit", "Gill", "Starc", 6, 0, null, true, false, null, null),
            // Legal ball 4: RUN OUT (wicket credited to team, NOT to bowler)
            makeBall(6, 0, 4, "Gill", "Rohit", "Starc", 0, 0, null, true, true, "RUN_OUT", "Gill"),
            // Legal ball 5: BOWLED (wicket credited to bowler)
            makeBall(7, 0, 5, "Kohli", "Rohit", "Starc", 0, 0, null, true, true, "BOWLED", "Kohli"),
            // Legal ball 6: 1 LEG_BYE (NOT charged to bowler)
            makeBall(8, 0, 6, "SKY", "Rohit", "Starc", 0, 1, "LEG_BYE", true, false, null, null)
        );

        InningsScorecardDto sc = service.computeInningsScorecard(inn, balls);

        assertEquals(17, sc.totalRuns(), "4 + 1 + 3 + 2 + 6 + 0 + 0 + 1 = 17");
        assertEquals(5, sc.extras(), "1(wd) + 1(nb) + 2(b) + 1(lb) = 5");
        assertEquals(6, sc.legalBalls(), "Wide and No-ball must NOT count as legal balls");
        assertEquals("1.0", sc.overs());
        assertEquals(2, sc.wickets());
        assertEquals(2, sc.fallOfWickets().size());

        // Bowler Starc: charged 4 + 1(wd) + 3(nb) + 6 = 14 (byes & leg-byes excluded!), 1 wicket (run-out excluded!)
        var starc = sc.bowlers().get(0);
        assertEquals(14, starc.runs());
        assertEquals(1, starc.wickets());
        assertEquals("1.0", starc.overs());
        assertEquals(14.0, starc.economy());

        // Batter Rohit: 4 + 2 + 6 = 12 runs, 4 balls faced (wide excluded, no-ball included!)
        var rohit = sc.batters().stream().filter(b -> b.name().equals("Rohit")).findFirst().orElseThrow();
        assertEquals(12, rohit.runs());
        assertEquals(4, rohit.balls());
        assertEquals(1, rohit.fours());
        assertEquals(1, rohit.sixes());
        assertEquals(300.0, rohit.strikeRate());
    }

    @Test
    void formatsOversAndRunRateCorrectly() {
        assertEquals("0.0", CricketMath.formatOvers(0));
        assertEquals("0.5", CricketMath.formatOvers(5));
        assertEquals("1.0", CricketMath.formatOvers(6));
        assertEquals("3.2", CricketMath.formatOvers(20));
        assertEquals(9.0, CricketMath.runRate(18, 12));
        assertEquals(12.0, CricketMath.requiredRunRate(100, 80, 110, 20));
    }
}
