package com.krikbuzz.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class AiDtos {

    private AiDtos() {}

    public record AskRequest(
        @NotBlank(message = "Question is required")
        @Size(min = 2, max = 400, message = "Question must be between 2 and 400 characters")
        String question
    ) {}

    public record AskResponse(
        String answer,
        String intent,
        boolean grounded,
        boolean refused,
        List<String> facts,
        String source
    ) {}

    public record CommentaryEventDto(
        String type,
        String ballId,
        String matchId,
        int seq,
        String text,
        String status,
        String source
    ) {}

    public record NotificationDto(
        String id,
        String matchId,
        String type,
        String message,
        boolean read,
        String createdAt
    ) {}

    public record PushSubscribeRequest(
        String matchId,
        String endpoint,
        String p256dh,
        String auth,
        Boolean wicketsEnabled
    ) {}
}
