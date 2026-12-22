package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

@Component
@ConditionalOnProperty(name = "app.redis.enabled", havingValue = "true")
public class RedisBallSubscriber implements MessageListener {

    private static final Logger log = LoggerFactory.getLogger(RedisBallSubscriber.class);

    private final MatchWebSocketHandler wsHandler;
    private final ObjectMapper objectMapper;

    public RedisBallSubscriber(MatchWebSocketHandler wsHandler, ObjectMapper objectMapper) {
        this.wsHandler = wsHandler;
        this.objectMapper = objectMapper;
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            String raw = new String(message.getBody(), StandardCharsets.UTF_8);
            JsonNode envelope = objectMapper.readTree(raw);
            String origin = envelope.path("origin").asText("");
            // Avoid double-broadcasting on the originating instance
            if (BallEventPublisher.INSTANCE_ID.equals(origin)) {
                return;
            }
            String matchId = envelope.path("matchId").asText();
            String eventType = envelope.path("eventType").asText();
            int seq = envelope.path("seq").asInt(-1);
            String payload = envelope.path("payload").asText();

            if ("ball".equals(eventType) && seq > 0) {
                wsHandler.broadcastBallJson(matchId, seq, payload);
            } else {
                wsHandler.broadcastEventJson(matchId, payload);
            }
        } catch (Exception e) {
            log.warn("Error handling Redis Pub/Sub message: {}", e.getMessage());
        }
    }
}
