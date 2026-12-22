package com.krikbuzz.prediction;

import com.krikbuzz.dto.PredictionDtos.CreatePredictionRequest;
import com.krikbuzz.dto.PredictionDtos.PredictionDto;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Match;
import com.krikbuzz.entity.Prediction;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.repository.PredictionRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class PredictionService {

    private final PredictionRepository predictionRepository;
    private final MatchRepository matchRepository;
    private final BallRepository ballRepository;

    public PredictionService(PredictionRepository predictionRepository,
                             MatchRepository matchRepository,
                             BallRepository ballRepository) {
        this.predictionRepository = predictionRepository;
        this.matchRepository = matchRepository;
        this.ballRepository = ballRepository;
    }

    @Transactional
    public PredictionDto submitPrediction(String userId, String matchId, CreatePredictionRequest req) {
        if (!PredictionScoring.isValidBucket(req.bucket())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_BUCKET", "Bucket must be one of: 0-5, 6-10, 11+");
        }

        // Lock match row so concurrent submissions cannot bypass the over-lock check
        Match match = matchRepository.findByIdForUpdate(matchId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId));

        if ("COMPLETED".equals(match.getStatus())) {
            throw new ApiException(HttpStatus.CONFLICT, "MATCH_COMPLETED", "Predictions are closed because this match has ended.");
        }

        if (req.innings() < match.getCurrentInnings() || req.innings() > 2) {
            throw new ApiException(HttpStatus.CONFLICT, "INNINGS_CLOSED", "Predictions for innings " + req.innings() + " are closed.");
        }

        if (req.over() > match.getOversLimit()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_OVER", "Over must be within the match limit of " + match.getOversLimit() + ".");
        }

        // Server-side over lock check: over N (1-indexed) starts when any ball exists with overNumber >= N-1 in current round
        int overIndex = req.over() - 1;
        if (ballRepository.hasOverStarted(matchId, match.getCurrentRound(), req.innings(), overIndex)) {
            throw new ApiException(HttpStatus.CONFLICT, "OVER_LOCKED",
                    "Predictions for innings " + req.innings() + ", over " + req.over() + " are locked because the over has already started.");
        }

        if (predictionRepository.existsByUserIdAndMatchIdAndInningsAndOverNumber(userId, matchId, req.innings(), req.over())) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PREDICTION",
                    "You have already submitted a prediction for innings " + req.innings() + ", over " + req.over() + ".");
        }

        Prediction prediction = new Prediction(userId, matchId, req.innings(), req.over(), req.bucket());
        try {
            predictionRepository.saveAndFlush(prediction);
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_PREDICTION",
                    "You have already submitted a prediction for this over.");
        }
        return toDto(prediction);
    }

    @Transactional
    public void lockPredictionsForOver(String matchId, int innings, int overNumber1Indexed) {
        List<Prediction> open = predictionRepository.findByMatchIdAndInningsAndOverNumberAndStatusIn(
                matchId, innings, overNumber1Indexed, List.of("OPEN"));
        for (Prediction p : open) {
            p.setStatus("LOCKED");
        }
        if (!open.isEmpty()) {
            predictionRepository.saveAll(open);
        }
    }

    @Transactional
    public int scoreCompletedOver(String matchId, int innings, int overNumber1Indexed) {
        int round = matchRepository.findById(matchId).map(Match::getCurrentRound).orElse(1);
        int overIndex = overNumber1Indexed - 1;
        List<Ball> overBalls = ballRepository.findByMatchIdAndRoundNumberAndInningsAndOverNumberOrderBySeqAsc(
                matchId, round, innings, overIndex);
        // Sum ALL runs charged to the innings in this over (including wides, no-balls, byes, leg-byes)
        int actualRuns = overBalls.stream().mapToInt(Ball::getTotalRuns).sum();
        String actualBucket = PredictionScoring.bucketForRuns(actualRuns);

        List<Prediction> pending = predictionRepository.findByMatchIdAndInningsAndOverNumberAndStatusIn(
                matchId, innings, overNumber1Indexed, List.of("OPEN", "LOCKED"));

        Instant now = Instant.now();
        for (Prediction p : pending) {
            int pts = PredictionScoring.calculatePoints(p.getBucket(), actualBucket);
            p.setActualRuns(actualRuns);
            p.setActualBucket(actualBucket);
            p.setPoints(pts);
            p.setStatus("SCORED");
            p.setScoredAt(now);
        }
        if (!pending.isEmpty()) {
            predictionRepository.saveAll(pending);
        }
        return pending.size();
    }

    @Transactional(readOnly = true)
    public List<PredictionDto> getUserPredictionsForMatch(String userId, String matchId) {
        return predictionRepository.findByUserIdAndMatchIdOrderByCreatedAtDesc(userId, matchId)
                .stream().map(this::toDto).toList();
    }

    public PredictionDto toDto(Prediction p) {
        return new PredictionDto(
                p.getId(), p.getUserId(), p.getMatchId(), p.getInnings(), p.getOverNumber(),
                p.getBucket(), p.getActualRuns(), p.getActualBucket(), p.getPoints(),
                p.getStatus(), p.getCreatedAt(), p.getScoredAt()
        );
    }
}
