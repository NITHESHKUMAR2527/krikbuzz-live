package com.krikbuzz.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.Instant;
import java.util.List;

public final class PredictionDtos {

    private PredictionDtos() {}

    public record CreatePredictionRequest(
        @NotNull(message = "Innings is required")
        @Min(value = 1, message = "Innings must be at least 1")
        Integer innings,
        @NotNull(message = "Over number is required")
        @Min(value = 1, message = "Over must be at least 1")
        Integer over,
        @NotBlank(message = "Bucket is required")
        @Pattern(regexp = "^(0-5|6-10|11\\+)$", message = "Bucket must be one of: 0-5, 6-10, 11+")
        String bucket
    ) {}

    public record PredictionDto(
        String id,
        String userId,
        String matchId,
        int innings,
        int over,
        String bucket,
        Integer actualRuns,
        String actualBucket,
        int points,
        String status,
        Instant createdAt,
        Instant scoredAt
    ) {}

    public record LeaderboardEntryDto(
        int rank,
        String userId,
        String name,
        int totalPoints,
        int totalPredictions,
        int correctPredictions,
        int adjacentPredictions,
        double accuracyPercent,
        int currentStreak,
        int rankMovement
    ) {}

    public record LeaderboardResponse(
        String scope,
        String matchId,
        List<LeaderboardEntryDto> entries,
        LeaderboardEntryDto currentUser
    ) {}
}
