package com.krikbuzz.service;

import com.krikbuzz.dto.AuthDtos.*;
import com.krikbuzz.dto.PredictionDtos.PredictionDto;
import com.krikbuzz.entity.Prediction;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.PredictionRepository;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.security.JwtService;
import com.krikbuzz.util.CricketMath;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthenticationService {

    private final UserRepository userRepository;
    private final PredictionRepository predictionRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthenticationService(UserRepository userRepository,
                                 PredictionRepository predictionRepository,
                                 PasswordEncoder passwordEncoder,
                                 JwtService jwtService) {
        this.userRepository = userRepository;
        this.predictionRepository = predictionRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse signup(SignupRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "An account with this email already exists.");
        }
        // Always assign role = "fan" server-side (prevent privilege escalation)
        User user = new User(req.name().trim(), email, passwordEncoder.encode(req.password()), "fan");
        userRepository.save(user);
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toDto(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password."));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password.");
        }
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toDto(user));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        List<Prediction> preds = predictionRepository.findByUserIdOrderByCreatedAtDesc(userId);
        int totalPoints = preds.stream().mapToInt(Prediction::getPoints).sum();
        int scored = (int) preds.stream().filter(p -> "SCORED".equals(p.getStatus())).count();
        int exact = (int) preds.stream().filter(p -> p.getPoints() == 10).count();
        int adjacent = (int) preds.stream().filter(p -> p.getPoints() == 3).count();
        double accuracy = scored > 0 ? CricketMath.round1((exact * 100.0) / scored) : 0.0;
        Set<String> matches = preds.stream().map(Prediction::getMatchId).collect(Collectors.toSet());

        List<String> achievements = new ArrayList<>();
        if (!preds.isEmpty()) achievements.add("First Prediction");
        if (exact >= 1) achievements.add("Bullseye Predictor");
        if (exact >= 5) achievements.add("Cricket Oracle");
        if (totalPoints >= 50) achievements.add("Half-Century Fan");
        if (totalPoints >= 100) achievements.add("Century Strategist");
        if ("admin".equalsIgnoreCase(user.getRole())) achievements.add("Match Official");

        List<PredictionDto> history = preds.stream()
                .map(p -> new PredictionDto(
                        p.getId(), p.getUserId(), p.getMatchId(), p.getInnings(), p.getOverNumber(),
                        p.getBucket(), p.getActualRuns(), p.getActualBucket(), p.getPoints(),
                        p.getStatus(), p.getCreatedAt(), p.getScoredAt()
                )).toList();

        return new UserProfileResponse(
                toDto(user), totalPoints, preds.size(), exact, adjacent,
                accuracy, matches.size(), achievements, history
        );
    }

    public UserDto toDto(User u) {
        return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.getCreatedAt());
    }
}
