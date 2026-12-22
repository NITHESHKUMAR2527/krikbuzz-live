package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "prediction" + "s", uniqueConstraints = {
    @UniqueConstraint(name = "uq_prediction_user_match_innings_over", columnNames = {"user_id", "match_id", "innings", "over_number"})
})
public class Prediction {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(nullable = false)
    private int innings;

    @Column(name = "over_number", nullable = false)
    private int overNumber; // 1-indexed over number as submitted by user (1..20)

    @Column(nullable = false, length = 10)
    private String bucket; // "0-5", "6-10", "11+"

    @Column(name = "actual_runs")
    private Integer actualRuns;

    @Column(name = "actual_bucket", length = 10)
    private String actualBucket;

    @Column(nullable = false)
    private int points = 0;

    @Column(nullable = false, length = 24)
    private String status = "OPEN"; // OPEN, LOCKED, SCORED

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "scored_at")
    private Instant scoredAt;

    public Prediction() {
        this.id = UUID.randomUUID().toString();
        this.createdAt = Instant.now();
    }

    public Prediction(String userId, String matchId, int innings, int overNumber, String bucket) {
        this();
        this.userId = userId;
        this.matchId = matchId;
        this.innings = innings;
        this.overNumber = overNumber;
        this.bucket = bucket;
        this.status = "OPEN";
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getInnings() { return innings; }
    public void setInnings(int innings) { this.innings = innings; }
    public int getOverNumber() { return overNumber; }
    public void setOverNumber(int overNumber) { this.overNumber = overNumber; }
    public String getBucket() { return bucket; }
    public void setBucket(String bucket) { this.bucket = bucket; }
    public Integer getActualRuns() { return actualRuns; }
    public void setActualRuns(Integer actualRuns) { this.actualRuns = actualRuns; }
    public String getActualBucket() { return actualBucket; }
    public void setActualBucket(String actualBucket) { this.actualBucket = actualBucket; }
    public int getPoints() { return points; }
    public void setPoints(int points) { this.points = points; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getScoredAt() { return scoredAt; }
    public void setScoredAt(Instant scoredAt) { this.scoredAt = scoredAt; }
}
