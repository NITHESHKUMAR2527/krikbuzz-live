package com.krikbuzz.repository;

import com.krikbuzz.entity.Innings;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface InningsRepository extends JpaRepository<Innings, String> {
    Optional<Innings> findByMatchIdAndInningsNumber(String matchId, int inningsNumber);
    List<Innings> findByMatchIdOrderByInningsNumberAsc(String matchId);
}
