package com.krikbuzz.repository;

import com.krikbuzz.entity.Prediction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface PredictionRepository extends JpaRepository<Prediction, String> {
    Optional<Prediction> findByUserIdAndMatchIdAndInningsAndOverNumber(String userId, String matchId, int innings, int overNumber);
    boolean existsByUserIdAndMatchIdAndInningsAndOverNumber(String userId, String matchId, int innings, int overNumber);
    List<Prediction> findByMatchIdAndInningsAndOverNumberAndStatusIn(String matchId, int innings, int overNumber, List<String> statuses);
    List<Prediction> findByMatchId(String matchId);
    List<Prediction> findByUserIdAndMatchIdOrderByCreatedAtDesc(String userId, String matchId);
    List<Prediction> findByUserIdOrderByCreatedAtDesc(String userId);
    List<Prediction> findByCreatedAtGreaterThanEqual(Instant since);
}
