package com.krikbuzz.controller;

import com.krikbuzz.chat.ChatService;
import com.krikbuzz.dto.ChatDtos.ChatMessageDto;
import com.krikbuzz.dto.ChatDtos.SendChatRequest;
import com.krikbuzz.security.SecurityUtils;
import com.krikbuzz.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/matches/{id}/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ResponseEntity<ChatMessageDto> sendMessage(
            @PathVariable String id,
            @Valid @RequestBody SendChatRequest request) {
        UserPrincipal user = SecurityUtils.requireCurrentUser();
        ChatMessageDto dto = chatService.postMessage(id, user.getId(), user.getName(), request.text());
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    @GetMapping
    public List<ChatMessageDto> getMessages(
            @PathVariable String id,
            @RequestParam(name = "limit", defaultValue = "50") int limit) {
        return chatService.getHistory(id, limit);
    }
}
