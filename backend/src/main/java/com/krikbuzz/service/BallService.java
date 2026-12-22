package com.krikbuzz.service;

import com.krikbuzz.dto.MatchDtos.BallDto;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class BallService {

    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final ScoreboardService scoreboardService;

    public BallService(MatchRepository matchRepository,
                       InningsRepository inningsRepository,
                       BallRepository ballRepository,
                       ScoreboardService scoreboardService) {
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.scoreboardService = scoreboardService;
    }

    @Transactional(readOnly = true)
    public List<BallDto> getBallsSince(String matchId, int since) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));
        return ballRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, Math.max(0, since))
                .stream()
                .map(b -> scoreboardService.toBallDto(b, match))
                .toList();
    }

    public record DeliverySpec(
        String batter,
        String nonStriker,
        String bowler,
        int runsOffBat,
        int extras,
        String extraType, // null, WIDE, NO_BALL, BYE, LEG_BYE
        boolean isLegal,
        boolean isWicket,
        String wicketType,
        String dismissedBatter,
        String eventTag
    ) {}

    public record PersistedBallResult(
        Ball ball,
        BallDto ballDto,
        boolean overCompleted,
        int completedOverNumber, // 1-indexed
        boolean inningsEnded,
        boolean matchEnded
    ) {}

    @Transactional
    public PersistedBallResult recordDelivery(String matchId, DeliverySpec spec) {
        // Pessimistic row lock guarantees strictly increasing, collision-free seq across threads/restarts
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));

        int maxExisting = ballRepository.findMaxSeq(matchId);
        int nextSeq = Math.max(match.getNextSeq(), maxExisting) + 1;
        match.setNextSeq(nextSeq);

        int inningsNum = match.getCurrentInnings();
        Innings innings = inningsRepository.findByMatchIdAndInningsNumber(matchId, inningsNum)
                .orElseGet(() -> {
                    Innings created = new Innings(matchId, inningsNum, match.getBattingTeam(), match.getBowlingTeam(), "IN_PROGRESS");
                    return inningsRepository.save(created);
                });

        if ("NOT_STARTED".equals(innings.getStatus())) {
            innings.setStatus("IN_PROGRESS");
        }

        int prevLegal = innings.getLegalBalls();
        int overIndex = prevLegal / 6; // 0-indexed over
        int ballNumber = (prevLegal % 6) + (spec.isLegal() ? 1 : 0);
        if (!spec.isLegal() && ballNumber == 0) {
            ballNumber = 0; // wide/no-ball before first legal ball of the over
        }

        int totalDeliveryRuns = spec.runsOffBat() + spec.extras();
        int newTotalRuns = innings.getTotalRuns() + totalDeliveryRuns;
        int newExtras = innings.getExtras() + spec.extras();
        int newWickets = innings.getWickets() + (spec.isWicket() ? 1 : 0);
        int newLegalBalls = prevLegal + (spec.isLegal() ? 1 : 0);

        innings.setTotalRuns(newTotalRuns);
        innings.setExtras(newExtras);
        innings.setWickets(newWickets);
        innings.setLegalBalls(newLegalBalls);

        Ball ball = new Ball();
        ball.setMatchId(matchId);
        ball.setInnings(inningsNum);
        ball.setSeq(nextSeq);
        ball.setRoundNumber(match.getCurrentRound());
        ball.setOverNumber(overIndex);
        ball.setBallNumber(ballNumber);
        ball.setBatter(spec.batter());
        ball.setNonStriker(spec.nonStriker());
        ball.setBowler(spec.bowler());
        ball.setRunsOffBat(spec.runsOffBat());
        ball.setExtras(spec.extras());
        ball.setTotalRuns(totalDeliveryRuns);
        ball.setExtraType(spec.extraType());
        ball.setLegal(spec.isLegal());
        ball.setWicket(spec.isWicket());
        ball.setWicketType(spec.wicketType());
        ball.setDismissedBatter(spec.dismissedBatter());
        ball.setEventTag(spec.eventTag());
        ball.setCommentaryStatus("PENDING");
        ball.setCommentaryText(null);
        ball.setScoreRuns(newTotalRuns);
        ball.setScoreWickets(newWickets);
        ball.setScoreLegalBalls(newLegalBalls);
        ball.setCreatedAt(Instant.now());

        ballRepository.save(ball);

        boolean overCompleted = spec.isLegal() && (newLegalBalls % 6 == 0);
        int completedOverNumber = overIndex + 1;

        boolean inningsEnded = false;
        boolean matchEnded = false;
        int maxBalls = match.getOversLimit() * 6;

        if (inningsNum == 1 && (newWickets >= 10 || newLegalBalls >= maxBalls)) {
            innings.setStatus("COMPLETED");
            inningsEnded = true;
            match.setTarget(newTotalRuns + 1);
            match.setCurrentInnings(2);
            String oldBat = match.getBattingTeam();
            match.setBattingTeam(match.getBowlingTeam());
            match.setBowlingTeam(oldBat);
            inningsRepository.findByMatchIdAndInningsNumber(matchId, 2).ifPresent(inn2 -> {
                inn2.setStatus("IN_PROGRESS");
                inningsRepository.save(inn2);
            });
        } else if (inningsNum == 2 && match.getTarget() != null &&
                (newTotalRuns >= match.getTarget() || newWickets >= 10 || newLegalBalls >= maxBalls)) {
            innings.setStatus("COMPLETED");
            inningsEnded = true;
            matchEnded = true;
            match.setStatus("COMPLETED");
            if (newTotalRuns >= match.getTarget()) {
                int wicketsLeft = Math.max(0, 10 - newWickets);
                match.setResultSummary(match.getBattingTeam() + " won by " + wicketsLeft + " wickets");
            } else if (newTotalRuns == match.getTarget() - 1) {
                match.setResultSummary("Match tied!");
            } else {
                int margin = (match.getTarget() - 1) - newTotalRuns;
                match.setResultSummary(match.getBowlingTeam() + " won by " + margin + " runs");
            }
        }

        inningsRepository.save(innings);
        matchRepository.save(match);

        BallDto dto = scoreboardService.toBallDto(ball, match);
        return new PersistedBallResult(ball, dto, overCompleted, completedOverNumber, inningsEnded, matchEnded);
    }

    @Transactional
    public void restartDemoInnings(String matchId) {
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found"));
        // Keep nextSeq strictly increasing across continuous demo loops (never reuse sequence numbers!)
        int maxExisting = ballRepository.findMaxSeq(matchId);
        match.setNextSeq(Math.max(match.getNextSeq(), maxExisting));
        match.setCurrentRound(match.getCurrentRound() + 1);
        match.setStatus("LIVE");
        match.setCurrentInnings(1);
        match.setBattingTeam(match.getTeamA());
        match.setBowlingTeam(match.getTeamB());
        match.setTarget(null);
        match.setResultSummary(null);
        matchRepository.save(match);
    }
}
