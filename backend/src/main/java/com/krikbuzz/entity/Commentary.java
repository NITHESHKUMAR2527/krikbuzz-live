package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "commentary")
public class Commentary {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "ball_id", nullable = false, unique = true, length = 36)
    private String ballId;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(nullable = false)
    private int seq;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String text;

    @Column(nullable = false, length = 24)
    private String status; // READY, FALLBACK

    @Column(nullable = false, length = 32)
    private String source; // gemini, rule-engine

    @Column(name = "generated_at", nullable = false)
    private Instant generatedAt;

    public Commentary() {}

    public Commentary(String ballId, String matchId, int seq, String text, String status, String source) {
        this.id = UUID.randomUUID().toString();
        this.ballId = ballId;
        this.matchId = matchId;
        this.seq = seq;
        this.text = text;
        this.status = status;
        this.source = source;
        this.generatedAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getBallId() { return ballId; }
    public void setBallId(String ballId) { this.ballId = ballId; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getSeq() { return seq; }
    public void setSeq(int seq) { this.seq = seq; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public Instant getGeneratedAt() { return generatedAt; }
    public void setGeneratedAt(Instant generatedAt) { this.generatedAt = generatedAt; }
}
