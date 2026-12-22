package com.krikbuzz.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class CricketMath {

    private CricketMath() {}

    public static String formatOvers(int legalBalls) {
        int completed = Math.max(0, legalBalls) / 6;
        int balls = Math.max(0, legalBalls) % 6;
        return completed + "." + balls;
    }

    public static double runRate(int totalRuns, int legalBalls) {
        if (legalBalls <= 0) return 0.0;
        double rr = (totalRuns * 6.0) / legalBalls;
        return round2(rr);
    }

    public static double requiredRunRate(int target, int currentRuns, int legalBalls, int oversLimit) {
        int remainingRuns = Math.max(0, target - currentRuns);
        int remainingBalls = Math.max(0, (oversLimit * 6) - legalBalls);
        if (remainingRuns == 0) return 0.0;
        if (remainingBalls == 0) return round2(remainingRuns * 6.0);
        return round2((remainingRuns * 6.0) / remainingBalls);
    }

    public static double strikeRate(int runs, int ballsFaced) {
        if (ballsFaced <= 0) return 0.0;
        return round1((runs * 100.0) / ballsFaced);
    }

    public static double economy(int runsConceded, int legalBallsBowled) {
        if (legalBallsBowled <= 0) return 0.0;
        return round2((runsConceded * 6.0) / legalBallsBowled);
    }

    public static double round1(double v) {
        return BigDecimal.valueOf(v).setScale(1, RoundingMode.HALF_UP).doubleValue();
    }

    public static double round2(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }
}
