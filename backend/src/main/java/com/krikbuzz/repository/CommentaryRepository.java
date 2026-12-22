package com.krikbuzz.repository;

import com.krikbuzz.entity.Commentary;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CommentaryRepository extends JpaRepository<Commentary, String> {
    Optional<Commentary> findByBallId(String ballId);
    boolean existsByBallId(String ballId);
    List<Commentary> findByMatchIdOrderBySeqDesc(String matchId);
}
