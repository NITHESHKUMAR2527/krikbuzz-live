package com.krikbuzz.repository;

import com.krikbuzz.entity.PushSubscription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PushSubscriptionRepository extends JpaRepository<PushSubscription, String> {
    Optional<PushSubscription> findByUserIdAndMatchId(String userId, String matchId);
    List<PushSubscription> findByMatchIdAndWicketsEnabledTrue(String matchId);
}
