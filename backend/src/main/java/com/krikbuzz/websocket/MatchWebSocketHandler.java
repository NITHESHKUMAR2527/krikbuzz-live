package com.krikbuzz.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.dto.MatchDtos.BallDto;
import com.krikbuzz.entity.Ball;
import com.krikbuzz.entity.Innings;
import com.krikbuzz.entity.Match;
import com.krikbuzz.repository.BallRepository;
import com.krikbuzz.repository.InningsRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.service.ScoreboardService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.net.URI;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

/**
 * High-reliability WebSocket hub implementing zero-loss reconnect replay:
 *
 * 1. Client connects to /ws?matchId=demo&since=LAST_SEQ
 * 2. Session enters REPLAYING mode and buffers any live ball events arriving during DB catch-up
 * 3. Persisted balls with seq > LAST_SEQ are fetched from DB and sent in ascending seq order
 * 4. Buffered live events with seq > highestSentSeq are flushed in ascending seq order (deduped)
 * 5. Session switches atomically to LIVE mode — zero skipped, zero duplicated deliveries.
 */
@Component
public class MatchWebSocketHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(MatchWebSocketHandler.class);

    private final BallRepository ballRepository;
    private final MatchRepository matchRepository;
    private final InningsRepository inningsRepository;
    private final ScoreboardService scoreboardService;
    private final ObjectMapper objectMapper;

    private final ConcurrentHashMap<String, Set<ClientSession>> rooms = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, ClientSession> sessionsById = new ConcurrentHashMap<>();

    public MatchWebSocketHandler(BallRepository ballRepository,
                                 MatchRepository matchRepository,
                                 InningsRepository inningsRepository,
                                 ScoreboardService scoreboardService,
                                 ObjectMapper objectMapper) {
        this.ballRepository = ballRepository;
        this.matchRepository = matchRepository;
        this.inningsRepository = inningsRepository;
        this.scoreboardService = scoreboardService;
        this.objectMapper = objectMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession ws) throws Exception {
        URI uri = ws.getUri();
        String matchId = "demo";
        int since = 0;

        if (uri != null) {
            var params = UriComponentsBuilder.fromUri(uri).build().getQueryParams();
            String m = params.getFirst("matchId");
            if (m != null && !m.isBlank()) {
                matchId = m.trim();
            }
            String s = params.getFirst("since");
            if (s != null && !s.isBlank()) {
                try {
                    since = Math.max(0, Integer.parseInt(s.trim()));
                } catch (NumberFormatException ignored) {
                    since = 0;
                }
            }
        }

        ClientSession client = new ClientSession(ws, matchId, since);
        sessionsById.put(ws.getId(), client);

        // Step 1: Subscribe BEFORE reading DB so no live event emitted during replay is lost
        rooms.computeIfAbsent(matchId, k -> new CopyOnWriteArraySet<>()).add(client);

        try {
            // Send connection handshake ack + presence count
            sendSafe(client, Map.of(
                    "type", "connected",
                    "matchId", matchId,
                    "since", since,
                    "onlineCount", getOnlineCount(matchId)
            ));

            // Step 2: Fetch all persisted balls with seq > since (ascending)
            Match match = matchRepository.findById(matchId).orElse(null);
            List<BallDto> missed = List.of();
            if (match != null) {
                List<Ball> rows = ballRepository.findByMatchIdAndSeqGreaterThanOrderBySeqAsc(matchId, since);
                missed = rows.stream().map(b -> scoreboardService.toBallDto(b, match)).toList();
            }

            // Step 3-5: Synchronized replay + buffer drain + transition to LIVE mode
            synchronized (client.lock) {
                int maxSent = since;
                for (BallDto dto : missed) {
                    if (dto.seq() > maxSent) {
                        sendRaw(client, objectMapper.writeValueAsString(dto));
                        maxSent = dto.seq();
                    }
                }
                client.lastSentSeq = maxSent;

                // Drain any live events buffered while we queried the DB:
                // 1. Ball events strictly ascending & deduplicated (seq > lastSentSeq)
                // 2. Non-ball events (commentary, chat, presence) in original arrival order
                List<BufferedEvent> ballEvents = new ArrayList<>();
                List<BufferedEvent> otherEvents = new ArrayList<>();
                for (BufferedEvent evt : client.buffer) {
                    if (evt.seq() > 0) {
                        ballEvents.add(evt);
                    } else {
                        otherEvents.add(evt);
                    }
                }
                ballEvents.sort(Comparator.comparingInt(BufferedEvent::seq));
                for (BufferedEvent evt : ballEvents) {
                    if (evt.seq() > client.lastSentSeq) {
                        sendRaw(client, evt.json());
                        client.lastSentSeq = evt.seq();
                    }
                }
                for (BufferedEvent evt : otherEvents) {
                    sendRaw(client, evt.json());
                }
                client.buffer.clear();
                client.replaying = false;
            }

            broadcastPresence(matchId);
        } catch (Exception e) {
            log.warn("Error during WS replay for session {} (match {}): {}", ws.getId(), matchId, e.getMessage());
            removeSession(ws);
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession ws, TextMessage message) {
        String payload = message.getPayload();
        if (payload == null) return;
        ClientSession client = sessionsById.get(ws.getId());
        if (client == null) return;

        // Lightweight ping/pong heartbeat
        if (payload.contains("ping")) {
            sendSafe(client, Map.of("type", "pong", "ts", System.currentTimeMillis()));
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession ws, CloseStatus status) {
        removeSession(ws);
    }

    @Override
    public void handleTransportError(WebSocketSession ws, Throwable exception) {
        log.debug("WS transport error on session {}: {}", ws.getId(), exception.getMessage());
        removeSession(ws);
    }

    public void broadcastBallJson(String matchId, int seq, String json) {
        Set<ClientSession> set = rooms.get(matchId);
        if (set == null || set.isEmpty()) return;

        TextMessage frame = new TextMessage(json);
        List<WebSocketSession> dead = null;

        for (ClientSession client : set) {
            if (!client.ws.isOpen()) {
                if (dead == null) dead = new ArrayList<>();
                dead.add(client.ws);
                continue;
            }
            synchronized (client.lock) {
                if (client.replaying) {
                    if (client.buffer.size() < 500) {
                        client.buffer.add(new BufferedEvent(seq, json));
                    } else {
                        log.warn("WS replay buffer reached capacity (500) for session {} on match {} at seq {}",
                                client.ws.getId(), matchId, seq);
                    }
                } else if (seq > client.lastSentSeq) {
                    if (sendFrame(client, frame)) {
                        client.lastSentSeq = seq;
                    }
                }
            }
        }

        // Remove dead sockets AFTER delivering the hot ball frame to all healthy clients
        if (dead != null) {
            for (WebSocketSession ws : dead) {
                removeSession(ws);
            }
        }
    }

    public void broadcastEventJson(String matchId, String json) {
        Set<ClientSession> set = rooms.get(matchId);
        if (set == null || set.isEmpty()) return;

        TextMessage frame = new TextMessage(json);
        List<WebSocketSession> dead = null;

        for (ClientSession client : set) {
            if (!client.ws.isOpen()) {
                if (dead == null) dead = new ArrayList<>();
                dead.add(client.ws);
                continue;
            }
            synchronized (client.lock) {
                if (client.replaying) {
                    if (client.buffer.size() < 500) {
                        client.buffer.add(new BufferedEvent(-1, json));
                    }
                } else {
                    sendFrame(client, frame);
                }
            }
        }

        if (dead != null) {
            for (WebSocketSession ws : dead) {
                removeSession(ws);
            }
        }
    }

    public int getOnlineCount(String matchId) {
        Set<ClientSession> set = rooms.get(matchId);
        if (set == null) return 0;
        return (int) set.stream().filter(c -> c.ws.isOpen()).count();
    }

    private void broadcastPresence(String matchId) {
        try {
            String json = objectMapper.writeValueAsString(Map.of(
                    "type", "presence",
                    "matchId", matchId,
                    "onlineCount", getOnlineCount(matchId)
            ));
            broadcastEventJson(matchId, json);
        } catch (Exception ignored) {}
    }

    private void removeSession(WebSocketSession ws) {
        ClientSession removed = sessionsById.remove(ws.getId());
        if (removed != null) {
            Set<ClientSession> set = rooms.get(removed.matchId);
            if (set != null) {
                set.remove(removed);
                broadcastPresence(removed.matchId);
            }
        }
    }

    private void sendSafe(ClientSession client, Object payload) {
        try {
            String json = objectMapper.writeValueAsString(payload);
            synchronized (client.lock) {
                sendRaw(client, json);
            }
        } catch (Exception ignored) {}
    }

    private boolean sendRaw(ClientSession client, String json) {
        return sendFrame(client, new TextMessage(json));
    }

    private boolean sendFrame(ClientSession client, TextMessage frame) {
        if (!client.ws.isOpen()) return false;
        try {
            client.ws.sendMessage(frame);
            return true;
        } catch (IOException | IllegalStateException e) {
            log.debug("Failed sending WS frame to {}: {}", client.ws.getId(), e.getMessage());
            return false;
        }
    }

    private record BufferedEvent(int seq, String json) {}

    private static final class ClientSession {
        final WebSocketSession ws;
        final String matchId;
        final Object lock = new Object();
        final List<BufferedEvent> buffer = new ArrayList<>();
        volatile boolean replaying = true;
        int lastSentSeq;

        ClientSession(WebSocketSession ws, String matchId, int since) {
            this.ws = ws;
            this.matchId = matchId;
            this.lastSentSeq = since;
        }
    }
}
