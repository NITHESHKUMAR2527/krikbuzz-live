package com.krikbuzz.chat;

import com.krikbuzz.ai.ModerationService;
import com.krikbuzz.dto.ChatDtos.ChatMessageDto;
import com.krikbuzz.entity.ChatMessage;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.ChatMessageRepository;
import com.krikbuzz.repository.MatchRepository;
import com.krikbuzz.util.InputSanitizer;
import com.krikbuzz.websocket.BallEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final MatchRepository matchRepository;
    private final RateLimitService rateLimitService;
    private final ModerationService moderationService;
    private final BallEventPublisher eventPublisher;

    public ChatService(ChatMessageRepository chatMessageRepository,
                       MatchRepository matchRepository,
                       RateLimitService rateLimitService,
                       ModerationService moderationService,
                       BallEventPublisher eventPublisher) {
        this.chatMessageRepository = chatMessageRepository;
        this.matchRepository = matchRepository;
        this.rateLimitService = rateLimitService;
        this.moderationService = moderationService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public ChatMessageDto postMessage(String matchId, String userId, String userName, String rawText) {
        if (!matchRepository.existsById(matchId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "MATCH_NOT_FOUND", "Match not found: " + matchId);
        }

        // Enforce rate limit: max 5 messages per 10 seconds per user
        if (!rateLimitService.allowChatMessage(userId)) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Slow down! Maximum 5 chat messages allowed every 10 seconds.");
        }

        String text = InputSanitizer.cleanText(rawText, 500);
        if (text.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_MESSAGE", "Message text cannot be empty.");
        }

        // Moderate BEFORE persistence and broadcast; reject abusive content with HTTP 422
        ModerationService.ModerationResult mod = moderationService.moderate(text);
        if (!mod.allowed()) {
            throw new ApiException(HttpStatus.UNPROCESSABLE_ENTITY, "MODERATION_REJECTED", mod.reason());
        }

        ChatMessage saved = chatMessageRepository.save(
                new ChatMessage(matchId, userId, userName, text, "APPROVED")
        );
        ChatMessageDto dto = toDto(saved);
        eventPublisher.publishChat(dto);
        return dto;
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getHistory(String matchId, int limit) {
        int capped = Math.max(1, Math.min(limit, 100));
        List<ChatMessage> desc = chatMessageRepository.findByMatchIdOrderByCreatedAtDesc(matchId, PageRequest.of(0, capped));
        List<ChatMessageDto> list = new java.util.ArrayList<>(desc.stream().map(this::toDto).toList());
        Collections.reverse(list);
        return list;
    }

    private ChatMessageDto toDto(ChatMessage m) {
        return new ChatMessageDto(
                m.getId(), "chat", m.getMatchId(), m.getUserId(),
                m.getUserName(), m.getText(), m.getModerationStatus(), m.getCreatedAt()
        );
    }
}
