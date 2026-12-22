package com.krikbuzz.simulator;

import com.krikbuzz.ai.CommentaryService;
import com.krikbuzz.config.AppProperties;
import com.krikbuzz.dto.MatchDtos.BallDto;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.exception.ApiException;
import org.springframework.http.HttpStatus;
import com.krikbuzz.prediction.PredictionService;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.service.BallService;
import com.krikbuzz.service.NotificationService;
import com.krikbuzz.service.ScoreboardService;
import com.krikbuzz.websocket.BallEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Persistent live ball simulator.
 * Runs automatically on startup for match "demo" every ~3 seconds, persists every delivery
 * with strictly increasing sequence numbers, updates predictions/leaderboard, broadcasts via
 * WebSocket (+ optional Redis Pub/Sub), and triggers asynchronous AI commentary.
 */
@Service
public class MatchSimulatorService {

    private static final Logger log = LoggerFactory.getLogger(MatchSimulatorService.class);

    private final AppProperties properties;
    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final BallRepository ballRepository;
    private final BallService ballService;
    private final PredictionService predictionService;
    private final BallEventPublisher eventPublisher;
    private final CommentaryService commentaryService;
    private final NotificationService notificationService;

    public MatchSimulatorService(AppProperties properties,
                                 MatchRepository matchRepository,
                                 InningsRepository inningsRepository,
                                 BallRepository ballRepository,
                                 BallService ballService,
                                 PredictionService predictionService,
                                 BallEventPublisher eventPublisher,
                                 CommentaryService commentaryService,
                                 NotificationService notificationService) {
        this.properties = properties;
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.ballRepository = ballRepository;
        this.ballService = ballService;
        this.predictionService = predictionService;
        this.eventPublisher = eventPublisher;
        this.commentaryService = commentaryService;
        this.notificationService = notificationService;
    }

    @Scheduled(fixedDelayString = "${app.simulator.interval-ms:3000}", initialDelay = 1500)
    public void tickDemoMatch() {
        if (!properties.getSimulator().isEnabled()) {
            return;
        }
        try {
            String demoId = properties.getSimulator().getDemoMatchId();
            Match match = matchRepository.findById(demoId).orElse(null);
            if (match == null) return;

            // Keep demo match running indefinitely: start a fresh demo cycle cleanly while preserving seq monotonicity
            if ("COMPLETED".equals(match.getStatus())) {
                resetInningsForContinuousDemo(demoId, match);
                return;
            }
            simulateNextBall(demoId, "AUTO");
        } catch (Exception e) {
            log.warn("Simulator tick error: {}", e.getMessage());
        }
    }

    public BallDto simulateNextBall(String matchId, String forcedAction) {
        Match match = matchRepository.findById(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));
        if ("COMPLETED".equals(match.getStatus())) {
            if (!properties.getSimulator().getDemoMatchId().equals(matchId)) {
                throw new ApiException(HttpStatus.CONFLICT, "MATCH_COMPLETED", "Cannot simulate deliveries on a completed match.");
            }
            resetInningsForContinuousDemo(matchId, match);
            match = matchRepository.findById(matchId).orElseThrow();
        }

        int inningsNum = match.getCurrentInnings();
        Innings inn = inningsRepository.findByMatchIdAndInningsNumber(matchId, inningsNum).orElse(null);
        List<Ball> innBalls = ballRepository.findByMatchIdAndRoundNumberAndInningsOrderBySeqAsc(
                matchId, match.getCurrentRound(), inningsNum);

        // Lock predictions for the over that is starting right now (before recording ball 1)
        int currentOverNumber = ((inn != null ? inn.getLegalBalls() : 0) / 6) + 1;
        predictionService.lockPredictionsForOver(matchId, inningsNum, currentOverNumber);

        BallService.DeliverySpec spec = buildNextDelivery(match, innBalls, forcedAction);
        BallService.PersistedBallResult result = ballService.recordDelivery(matchId, spec);

        // If the over just finished OR innings ended mid-over (all out / target chased), score immediately from DB
        if (result.overCompleted() || result.inningsEnded()) {
            int scored = predictionService.scoreCompletedOver(matchId, result.ball().getInnings(), result.completedOverNumber());
            if (scored > 0) {
                eventPublisher.publishCustomEvent(matchId, Map.of(
                        "type", "leaderboard_updated",
                        "matchId", matchId,
                        "innings", result.ball().getInnings(),
                        "over", result.completedOverNumber()
                ));
            }
        }

        // CRITICAL: Broadcast the live ball IMMEDIATELY before any AI call
        eventPublisher.publishBall(result.ballDto());

        // Async AI commentary (NEVER blocks the live feed)
        commentaryService.generateAndPublishAsync(result.ball());

        // Wicket notifications (deduplicated per user + event key)
        if (result.ball().isWicket()) {
            notificationService.notifyWicket(result.ball());
        }

        if (result.inningsEnded()) {
            eventPublisher.publishCustomEvent(matchId, Map.of(
                    "type", "innings_ended",
                    "matchId", matchId,
                    "innings", result.ball().getInnings(),
                    "score", result.ball().getScoreRuns() + "/" + result.ball().getScoreWickets()
            ));
        }

