package com.krikbuzz.chat;

import com.krikbuzz.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class RateLimitService {

    private static final Logger log = LoggerFactory.getLogger(RateLimitService.class);

    private final AppProperties properties;
    private final StringRedisTemplate redisTemplate;
    private final ConcurrentHashMap<String, Deque<Long>> localWindows = new ConcurrentHashMap<>();

    public RateLimitService(AppProperties properties,
                            @Autowired(required = false) StringRedisTemplate redisTemplate) {
        this.properties = properties;
        this.redisTemplate = redisTemplate;
    }

    /**
     * Returns true if allowed, false if rate-limit exceeded.
     * Limit: max 5 messages per user per 10 seconds (configurable).
     */
    public boolean allowChatMessage(String userId) {
        return allow("krikbuzz:rl:chat:" + userId,
                properties.getChat().getMaxMessages(),
                properties.getChat().getWindowSeconds());
    }

    /**
     * Protect public AI Q&A endpoint from quota-drain / abuse (max 20 questions / 60s per IP).
     */
    public boolean allowAskRequest(String clientKey) {
        return allow("krikbuzz:rl:ask:" + clientKey, 20, 60);
    }

    private boolean allow(String key, int max, int windowSeconds) {
        if (properties.getRedis().isEnabled() && redisTemplate != null) {
            try {
                Long count = redisTemplate.opsForValue().increment(key);
                if (count != null && count == 1L) {
                    redisTemplate.expire(key, Duration.ofSeconds(windowSeconds));
                }
                return count != null && count <= max;
            } catch (Exception e) {
                log.warn("Redis rate limit failed, falling back to local window: {}", e.getMessage());
            }
        }

        long now = System.currentTimeMillis();
        long cutoff = now - (windowSeconds * 1000L);
        Deque<Long> deque = localWindows.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (deque) {
            while (!deque.isEmpty() && deque.peekFirst() < cutoff) {
                deque.pollFirst();
            }
            if (deque.size() >= max) {
                return false;
            }
            deque.addLast(now);
            return true;
        }
    }
}
