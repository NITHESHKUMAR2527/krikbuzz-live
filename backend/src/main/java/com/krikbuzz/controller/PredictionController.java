package com.krikbuzz.controller;

import com.krikbuzz.dto.PredictionDtos.*;
import com.krikbuzz.prediction.LeaderboardService;
import com.krikbuzz.prediction.PredictionService;
import com.krikbuzz.security.SecurityUtils;
import com.krikbuzz.security.UserPrincipal;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class PredictionController {

    private final PredictionService predictionService;
    private final LeaderboardService leaderboardService;

    public PredictionController(PredictionService predictionService, LeaderboardService leaderboardService) {
        this.predictionService = predictionService;
        this.leaderboardService = leaderboardService;
    }

    @PostMapping("/matches/{id}/predictions")
    public ResponseEntity<PredictionDto> createPrediction(
            @PathVariable String id,
            @Valid @RequestBody CreatePredictionRequest request) {
        UserPrincipal user = SecurityUtils.requireCurrentUser();
        PredictionDto dto = predictionService.submitPrediction(user.getId(), id, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    @GetMapping("/matches/{id}/predictions/me")
    public List<PredictionDto> myPredictions(@PathVariable String id) {
        UserPrincipal user = SecurityUtils.requireCurrentUser();
        return predictionService.getUserPredictionsForMatch(user.getId(), id);
    }

    @GetMapping("/matches/{id}/leaderboard")
    public LeaderboardResponse matchLeaderboard(@PathVariable String id) {
        String currentUserId = SecurityUtils.currentUserOptional().map(UserPrincipal::getId).orElse(null);
        return leaderboardService.getMatchLeaderboard(id, currentUserId);
    }

    @GetMapping("/leaderboard")
    public LeaderboardResponse globalLeaderboard(
            @RequestParam(name = "scope", defaultValue = "overall") String scope,
            @RequestParam(name = "matchId", required = false) String matchId) {
        String currentUserId = SecurityUtils.currentUserOptional().map(UserPrincipal::getId).orElse(null);
        return leaderboardService.getGlobalLeaderboard(scope, matchId, currentUserId);
    }
}
