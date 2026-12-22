package com.krikbuzz.repository;

import com.krikbuzz.entity.Ball;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface BallRepository extends JpaRepository<Ball, String> {
    List<Ball> findByMatchIdAndSeqGreaterThanOrderBySeqAsc(String matchId, int since);
    List<Ball> findByMatchIdOrderBySeqAsc(String matchId);
    List<Ball> findByMatchIdAndInningsOrderBySeqAsc(String matchId, int innings);
    List<Ball> findByMatchIdAndRoundNumberAndInningsOrderBySeqAsc(String matchId, int roundNumber, int innings);
    List<Ball> findByMatchIdAndInningsAndOverNumberOrderBySeqAsc(String matchId, int innings, int overNumber);
    List<Ball> findByMatchIdAndRoundNumberAndInningsAndOverNumberOrderBySeqAsc(String matchId, int roundNumber, int innings, int overNumber);
    Optional<Ball> findTopByMatchIdOrderBySeqDesc(String matchId);

    @Query("SELECT COUNT(b) > 0 FROM Ball b WHERE b.matchId = :matchId AND b.roundNumber = :roundNumber AND b.innings = :innings AND b.overNumber >= :overIndex")
    boolean hasOverStarted(@Param("matchId") String matchId,
                           @Param("roundNumber") int roundNumber,
                           @Param("innings") int innings,
                           @Param("overIndex") int overIndex);

    @Query("SELECT COALESCE(MAX(b.seq), 0) FROM Ball b WHERE b.matchId = :matchId")
    int findMaxSeq(@Param("matchId") String matchId);
}
