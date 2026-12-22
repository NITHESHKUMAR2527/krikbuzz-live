package com.krikbuzz;

import com.krikbuzz.prediction.PredictionScoring;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PredictionScoringTest {

    @Test
    void bucketBoundariesAreExact() {
        assertEquals("0-5", PredictionScoring.bucketForRuns(0));
        assertEquals("0-5", PredictionScoring.bucketForRuns(5));
        assertEquals("6-10", PredictionScoring.bucketForRuns(6));
        assertEquals("6-10", PredictionScoring.bucketForRuns(10));
        assertEquals("11+", PredictionScoring.bucketForRuns(11));
        assertEquals("11+", PredictionScoring.bucketForRuns(36));
    }

    @Test
    void exactAdjacentAndFarPointsCalculatedCorrectly() {
        // Exact -> 10
        assertEquals(10, PredictionScoring.calculatePoints("0-5", "0-5"));
        assertEquals(10, PredictionScoring.calculatePoints("6-10", "6-10"));
        assertEquals(10, PredictionScoring.calculatePoints("11+", "11+"));

        // Adjacent -> 3
        assertEquals(3, PredictionScoring.calculatePoints("0-5", "6-10"));
        assertEquals(3, PredictionScoring.calculatePoints("6-10", "0-5"));
        assertEquals(3, PredictionScoring.calculatePoints("6-10", "11+"));
        assertEquals(3, PredictionScoring.calculatePoints("11+", "6-10"));

        // Far -> 0
        assertEquals(0, PredictionScoring.calculatePoints("0-5", "11+"));
        assertEquals(0, PredictionScoring.calculatePoints("11+", "0-5"));
    }

    @Test
    void validatesAllowedBuckets() {
        assertTrue(PredictionScoring.isValidBucket("0-5"));
        assertTrue(PredictionScoring.isValidBucket("6-10"));
        assertTrue(PredictionScoring.isValidBucket("11+"));
        assertFalse(PredictionScoring.isValidBucket("12-15"));
        assertFalse(PredictionScoring.isValidBucket(""));
        assertFalse(PredictionScoring.isValidBucket(null));
    }
}
