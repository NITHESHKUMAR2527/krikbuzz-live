package com.krikbuzz.ai;

import com.krikbuzz.dto.AiDtos.CommentaryEventDto;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Commentary;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.CommentaryRepository;
import com.krikbuzz.websocket.BallEventPublisher;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class CommentaryService {

    private static final Logger log = LoggerFactory.getLogger(CommentaryService.class);

    private final CommentaryRepository commentaryRepository;
    private final BallRepository ballRepository;
    private final GeminiClient geminiClient;
    private final BallEventPublisher eventPublisher;

    public CommentaryService(CommentaryRepository commentaryRepository,
                             BallRepository ballRepository,
                             GeminiClient geminiClient,
                             BallEventPublisher eventPublisher) {
        this.commentaryRepository = commentaryRepository;
        this.ballRepository = ballRepository;
        this.geminiClient = geminiClient;
        this.eventPublisher = eventPublisher;
    }

    /**
     * Generates and persists short, factual ball commentary asynchronously.
     * NEVER blocks the live WebSocket ball broadcast.
     */
    @Async("aiExecutor")
    @Transactional
    public void generateAndPublishAsync(Ball ball) {
        try {
            if (commentaryRepository.existsByBallId(ball.getId())) {
                return;
            }

            String text = null;
            String source = "rule-engine";
            String status = "FALLBACK";

            if (geminiClient.isAvailable()) {
                String system = """
                    You are an energetic live T20 cricket commentator.
                    Write EXACTLY ONE short vivid sentence (under 22 words) describing ONLY the supplied delivery facts.
                    Never invent extra events, field positions, or player statistics not given.
                    """;
                String facts = String.format(
                        "Over %d.%d | Bowler: %s | Batter: %s | Event: %s | Runs off bat: %d | Extras: %d (%s) | Wicket: %s (%s) | Score: %d/%d",
                        ball.getOverNumber(), ball.getBallNumber(),
                        ball.getBowler(), ball.getBatter(), ball.getEventTag(),
                        ball.getRunsOffBat(), ball.getExtras(),
                        ball.getExtraType() != null ? ball.getExtraType() : "none",
                        ball.isWicket(), ball.getWicketType() != null ? ball.getWicketType() : "none",
                        ball.getScoreRuns(), ball.getScoreWickets()
                );
                Optional<String> ai = geminiClient.generateText(system, facts, 0.5, 60);
                if (ai.isPresent() && !ai.get().isBlank()) {
                    text = ai.get().replace("\"", "").trim();
                    source = "gemini";
                    status = "READY";
                }
            }

            if (text == null || text.isBlank()) {
                text = generateFactualFallback(ball);
                source = "rule-engine";
                status = "READY";
            }

            Commentary commentary = new Commentary(ball.getId(), ball.getMatchId(), ball.getSeq(), text, status, source);
            commentaryRepository.save(commentary);

            ball.setCommentaryStatus(status);
            ball.setCommentaryText(text);
            ballRepository.save(ball);

            eventPublisher.publishCommentary(new CommentaryEventDto(
                    "commentary", ball.getId(), ball.getMatchId(), ball.getSeq(), text, status, source
            ));
        } catch (Exception e) {
            log.warn("Async commentary generation failed for ball seq={}: {}", ball.getSeq(), e.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<CommentaryEventDto> getCommentaryHistory(String matchId, int limit) {
        return commentaryRepository.findByMatchIdOrderBySeqDesc(matchId).stream()
                .limit(Math.max(1, Math.min(limit, 200)))
                .map(c -> new CommentaryEventDto("commentary", c.getBallId(), c.getMatchId(), c.getSeq(), c.getText(), c.getStatus(), c.getSource()))
                .toList();
    }

    public String generateFactualFallback(Ball b) {
        String batter = b.getBatter();
        String bowler = b.getBowler();
        if (b.isWicket()) {
            String dismissed = b.getDismissedBatter() != null ? b.getDismissedBatter() : batter;
            String wt = b.getWicketType() != null ? b.getWicketType().toLowerCase().replace("_", " ") : "out";
            return String.format("WICKET! %s is dismissed (%s) off %s — score moves to %d/%d.",
                    dismissed, wt, bowler, b.getScoreRuns(), b.getScoreWickets());
        }
        if ("WIDE".equals(b.getExtraType())) {
            return String.format("Wide ball from %s to %s; %d extra run(s) added to the total.",
                    bowler, batter, b.getExtras());
        }
        if ("NO_BALL".equals(b.getExtraType())) {
            return String.format("No-ball by %s! Free hit territory with %d total run(s) off the delivery.",
                    bowler, b.getTotalRuns());
        }
        if ("BYE".equals(b.getExtraType()) || "LEG_BYE".equals(b.getExtraType())) {
            String label = "BYE".equals(b.getExtraType()) ? "bye" : "leg bye";
            return String.format("%d %s taken off %s's delivery to %s.", b.getExtras(), label, bowler, batter);
        }
        return switch (b.getRunsOffBat()) {
            case 0 -> pick(
                    String.format("Dot ball — tight line from %s, %s defends solidly.", bowler, batter),
                    String.format("No run! %s keeps %s quiet on that delivery.", bowler, batter)
            );
            case 1 -> String.format("%s rotates strike with a calm single off %s.", batter, bowler);
            case 2 -> String.format("Well-placed double! %s picks up two runs off %s.", batter, bowler);
            case 3 -> String.format("Hard running between the wickets — %s takes three off %s.", batter, bowler);
            case 4 -> pick(
                    String.format("FOUR! %s finds the gap off %s and sends it racing to the rope.", batter, bowler),
                    String.format("Cracking boundary! %s puts %s away for four runs.", batter, bowler)
            );
            case 6 -> pick(
                    String.format("SIX! Huge hit from %s off %s — sails clean over the ropes!", batter, bowler),
                    String.format("Maximum! %s launches %s high into the stands for six.", batter, bowler)
            );
            default -> String.format("%d run(s) scored by %s off %s.", b.getRunsOffBat(), batter, bowler);
        };
    }

    private String pick(String a, String b) {
        return ThreadLocalRandom.current().nextBoolean() ? a : b;
    }
}
