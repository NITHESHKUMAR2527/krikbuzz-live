package com.krikbuzz;

import com.krikbuzz.entity.Prediction;
import com.krikbuzz.entity.User;
import com.krikbuzz.prediction.LeaderboardService;
import com.krikbuzz.repository.PredictionRepository;
import com.krikbuzz.repository.UserRepository;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class LeaderboardServiceTest {

    @Test
    void tiesOnTotalPointsBreakByCorrectPredictionsDescendingThenAccuracy() {
        PredictionRepository predRepo = mock(PredictionRepository.class);
        UserRepository userRepo = mock(UserRepository.class);

        User alice = new User("Alice", "alice@test.com", "hash", "fan");
        User bob = new User("Bob", "bob@test.com", "hash", "fan");
        User carol = new User("Carol", "carol@test.com", "hash", "fan");

        // Bob has 13 pts (1 exact + 1 adj)
        Prediction b1 = scored(bob.getId(), 1, 10);
        Prediction b2 = scored(bob.getId(), 2, 3);

        // Alice has 13 pts (1 exact + 1 adj + 1 miss -> lower accuracy than Bob)
        Prediction a1 = scored(alice.getId(), 1, 10);
        Prediction a2 = scored(alice.getId(), 2, 3);
        Prediction a3 = scored(alice.getId(), 3, 0);

        // Carol has 13 pts (0 exact? No, give her 12 pts = 4 adj -> ranks below both 13-pt players)
        Prediction c1 = scored(carol.getId(), 1, 3);
        Prediction c2 = scored(carol.getId(), 2, 3);
        Prediction c3 = scored(carol.getId(), 3, 3);
        Prediction c4 = scored(carol.getId(), 4, 3);

        // Also test exact tie on points where one has MORE exact hits:
        User dave = new User("Dave", "dave@test.com", "hash", "fan");
        User eve = new User("Eve", "eve@test.com", "hash", "fan");
        // Dave: 1 exact + 0 adj = 10 pts
        Prediction d1 = scored(dave.getId(), 1, 10);
        // Eve: 0 exact + 3 adj = 9 pts -> wait, give Dave 3 exact (30) and Eve 10 adj (30)
        User exactKing = new User("ExactKing", "ek@test.com", "hash", "fan");
        User adjFan = new User("AdjFan", "af@test.com", "hash", "fan");
        List<Prediction> tieList = List.of(
            scored(adjFan.getId(), 1, 3), scored(adjFan.getId(), 2, 3), scored(adjFan.getId(), 3, 3),
            scored(adjFan.getId(), 4, 3), scored(adjFan.getId(), 5, 3), scored(adjFan.getId(), 6, 3),
            scored(adjFan.getId(), 7, 3), scored(adjFan.getId(), 8, 3), scored(adjFan.getId(), 9, 3),
            scored(adjFan.getId(), 10, 3), // 30 pts, 0 exact
            scored(exactKing.getId(), 1, 10), scored(exactKing.getId(), 2, 10), scored(exactKing.getId(), 3, 10) // 30 pts, 3 exact
        );

        when(predRepo.findByMatchId("m1")).thenReturn(tieList);
        when(userRepo.findAllById(any())).thenReturn(List.of(exactKing, adjFan));

        LeaderboardService svc = new LeaderboardService(predRepo, userRepo);
        var resp = svc.getMatchLeaderboard("m1", exactKing.getId());

        assertEquals(2, resp.entries().size());
        assertEquals("ExactKing", resp.entries().get(0).name(), "Exact hits DESC must win tie on points");
        assertEquals("AdjFan", resp.entries().get(1).name());
        assertEquals(1, resp.currentUser().rank());

        // Second check: Bob vs Alice (both 13 pts, 1 exact each; Bob has 50% acc, Alice has 33.3% acc)
        when(predRepo.findByMatchId("m2")).thenReturn(List.of(b1, b2, a1, a2, a3, c1, c2, c3, c4));
        when(userRepo.findAllById(any())).thenReturn(List.of(alice, bob, carol));
        var resp2 = svc.getMatchLeaderboard("m2", alice.getId());
        assertEquals("Bob", resp2.entries().get(0).name(), "Higher accuracy DESC must win tie on points + exact hits");
        assertEquals("Alice", resp2.entries().get(1).name());
        assertEquals("Carol", resp2.entries().get(2).name());
    }

    private Prediction scored(String userId, int over, int pts) {
        Prediction p = new Prediction(userId, "m1", 1, over, "6-10");
        p.setStatus("SCORED");
        p.setPoints(pts);
        return p;
    }
}
