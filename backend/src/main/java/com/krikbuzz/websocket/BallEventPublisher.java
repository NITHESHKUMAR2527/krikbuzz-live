package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.config.AppProperties;
import com.krikbuzz.dto.AiDtos.CommentaryEventDto;
import com.krikbuzz.dto.ChatDtos.ChatMessageDto;
import com.krikbuzz.dto.MatchDtos.BallDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

/**
 * Publishes real-time match events to local WebSocket subscribers AND optionally
 * to Redis Pub/Sub so horizontally scaled backend instances broadcast identically
 * without duplicating messages on the originating instance.
 */
@Service
public class BallEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(BallEventPublisher.class);

    public static final String INSTANCE_ID = UUID.randomUUID().toString();

    private final MatchWebSocketHandler wsHandler;
    private final ObjectMapper objectMapper;
    private final AppProperties properties;
    private final StringRedisTemplate redisTemplate;

    public BallEventPublisher(MatchWebSocketHandler wsHandler,
                              ObjectMapper objectMapper,
                              AppProperties properties,
                              @Autowired(required = false) StringRedisTemplate redisTemplate) {
        this.wsHandler = wsHandler;
        this.objectMapper = objectMapper;
        this.properties = properties;
        this.redisTemplate = redisTemplate;
    }

    public void publishBall(BallDto ball) {
        try {
            String payloadJson = objectMapper.writeValueAsString(ball);
            // Local broadcast immediately for minimal latency
            wsHandler.broadcastBallJson(ball.matchId(), ball.seq(), payloadJson);
            // Cross-instance fan-out via Redis Pub/Sub
            publishToRedis(ball.matchId(), "ball", ball.seq(), payloadJson);
        } catch (Exception e) {
            log.error("Failed publishing ball seq={} for match={}", ball.seq(), ball.matchId(), e);
        }
    }

    public void publishCommentary(CommentaryEventDto evt) {
        try {
            String payloadJson = objectMapper.writeValueAsString(evt);
            wsHandler.broadcastEventJson(evt.matchId(), payloadJson);
            publishToRedis(evt.matchId(), "commentary", evt.seq(), payloadJson);
        } catch (Exception e) {
            log.warn("Failed publishing commentary seq={}: {}", evt.seq(), e.getMessage());
        }
    }

    public void publishChat(ChatMessageDto msg) {
        try {
            String payloadJson = objectMapper.writeValueAsString(msg);
            wsHandler.broadcastEventJson(msg.matchId(), payloadJson);
            publishToRedis(msg.matchId(), "chat", -1, payloadJson);
        } catch (Exception e) {
            log.warn("Failed publishing chat message: {}", e.getMessage());
        }
    }

    public void publishCustomEvent(String matchId, Map<String, Object> event) {
        try {
            String payloadJson = objectMapper.writeValueAsString(event);
            wsHandler.broadcastEventJson(matchId, payloadJson);
            publishToRedis(matchId, String.valueOf(event.getOrDefault("type", "event")), -1, payloadJson);
        } catch (Exception e) {
            log.warn("Failed publishing custom event: {}", e.getMessage());
        }
    }

    private void publishToRedis(String matchId, String eventType, int seq, String payloadJson) {
        if (!properties.getRedis().isEnabled() || redisTemplate == null) {
            return;
        }
        try {
            Map<String, Object> envelope = new LinkedHashMap<>();
            envelope.put("origin", INSTANCE_ID);
            envelope.put("matchId", matchId);
            envelope.put("eventType", eventType);
            envelope.put("seq", seq);
            envelope.put("payload", payloadJson);
            String channel = properties.getRedis().getChannelPrefix() + matchId;
            redisTemplate.convertAndSend(channel, objectMapper.writeValueAsString(envelope));
        } catch (Exception e) {
            log.warn("Redis publish failed for match {}: {}", matchId, e.getMessage());
        }
    }
}
