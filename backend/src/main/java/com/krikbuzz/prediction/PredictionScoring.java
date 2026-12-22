package com.krikbuzz.prediction;

import java.util.List;

public final class PredictionScoring {

    public static final List<String> VALID_BUCKETS = List.of("0-5", "6-10", "11+");

    private PredictionScoring() {}

    public static boolean isValidBucket(String bucket) {
        return bucket != null && VALID_BUCKETS.contains(bucket);
    }

    public static String bucketForRuns(int totalRunsInOver) {
        if (totalRunsInOver <= 5) return "0-5";
        if (totalRunsInOver <= 10) return "6-10";
        return "11+";
    }

    public static int bucketIndex(String bucket) {
        return switch (bucket) {
            case "0-5" -> 0;
            case "6-10" -> 1;
            case "11+" -> 2;
            default -> throw new IllegalArgumentException("Invalid bucket: " + bucket);
        };
    }

    /**
     * Exact bucket: 10 points
     * Adjacent bucket: 3 points
     * Otherwise: 0 points
     */
    public static int calculatePoints(String predictedBucket, String actualBucket) {
        int diff = Math.abs(bucketIndex(predictedBucket) - bucketIndex(actualBucket));
        if (diff == 0) return 10;
        if (diff == 1) return 3;
        return 0;
    }
}
