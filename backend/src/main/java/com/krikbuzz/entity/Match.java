package com.krikbuzz.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "matches")
public class Match {

    @Id
    @Column(length = 64)
    private String id;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 200)
    private String tournament;

    @Column(nullable = false, length = 200)
    private String venue;

    @Column(name = "team_a", nullable = false, length = 120)
    private String teamA;

    @Column(name = "team_a_code", nullable = false, length = 10)
    private String teamACode;

    @Column(name = "team_b", nullable = false, length = 120)
    private String teamB;

    @Column(name = "team_b_code", nullable = false, length = 10)
    private String teamBCode;

    @Column(nullable = false, length = 30)
    private String status; // LIVE, UPCOMING, COMPLETED

    @Column(name = "current_innings", nullable = false)
    private int currentInnings = 1;

    @Column(name = "batting_team", nullable = false, length = 120)
    private String battingTeam;

    @Column(name = "bowling_team", nullable = false, length = 120)
    private String bowlingTeam;

    private Integer target;

    @Column(name = "overs_limit", nullable = false)
    private int oversLimit = 20;

    @Column(name = "result_summary", length = 400)
    private String resultSummary;

    @Column(name = "next_seq", nullable = false)
    private int nextSeq = 0;

    @Column(name = "current_round", nullable = false)
    private int currentRound = 1;

    @Column(name = "match_number", length = 50)
    private String matchNumber;

    @Column(name = "start_time")
    private Instant startTime;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public Match() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getTournament() { return tournament; }
    public void setTournament(String tournament) { this.tournament = tournament; }
    public String getVenue() { return venue; }
    public void setVenue(String venue) { this.venue = venue; }
    public String getTeamA() { return teamA; }
    public void setTeamA(String teamA) { this.teamA = teamA; }
    public String getTeamACode() { return teamACode; }
    public void setTeamACode(String teamACode) { this.teamACode = teamACode; }
    public String getTeamB() { return teamB; }
    public void setTeamB(String teamB) { this.teamB = teamB; }
    public String getTeamBCode() { return teamBCode; }
    public void setTeamBCode(String teamBCode) { this.teamBCode = teamBCode; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getCurrentInnings() { return currentInnings; }
    public void setCurrentInnings(int currentInnings) { this.currentInnings = currentInnings; }
    public String getBattingTeam() { return battingTeam; }
    public void setBattingTeam(String battingTeam) { this.battingTeam = battingTeam; }
    public String getBowlingTeam() { return bowlingTeam; }
    public void setBowlingTeam(String bowlingTeam) { this.bowlingTeam = bowlingTeam; }
    public Integer getTarget() { return target; }
    public void setTarget(Integer target) { this.target = target; }
    public int getOversLimit() { return oversLimit; }
    public void setOversLimit(int oversLimit) { this.oversLimit = oversLimit; }
    public String getResultSummary() { return resultSummary; }
    public void setResultSummary(String resultSummary) { this.resultSummary = resultSummary; }
    public int getNextSeq() { return nextSeq; }
    public void setNextSeq(int nextSeq) { this.nextSeq = nextSeq; }
    public int getCurrentRound() { return currentRound; }
    public void setCurrentRound(int currentRound) { this.currentRound = currentRound; }
    public String getMatchNumber() { return matchNumber; }
    public void setMatchNumber(String matchNumber) { this.matchNumber = matchNumber; }
    public Instant getStartTime() { return startTime; }
    public void setStartTime(Instant startTime) { this.startTime = startTime; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
