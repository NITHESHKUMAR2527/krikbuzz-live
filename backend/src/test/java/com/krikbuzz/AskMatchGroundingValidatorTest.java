package com.krikbuzz;

import com.krikbuzz.ai.AskMatchService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class AskMatchGroundingValidatorTest {

    @Test
    void acceptsAnswersWhoseNumbersExactlyMatchVerifiedFacts() {
        List<String> facts = List.of(
                "Top scorer: Rohit Sharma (42 runs off 20 balls, SR 210.0)",
                "Current score: 68/2 in 6.0 overs"
        );
        assertTrue(AskMatchService.allNumbersGroundedInFacts(
                "Rohit Sharma leads with 42 runs from 20 balls at a strike rate of 210.", facts));
        assertTrue(AskMatchService.allNumbersGroundedInFacts(
                "India are 68/2 after 6 overs with Rohit Sharma on 42.", facts));
    }

    @Test
    void rejectsHallucinatedNumbersNotPresentInFacts() {
        List<String> facts = List.of(
                "Top scorer: Rohit Sharma (42 runs off 20 balls, SR 210.0)",
                "Current score: 68/2 in 6.0 overs"
        );
        assertFalse(AskMatchService.allNumbersGroundedInFacts(
                "Rohit Sharma leads with 48 runs from 20 balls.", facts),
                "48 is not in facts and MUST be rejected");
        assertFalse(AskMatchService.allNumbersGroundedInFacts(
                "India scored 68/3 in 6 overs.", facts),
                "3 wickets is not in facts and MUST be rejected");
    }
}
