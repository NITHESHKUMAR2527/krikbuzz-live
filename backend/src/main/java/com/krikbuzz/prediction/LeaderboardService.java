package com.krikbuzz.prediction;

import com.krikbuzz.dto.PredictionDtos.LeaderboardEntryDto;
import com.krikbuzz.dto.PredictionDtos.LeaderboardResponse;
import com.krikbuzz.entity.Prediction;
import com.krikbuzz.entity.User;
import com.krikbuzz.repository.PredictionRepository;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.util.CricketMath;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class LeaderboardService {

    private final PredictionRepository predictionRepository;
    private final UserRepository userRepository;

    public LeaderboardService(PredictionRepository predictionRepository, UserRepository userRepository) {
        this.predictionRepository = predictionRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public LeaderboardResponse getMatchLeaderboard(String matchId, String currentUserId) {
        List<Prediction> preds = predictionRepository.findByMatchId(matchId);
        return buildLeaderboard("match", matchId, preds, currentUserId);
    }

    @Transactional(readOnly = true)
    public LeaderboardResponse getGlobalLeaderboard(String scope, String matchId, String currentUserId) {
        if ("match".equalsIgnoreCase(scope) && matchId != null && !matchId.isBlank()) {
            return getMatchLeaderboard(matchId, currentUserId);
        }
        List<Prediction> preds;
        String resolvedScope;
        if ("today".equalsIgnoreCase(scope)) {
            Instant startOfDay = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);
            preds = predictionRepository.findByCreatedAtGreaterThanEqual(startOfDay);
            resolvedScope = "today";
        } else {
            preds = predictionRepository.findAll();
            resolvedScope = "overall";
        }
        return buildLeaderboard(resolvedScope, matchId, preds, currentUserId);
    }

    private LeaderboardResponse buildLeaderboard(String scope, String matchId, List<Prediction> preds, String currentUserId) {
        Map<String, List<Prediction>> byUser = preds.stream()
                .collect(Collectors.groupingBy(Prediction::getUserId));

        Map<String, String> userNames = new HashMap<>();
        if (!byUser.isEmpty()) {
            userRepository.findAllById(byUser.keySet())
                    .forEach(u -> userNames.put(u.getId(), u.getName()));
        }

        List<RawEntry> raw = new ArrayList<>();
        for (Map.Entry<String, List<Prediction>> entry : byUser.entrySet()) {
            String uid = entry.getKey();
            List<Prediction> list = entry.getValue().stream()
                    .sorted(Comparator.comparing(Prediction::getCreatedAt))
                    .toList();

            int totalPts = 0, exact = 0, adj = 0, scored = 0, streak = 0;
            for (Prediction p : list) {
                totalPts += p.getPoints();
                if ("SCORED".equals(p.getStatus())) {
                    scored++;
                    if (p.getPoints() == 10) {
                        exact++;
                        streak++;
                    } else if (p.getPoints() == 3) {
                        adj++;
                        streak = 0;
                    } else {
                        streak = 0;
                    }
                }
            }
            double acc = scored > 0 ? CricketMath.round1((exact * 100.0) / scored) : 0.0;
            raw.add(new RawEntry(uid, userNames.getOrDefault(uid, "Fan"), totalPts, list.size(), exact, adj, acc, streak));
        }

        raw.sort(Comparator.comparingInt(RawEntry::totalPoints).reversed()
                .thenComparing(Comparator.comparingInt(RawEntry::correctPredictions).reversed())
                .thenComparing(Comparator.comparingDouble(RawEntry::accuracy).reversed())
                .thenComparing(RawEntry::name));

        List<LeaderboardEntryDto> entries = new ArrayList<>();
        LeaderboardEntryDto currentUserEntry = null;
        for (int i = 0; i < raw.size(); i++) {
            RawEntry r = raw.get(i);
            LeaderboardEntryDto dto = new LeaderboardEntryDto(
                    i + 1, r.userId, r.name, r.totalPoints, r.totalPredictions,
                    r.correctPredictions, r.adjacentPredictions, r.accuracy, r.streak, 0
            );
            entries.add(dto);
            if (currentUserId != null && currentUserId.equals(r.userId)) {
                currentUserEntry = dto;
            }
        }

        return new LeaderboardResponse(scope, matchId, entries, currentUserEntry);
    }

    private record RawEntry(
        String userId, String name, int totalPoints, int totalPredictions,
        int correctPredictions, int adjacentPredictions, double accuracy, int streak
    ) {}
}
