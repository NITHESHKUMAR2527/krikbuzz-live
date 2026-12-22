package com.krikbuzz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;

public final class ChatDtos {

    private ChatDtos() {}

    public record SendChatRequest(
        @NotBlank(message = "Message text is required")
        @Size(min = 1, max = 500, message = "Message must be between 1 and 500 characters")
        String text
    ) {}

    public record ChatMessageDto(
        String id,
        String type,
        String matchId,
        String userId,
        String userName,
        String text,
        String moderationStatus,
        Instant createdAt
    ) {}
}
