package com.krikbuzz.controller;

import com.krikbuzz.ai.CommentaryService;
import com.krikbuzz.dto.AiDtos.CommentaryEventDto;
import com.krikbuzz.dto.MatchDtos.*;
import com.krikbuzz.service.BallService;
import com.krikbuzz.service.MatchService;
import com.krikbuzz.simulator.MatchSimulatorService;
import com.krikbuzz.websocket.MatchWebSocketHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/matches")
public class MatchController {

    private final MatchService matchService;
    private final BallService ballService;
    private final MatchSimulatorService simulatorService;
    private final CommentaryService commentaryService;
    private final MatchWebSocketHandler wsHandler;

    public MatchController(MatchService matchService,
                           BallService ballService,
                           MatchSimulatorService simulatorService,
                           CommentaryService commentaryService,
                           MatchWebSocketHandler wsHandler) {
        this.matchService = matchService;
        this.ballService = ballService;
        this.simulatorService = simulatorService;
        this.commentaryService = commentaryService;
        this.wsHandler = wsHandler;
    }

    @GetMapping
    public List<MatchSummaryDto> listMatches() {
        return matchService.listMatches();
    }

    @GetMapping("/{id}")
    public MatchDetailDto getMatch(@PathVariable String id) {
        return matchService.getMatchDetail(id, wsHandler.getOnlineCount(id));
    }

    @GetMapping("/{id}/balls")
    public BallsResponse getBallsSince(
            @PathVariable String id,
            @RequestParam(name = "since", defaultValue = "0") int since) {
        return new BallsResponse(ballService.getBallsSince(id, since));
    }

    @GetMapping("/{id}/insights")
    public InsightsDto getInsights(@PathVariable String id) {
        return matchService.getInsights(id);
    }

    @GetMapping("/{id}/commentary")
    public List<CommentaryEventDto> getCommentary(
            @PathVariable String id,
            @RequestParam(name = "limit", defaultValue = "50") int limit) {
        return commentaryService.getCommentaryHistory(id, limit);
    }

    @PostMapping("/{id}/simulate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> simulate(
            @PathVariable String id,
            @RequestBody(required = false) SimulateRequest req) {
        String action = (req != null && req.action() != null) ? req.action() : "AUTO";
        int count = (req != null && req.count() != null) ? Math.max(1, Math.min(req.count(), 12)) : 1;

        List<BallDto> generated = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            generated.add(simulatorService.simulateNextBall(id, action));
        }

        return ResponseEntity.ok(Map.of(
                "matchId", id,
                "simulatedCount", generated.size(),
                "latestSeq", generated.get(generated.size() - 1).seq(),
                "balls", generated
        ));
    }
}