        return result.ballDto();
    }

    private void resetInningsForContinuousDemo(String matchId, Match match) {
        log.info("Continuous demo match {} completed — resetting innings scores while keeping strictly increasing seq.", matchId);
        // Archive/clear only current innings state for fresh chase? Better: keep balls table untouched for seq history,
        // just reset innings counters for continuous demo loop only if desired.
        // Actually: to keep scoreboard consistent with persisted balls, remove old demo balls? NO — never reuse seq!
        // Instead, reset innings totals & mark match LIVE with nextSeq preserved.
        List<Innings> list = inningsRepository.findByMatchIdOrderByInningsNumberAsc(matchId);
        for (Innings inn : list) {
            inn.setTotalRuns(0);
            inn.setWickets(0);
            inn.setLegalBalls(0);
            inn.setExtras(0);
            inn.setStatus(inn.getInningsNumber() == 1 ? "IN_PROGRESS" : "NOT_STARTED");
            inningsRepository.save(inn);
        }
        ballService.restartDemoInnings(matchId);
    }

    private BallService.DeliverySpec buildNextDelivery(Match match, List<Ball> innBalls, String forcedAction) {
        boolean isTeamABatting = match.getBattingTeam().equals(match.getTeamA());
        List<String> batters = isTeamABatting ? ScoreboardService.INDIA_BATTERS : ScoreboardService.AUS_BATTERS;
        List<String> bowlers = isTeamABatting ? ScoreboardService.AUS_BOWLERS : ScoreboardService.INDIA_BOWLERS;

        // Reconstruct current striker, non-striker, and next batter index from persisted innings balls
        Set<String> dismissed = new HashSet<>();
        String striker = batters.get(0);
        String nonStriker = batters.get(1);
        int nextBatterIdx = 2;
        int prevOver = 0;

        if (!innBalls.isEmpty()) {
            for (Ball b : innBalls) {
                if (b.isWicket()) {
                    String outName = b.getDismissedBatter() != null ? b.getDismissedBatter() : b.getBatter();
                    dismissed.add(outName);
                }
            }
            Ball last = innBalls.get(innBalls.size() - 1);
            striker = last.getBatter();
            nonStriker = last.getNonStriker();
            prevOver = last.getOverNumber();

            // Replace dismissed batter with next available player
            while (nextBatterIdx < batters.size() &&
                    (dismissed.contains(batters.get(nextBatterIdx))
                            || batters.get(nextBatterIdx).equals(striker)
                            || batters.get(nextBatterIdx).equals(nonStriker))) {
                nextBatterIdx++;
            }
            if (last.isWicket() && nextBatterIdx < batters.size()) {
                String outName = last.getDismissedBatter() != null ? last.getDismissedBatter() : last.getBatter();
                if (outName.equals(striker)) {
                    striker = batters.get(nextBatterIdx);
                } else {
                    nonStriker = batters.get(nextBatterIdx);
                }
            } else {
                int crossRuns = last.getRunsOffBat();
                if ("BYE".equals(last.getExtraType()) || "LEG_BYE".equals(last.getExtraType())) {
                    crossRuns += last.getExtras();
                }
                if (crossRuns % 2 == 1) {
                    String tmp = striker;
                    striker = nonStriker;
                    nonStriker = tmp;
                }
            }

            // Rotate strike at end of over
            int legalCount = (int) innBalls.stream().filter(Ball::isLegal).count();
            int curOver = legalCount / 6;
            if (curOver > prevOver && last.isLegal()) {
                String tmp = striker;
                striker = nonStriker;
                nonStriker = tmp;
            }
        }

        int legalCount = (int) innBalls.stream().filter(Ball::isLegal).count();
        int overIndex = legalCount / 6;
        String bowler = bowlers.get(overIndex % bowlers.size());

        if (forcedAction != null) {
            String act = forcedAction.toUpperCase(Locale.ROOT);
            switch (act) {
                case "WICKET":
                    return new BallService.DeliverySpec(striker, nonStriker, bowler, 0, 0, null, true, true, "CAUGHT", striker, "WICKET");
                case "SIX":
                    return new BallService.DeliverySpec(striker, nonStriker, bowler, 6, 0, null, true, false, null, null, "SIX");
                case "FOUR":
                    return new BallService.DeliverySpec(striker, nonStriker, bowler, 4, 0, null, true, false, null, null, "FOUR");
                case "WIDE":
                    return new BallService.DeliverySpec(striker, nonStriker, bowler, 0, 1, "WIDE", false, false, null, null, "WIDE");
                case "NO_BALL":
                    return new BallService.DeliverySpec(striker, nonStriker, bowler, 1, 1, "NO_BALL", false, false, null, null, "NO_BALL");
                default:
                    break;
            }
        }

        // Realistic T20 probability distribution
        int roll = ThreadLocalRandom.current().nextInt(100);
        if (roll < 26) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 0, 0, null, true, false, null, null, "DOT");
        } else if (roll < 58) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 1, 0, null, true, false, null, null, "SINGLE");
        } else if (roll < 69) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 2, 0, null, true, false, null, null, "TWO");
        } else if (roll < 71) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 3, 0, null, true, false, null, null, "THREE");
        } else if (roll < 83) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 4, 0, null, true, false, null, null, "FOUR");
        } else if (roll < 89) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 6, 0, null, true, false, null, null, "SIX");
        } else if (roll < 93) {
            String[] wTypes = {"BOWLED", "CAUGHT", "LBW", "CAUGHT", "RUN_OUT"};
            String wt = wTypes[ThreadLocalRandom.current().nextInt(wTypes.length)];
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 0, 0, null, true, true, wt, striker, "WICKET");
        } else if (roll < 96) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 0, 1, "WIDE", false, false, null, null, "WIDE");
        } else if (roll < 98) {
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 0, 1, "NO_BALL", false, false, null, null, "NO_BALL");
        } else {
            String et = ThreadLocalRandom.current().nextBoolean() ? "LEG_BYE" : "BYE";
            return new BallService.DeliverySpec(striker, nonStriker, bowler, 0, 1, et, true, false, null, null, et);
        }
    }
}
