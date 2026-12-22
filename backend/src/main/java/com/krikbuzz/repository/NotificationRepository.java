package com.krikbuzz.repository;

import com.krikbuzz.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, String> {
    List<Notification> findByUserIdOrderByCreatedAtDesc(String userId);
    boolean existsByUserIdAndEventKey(String userId, String eventKey);
}
