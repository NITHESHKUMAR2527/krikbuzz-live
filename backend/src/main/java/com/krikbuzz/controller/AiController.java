package com.krikbuzz.controller;

import com.krikbuzz.ai.AskMatchService;
import com.krikbuzz.chat.RateLimitService;
import com.krikbuzz.dto.AiDtos.*;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.security.SecurityUtils;
import com.krikbuzz.security.UserPrincipal;
import com.krikbuzz.service.NotificationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AiController {

    private final AskMatchService askMatchService;
    private final NotificationService notificationService;
    private final RateLimitService rateLimitService;

    public AiController(AskMatchService askMatchService,
                        NotificationService notificationService,
                        RateLimitService rateLimitService) {
        this.askMatchService = askMatchService;
        this.notificationService = notificationService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping("/matches/{id}/ask")
    public AskResponse askMatch(
            @PathVariable String id,
            @Valid @RequestBody AskRequest request,
            HttpServletRequest httpReq) {
        String ip = httpReq.getHeader("X-Forwarded-For");
        String clientKey = (ip != null && !ip.isBlank()) ? ip.split(",")[0].trim() : httpReq.getRemoteAddr();
        if (!rateLimitService.allowAskRequest(clientKey != null ? clientKey : "unknown")) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "RATE_LIMITED",
                    "Too many AI questions. Please wait a moment before asking again.");
        }
        return askMatchService.ask(id, request.question());
    }

    @GetMapping("/notifications")
    public List<NotificationDto> getNotifications() {
        UserPrincipal user = SecurityUtils.requireCurrentUser();
        return notificationService.getUserNotifications(user.getId());
    }

    @PostMapping("/notifications/subscribe")
    public ResponseEntity<Map<String, String>> subscribe(@RequestBody PushSubscribeRequest request) {
        UserPrincipal user = SecurityUtils.requireCurrentUser();
        notificationService.subscribe(user.getId(), request);
        return ResponseEntity.ok(Map.of("status", "subscribed"));
    }

    @PostMapping("/notifications/{id}/read")
    public ResponseEntity<Map<String, String>> markRead(@PathVariable String id) {
        UserPrincipal user = SecurityUtils.requireCurrentUser();
        notificationService.markRead(user.getId(), id);
        return ResponseEntity.ok(Map.of("status", "read"));
    }
}
