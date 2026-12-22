package com.krikbuzz;

import com.krikbuzz.ai.GeminiClient;
import com.krikbuzz.ai.ModerationService;
import com.krikbuzz.config.AppProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class ModerationServiceTest {

    private final ModerationService moderationService;

    ModerationServiceTest() {
        AppProperties props = new AppProperties();
        GeminiClient gemini = new GeminiClient(props, new ObjectMapper());
        this.moderationService = new ModerationService(gemini);
    }

    @Test
    void allowsRespectfulCricketBanter() {
        assertTrue(moderationService.moderate("What a brilliant six by Kohli!").allowed());
        assertTrue(moderationService.moderate("Australia need a wicket right now!").allowed());
        assertTrue(moderationService.moderate("Bad shot selection, should have defended.").allowed());
    }

    @Test
    void rejectsHarassmentThreatsAndAbuse() {
        assertFalse(moderationService.moderate("You are a total idiot and loser").allowed());
        assertFalse(moderationService.moderate("I will kill you").allowed());
        assertFalse(moderationService.moderate("fuck you").allowed());
        assertFalse(moderationService.moderate("").allowed());
    }
}
