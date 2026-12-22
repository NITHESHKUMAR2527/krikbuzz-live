package com.krikbuzz.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class AuthDtos {

    private AuthDtos() {}

    public record SignupRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please provide a valid email address")
        String email,
        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 128, message = "Password must be between 6 and 128 characters")
        String password,
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
        String name
    ) {
        public SignupRequest {
            email = email != null ? email.trim() : null;
            name = name != null ? name.trim() : null;
        }
    }

    public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please provide a valid email address")
        String email,
        @NotBlank(message = "Password is required")
        String password
    ) {
        public LoginRequest {
            email = email != null ? email.trim() : null;
        }
    }

    public record UserDto(
        String id,
        String name,
        String email,
        String role,
        Instant createdAt
    ) {}

    public record AuthResponse(
        String token,
        UserDto user
    ) {}

    public record UserProfileResponse(
        UserDto user,
        int totalPoints,
        int totalPredictions,
        int correctPredictions,
        int adjacentPredictions,
        double accuracyPercent,
        int matchesParticipated,
        List<String> achievements,
        List<PredictionDtos.PredictionDto> predictionHistory
    ) {}
}
