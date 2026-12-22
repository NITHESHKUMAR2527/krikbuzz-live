package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "push_subscriptions", uniqueConstraints = {
    @UniqueConstraint(name = "uq_push_user_match", columnNames = {"user_id", "match_id"})
})
public class PushSubscription {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "user_id", nullable = false, length = 36)
    private String userId;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(length = 1000)
    private String endpoint;

    @Column(length = 500)
    private String p256dh;

    @Column(name = "auth_key", length = 500)
    private String authKey;

    @Column(name = "wickets_enabled", nullable = false)
    private boolean wicketsEnabled = true;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public PushSubscription() {}

    public PushSubscription(String userId, String matchId, String endpoint, String p256dh, String authKey, boolean wicketsEnabled) {
        this.id = UUID.randomUUID().toString();
        this.userId = userId;
        this.matchId = matchId;
        this.endpoint = endpoint;
        this.p256dh = p256dh;
        this.authKey = authKey;
        this.wicketsEnabled = wicketsEnabled;
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public String getEndpoint() { return endpoint; }
    public void setEndpoint(String endpoint) { this.endpoint = endpoint; }
    public String getP256dh() { return p256dh; }
    public void setP256dh(String p256dh) { this.p256dh = p256dh; }
    public String getAuthKey() { return authKey; }
    public void setAuthKey(String authKey) { this.authKey = authKey; }
    public boolean isWicketsEnabled() { return wicketsEnabled; }
    public void setWicketsEnabled(boolean wicketsEnabled) { this.wicketsEnabled = wicketsEnabled; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
