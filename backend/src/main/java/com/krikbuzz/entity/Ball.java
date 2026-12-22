package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "balls", uniqueConstraints = {
    @UniqueConstraint(name = "uq_balls_match_seq", columnNames = {"match_id", "seq"})
})
public class Ball {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "match_id", nullable = false, length = 64)
    private String matchId;

    @Column(nullable = false)
    private int innings;

    @Column(nullable = false)
    private int seq;

    @Column(name = "round_number", nullable = false)
    private int roundNumber = 1;

    @Column(name = "over_number", nullable = false)
    private int overNumber; // 0-indexed over (0 = 1st over, or wait: cricket display 0.1..0.6, prediction over = overNumber + 1)

    @Column(name = "ball_number", nullable = false)
    private int ballNumber; // 1..6 for legal balls

    @Column(nullable = false, length = 120)
    private String batter;

    @Column(name = "non_striker", nullable = false, length = 120)
    private String nonStriker;

    @Column(nullable = false, length = 120)
    private String bowler;

    @Column(name = "runs_off_bat", nullable = false)
    private int runsOffBat;

    @Column(nullable = false)
    private int extras;

    @Column(name = "total_runs", nullable = false)
    private int totalRuns;

    @Column(name = "extra_type", length = 20)
    private String extraType; // WIDE, NO_BALL, BYE, LEG_BYE, or null

    @Column(name = "is_legal", nullable = false)
    private boolean isLegal = true;

    @Column(name = "is_wicket", nullable = false)
    private boolean isWicket = false;

    @Column(name = "wicket_type", length = 60)
    private String wicketType;

    @Column(name = "dismissed_batter", length = 120)
    private String dismissedBatter;

    @Column(name = "event_tag", nullable = false, length = 24)
    private String eventTag; // DOT, SINGLE, TWO, THREE, FOUR, SIX, WICKET, WIDE, NO_BALL, BYE, LEG_BYE

    @Column(name = "commentary_status", nullable = false, length = 24)
    private String commentaryStatus = "PENDING"; // PENDING, READY, FALLBACK

    @Column(name = "commentary_text", columnDefinition = "TEXT")
    private String commentaryText;

    @Column(name = "score_runs", nullable = false)
    private int scoreRuns;

    @Column(name = "score_wickets", nullable = false)
    private int scoreWickets;

    @Column(name = "score_legal_balls", nullable = false)
    private int scoreLegalBalls;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public Ball() {
        this.id = UUID.randomUUID().toString();
        this.createdAt = Instant.now();
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getMatchId() { return matchId; }
    public void setMatchId(String matchId) { this.matchId = matchId; }
    public int getInnings() { return innings; }
    public void setInnings(int innings) { this.innings = innings; }
    public int getSeq() { return seq; }
    public void setSeq(int seq) { this.seq = seq; }
    public int getRoundNumber() { return roundNumber; }
    public void setRoundNumber(int roundNumber) { this.roundNumber = roundNumber; }
    public int getOverNumber() { return overNumber; }
    public void setOverNumber(int overNumber) { this.overNumber = overNumber; }
    public int getBallNumber() { return ballNumber; }
    public void setBallNumber(int ballNumber) { this.ballNumber = ballNumber; }
    public String getBatter() { return batter; }
    public void setBatter(String batter) { this.batter = batter; }
    public String getNonStriker() { return nonStriker; }
    public void setNonStriker(String nonStriker) { this.nonStriker = nonStriker; }
    public String getBowler() { return bowler; }
    public void setBowler(String bowler) { this.bowler = bowler; }
    public int getRunsOffBat() { return runsOffBat; }
    public void setRunsOffBat(int runsOffBat) { this.runsOffBat = runsOffBat; }
    public int getExtras() { return extras; }
    public void setExtras(int extras) { this.extras = extras; }
    public int getTotalRuns() { return totalRuns; }
    public void setTotalRuns(int totalRuns) { this.totalRuns = totalRuns; }
    public String getExtraType() { return extraType; }
    public void setExtraType(String extraType) { this.extraType = extraType; }
    public boolean isLegal() { return isLegal; }
    public void setLegal(boolean legal) { isLegal = legal; }
    public boolean isWicket() { return isWicket; }
    public void setWicket(boolean wicket) { isWicket = wicket; }
    public String getWicketType() { return wicketType; }
    public void setWicketType(String wicketType) { this.wicketType = wicketType; }
    public String getDismissedBatter() { return dismissedBatter; }
    public void setDismissedBatter(String dismissedBatter) { this.dismissedBatter = dismissedBatter; }
    public String getEventTag() { return eventTag; }
    public void setEventTag(String eventTag) { this.eventTag = eventTag; }
    public String getCommentaryStatus() { return commentaryStatus; }
    public void setCommentaryStatus(String commentaryStatus) { this.commentaryStatus = commentaryStatus; }
    public String getCommentaryText() { return commentaryText; }
    public void setCommentaryText(String commentaryText) { this.commentaryText = commentaryText; }
    public int getScoreRuns() { return scoreRuns; }
    public void setScoreRuns(int scoreRuns) { this.scoreRuns = scoreRuns; }
    public int getScoreWickets() { return scoreWickets; }
    public void setScoreWickets(int scoreWickets) { this.scoreWickets = scoreWickets; }
    public int getScoreLegalBalls() { return scoreLegalBalls; }
    public void setScoreLegalBalls(int scoreLegalBalls) { this.scoreLegalBalls = scoreLegalBalls; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
