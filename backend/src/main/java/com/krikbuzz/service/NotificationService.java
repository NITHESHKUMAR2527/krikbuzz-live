package com.krikbuzz.service;

import com.krikbuzz.dto.AiDtos.NotificationDto;
import com.krikbuzz.dto.AiDtos.PushSubscribeRequest;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Notification;
import com.krikbuzz.entity.PushSubscription;
import com.krikbuzz.repository.NotificationRepository;
import com.krikbuzz.repository.PushSubscriptionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final PushSubscriptionRepository pushSubscriptionRepository;

    public NotificationService(NotificationRepository notificationRepository,
                                 PushSubscriptionRepository pushSubscriptionRepository) {
        this.notificationRepository = notificationRepository;
        this.pushSubscriptionRepository = pushSubscriptionRepository;
    }

    @Transactional
    public void subscribe(String userId, PushSubscribeRequest req) {
        String matchId = (req.matchId() == null || req.matchId().isBlank()) ? "demo" : req.matchId();
        boolean wickets = req.wicketsEnabled() == null || req.wicketsEnabled();
        PushSubscription sub = pushSubscriptionRepository.findByUserIdAndMatchId(userId, matchId)
                .orElseGet(() -> new PushSubscription(userId, matchId, req.endpoint(), req.p256dh(), req.auth(), wickets));
        sub.setEndpoint(req.endpoint());
        sub.setP256dh(req.p256dh());
        sub.setAuthKey(req.auth());
        sub.setWicketsEnabled(wickets);
        pushSubscriptionRepository.save(sub);
    }

    @Transactional
    public void notifyWicket(Ball ball) {
        if (!ball.isWicket()) return;
        List<PushSubscription> subs = pushSubscriptionRepository.findByMatchIdAndWicketsEnabledTrue(ball.getMatchId());
        String eventKey = "wicket:" + ball.getMatchId() + ":" + ball.getSeq();
        String dismissed = ball.getDismissedBatter() != null ? ball.getDismissedBatter() : ball.getBatter();
        String msg = "WICKET! " + dismissed + " out (" + (ball.getWicketType() != null ? ball.getWicketType() : "OUT")
                + ") — Score: " + ball.getScoreRuns() + "/" + ball.getScoreWickets()
                + " (" + ball.getOverNumber() + "." + ball.getBallNumber() + ")";

        for (PushSubscription sub : subs) {
            if (!notificationRepository.existsByUserIdAndEventKey(sub.getUserId(), eventKey)) {
                notificationRepository.save(new Notification(sub.getUserId(), ball.getMatchId(), eventKey, "WICKET", msg));
            }
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getUserNotifications(String userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(n -> new NotificationDto(n.getId(), n.getMatchId(), n.getType(), n.getMessage(), n.isRead(), n.getCreatedAt().toString()))
                .toList();
    }

    @Transactional
    public void markRead(String userId, String notificationId) {
        notificationRepository.findById(notificationId).ifPresent(n -> {
            if (userId.equals(n.getUserId())) {
                n.setRead(true);
                notificationRepository.save(n);
            }
        });
    }
}
