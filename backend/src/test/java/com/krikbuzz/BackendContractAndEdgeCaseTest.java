package com.krikbuzz;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krikbuzz.service.BallService;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.util.*;
import java.util.concurrent.*;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
@TestPropertySource(properties = "spring.datasource.url=jdbc:h2:mem:krikbuzz_contract_test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH;DB_CLOSE_DELAY=-1")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class BackendContractAndEdgeCaseTest {

    @LocalServerPort
    private int port;

    @Autowired
    private BallService ballService;

    private final ObjectMapper mapper = new ObjectMapper();

    @BeforeEach
    void setup() {
        RestAssured.port = port;
        RestAssured.baseURI = "http://localhost";
    }

    @Test
    void signupBlocksPrivilegeEscalationAndCaseInsensitiveDuplicates() {
        // Attempt to self-assign admin role via extra JSON field
        given()
            .contentType(ContentType.JSON)
            .body("{\"email\":\"  Rookie@Example.COM \",\"password\":\"StrongPass99!\",\"name\":\"Rookie\",\"role\":\"admin\"}")
            .when().post("/api/auth/signup")
            .then().statusCode(201)
            .body("user.role", equalTo("fan"))
            .body("user.email", equalTo("rookie@example.com"));

        // Case-insensitive duplicate rejected
        given()
            .contentType(ContentType.JSON)
            .body(Map.of("email", "ROOKIE@example.com", "password", "OtherPass99!", "name", "Clone"))
            .when().post("/api/auth/signup")
            .then().statusCode(409);
    }

    @Test
    void tamperedAndMalformedJwtRejectedWith401() {
        String fakeJwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmYWtlIiwicm9sZSI6ImFkbWluIn0.invalid_sig";

        given().header("Authorization", "Bearer " + fakeJwt)
            .when().get("/api/auth/me").then().statusCode(401);

        given().header("Authorization", "Bearer " + fakeJwt)
            .contentType(ContentType.JSON)
            .body(Map.of("action", "FOUR"))
            .when().post("/api/matches/demo/simulate").then().statusCode(401);

        given().header("Authorization", "Bearer not-even-a-jwt")
            .contentType(ContentType.JSON)
            .body(Map.of("text", "hi"))
            .when().post("/api/matches/demo/chat").then().statusCode(401);
    }

    @Test
    void malformedJsonReturns400Not500() {
        given()
            .contentType(ContentType.JSON)
            .body("{broken-json")
            .when().post("/api/auth/login")
            .then().statusCode(400)
            .body("code", equalTo("INVALID_JSON"));
    }

    @Test
    void cannotSimulateCompletedNonDemoMatch() {
        String adminToken = given()
            .contentType(ContentType.JSON)
            .body(Map.of("email", "admin@test.krikbuzz.live", "password", "TestAdminPassword123!"))
            .when().post("/api/auth/login")
            .then().statusCode(200)
            .extract().path("token");

        given()
            .header("Authorization", "Bearer " + adminToken)
            .contentType(ContentType.JSON)
            .body(Map.of("action", "FOUR"))
            .when().post("/api/matches/nz-pak-2026/simulate")
            .then().statusCode(409)
            .body("code", equalTo("MATCH_COMPLETED"));
    }

    @Test
    void rejectedChatMessageIsNeverPersisted() {
        String token = given()
            .contentType(ContentType.JSON)
            .body(Map.of("email", "modcheck@test.com", "password", "SecurePass123!", "name", "Mod Check"))
            .when().post("/api/auth/signup")
            .then().statusCode(201)
            .extract().path("token");

        String abusive = "You are a stupid fan and total idiot";
        given()
            .header("Authorization", "Bearer " + token)
            .contentType(ContentType.JSON)
            .body(Map.of("text", abusive))
            .when().post("/api/matches/demo/chat")
            .then().statusCode(422);

        String safe = "Respectful cheering for a clean cover drive!";
        given()
            .header("Authorization", "Bearer " + token)
            .contentType(ContentType.JSON)
            .body(Map.of("text", safe))
            .when().post("/api/matches/demo/chat")
            .then().statusCode(201);

        given()
            .when().get("/api/matches/demo/chat")
            .then().statusCode(200)
            .body("text", hasItem(safe))
            .body("text", not(hasItem(abusive)));
    }

    @Test
    void concurrentSequenceAllocationProducesStrictlyUniqueMonotonicSeqs() throws Exception {
        int threads = 10;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();

        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                start.await();
                return ballService.recordDelivery("eng-sa-2026", new BallService.DeliverySpec(
                        "Buttler", "Salt", "Rabada", 1, 0, null, true, false, null, null, "SINGLE"
                )).ball().getSeq();
            }));
        }
        start.countDown();

        List<Integer> seqs = new ArrayList<>();
        for (Future<Integer> f : futures) {
            seqs.add(f.get(10, TimeUnit.SECONDS));
        }
        pool.shutdown();

        Collections.sort(seqs);
        assertEquals(List.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 10), seqs,
                "Concurrent writes must allocate strictly unique, contiguous sequence numbers");
    }

    @Test
    void wideAndNoBallExtrasCountInPredictionScoringButNotLegalBalls() throws Exception {
        String adminToken = given()
            .contentType(ContentType.JSON)
            .body(Map.of("email", "admin@test.krikbuzz.live", "password", "TestAdminPassword123!"))
            .when().post("/api/auth/login")
            .then().statusCode(200)
            .extract().path("token");

        String fanToken = given()
            .contentType(ContentType.JSON)
            .body(Map.of("email", "extrasfan@test.com", "password", "SecurePass123!", "name", "Extras Fan"))
            .when().post("/api/auth/signup")
            .then().statusCode(201)
            .extract().path("token");

        // eng-sa-2026 currently has 10 legal balls (1.4 overs) from previous test — predict over 3 (starts at legalBall 12!)
        given()
            .header("Authorization", "Bearer " + fanToken)
            .contentType(ContentType.JSON)
            .body(Map.of("innings", 1, "over", 3, "bucket", "0-5"))
            .when().post("/api/matches/eng-sa-2026/predictions")
            .then().statusCode(201);

        // Concurrent duplicate race on over 4 for same user -> exactly 1 succeeds (201), 1 fails (409)
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch gate = new CountDownLatch(1);
        Callable<Integer> submit = () -> {
            gate.await();
            return given()
                .header("Authorization", "Bearer " + fanToken)
                .contentType(ContentType.JSON)
                .body(Map.of("innings", 1, "over", 4, "bucket", "6-10"))
                .when().post("/api/matches/eng-sa-2026/predictions")
                .getStatusCode();
        };
        Future<Integer> r1 = pool.submit(submit);
        Future<Integer> r2 = pool.submit(submit);
        gate.countDown();
        int s1 = r1.get(5, TimeUnit.SECONDS);
        int s2 = r2.get(5, TimeUnit.SECONDS);
        pool.shutdown();
        assertTrue((s1 == 201 && s2 == 409) || (s1 == 409 && s2 == 201),
                "Concurrent duplicate prediction must allow exactly one 201 and reject the other with 409 (got " + s1 + ", " + s2 + ")");

        // Finish over 2 (2 deterministic legal deliveries -> 12 legal = 2.0 overs)
        given().header("Authorization", "Bearer " + adminToken).contentType(ContentType.JSON)
            .body(Map.of("action", "FOUR", "count", 2))
            .when().post("/api/matches/eng-sa-2026/simulate").then().statusCode(200);

        // Over 3 starts: bowl WIDE (1 extra) + NO_BALL (1 bat + 1 extra = 2 runs) -> total 3 runs, STILL 0 legal balls!
        given().header("Authorization", "Bearer " + adminToken).contentType(ContentType.JSON)
            .body(Map.of("action", "WIDE", "count", 1))
            .when().post("/api/matches/eng-sa-2026/simulate").then().statusCode(200);
        given().header("Authorization", "Bearer " + adminToken).contentType(ContentType.JSON)
            .body(Map.of("action", "NO_BALL", "count", 1))
            .when().post("/api/matches/eng-sa-2026/simulate").then().statusCode(200);

        // Verify overs stayed at 2.0 (wides and no-balls are NOT legal!)
        given().when().get("/api/matches/eng-sa-2026")
            .then().statusCode(200)
            .body("match.overs", equalTo("2.0"))
            .body("match.legalBalls", equalTo(12));

        // Now over 3 prediction MUST be locked (409) even though legalBalls is still 12!
        String lateFan = given()
            .contentType(ContentType.JSON)
            .body(Map.of("email", "latefan@test.com", "password", "SecurePass123!", "name", "Late Fan"))
            .when().post("/api/auth/signup")
            .then().statusCode(201).extract().path("token");
        given().header("Authorization", "Bearer " + lateFan).contentType(ContentType.JSON)
            .body(Map.of("innings", 1, "over", 3, "bucket", "11+"))
            .when().post("/api/matches/eng-sa-2026/predictions")
            .then().statusCode(409);

        // Finish over 3 with 6 legal FOURs (24 runs) + 3 extra runs already = 27 runs -> bucket "11+"
        // Fan predicted "0-5" -> far bucket -> 0 points!
        given().header("Authorization", "Bearer " + adminToken).contentType(ContentType.JSON)
            .body(Map.of("action", "FOUR", "count", 6))
            .when().post("/api/matches/eng-sa-2026/simulate").then().statusCode(200);

        given().header("Authorization", "Bearer " + fanToken)
            .when().get("/api/matches/eng-sa-2026/predictions/me")
            .then().statusCode(200)
            .body("find { it.over == 3 }.status", equalTo("SCORED"))
            .body("find { it.over == 3 }.actualRuns", equalTo(27))
            .body("find { it.over == 3 }.actualBucket", equalTo("11+"))
            .body("find { it.over == 3 }.points", equalTo(0));
    }

    @Test
    void multipleWebSocketClientsReplayFromDifferentSinceCursorsWithoutDupes() throws Exception {
        String adminToken = given()
            .contentType(ContentType.JSON)
            .body(Map.of("email", "admin@test.krikbuzz.live", "password", "TestAdminPassword123!"))
            .when().post("/api/auth/login")
            .then().statusCode(200).extract().path("token");

        // Ensure demo has at least 4 balls
        int latest = given().header("Authorization", "Bearer " + adminToken).contentType(ContentType.JSON)
            .body(Map.of("action", "FOUR", "count", 4))
            .when().post("/api/matches/demo/simulate")
            .then().statusCode(200).extract().path("latestSeq");

        StandardWebSocketClient client = new StandardWebSocketClient();
        List<Integer> c1Seqs = new CopyOnWriteArrayList<>();
        List<Integer> c2Seqs = new CopyOnWriteArrayList<>();
        CountDownLatch l1 = new CountDownLatch(latest);     // since=0
        CountDownLatch l2 = new CountDownLatch(2);          // since=latest-2

        WebSocketSession s1 = client.execute(new TextWebSocketHandler() {
            @Override
            protected void handleTextMessage(WebSocketSession s, TextMessage m) throws Exception {
                JsonNode n = mapper.readTree(m.getPayload());
                if ("ball".equals(n.path("type").asText())) {
                    c1Seqs.add(n.path("seq").asInt());
                    l1.countDown();
                }
            }
        }, URI.create("ws://localhost:" + port + "/ws?matchId=demo&since=0").toString()).get(5, TimeUnit.SECONDS);

        WebSocketSession s2 = client.execute(new TextWebSocketHandler() {
            @Override
            protected void handleTextMessage(WebSocketSession s, TextMessage m) throws Exception {
                JsonNode n = mapper.readTree(m.getPayload());
                if ("ball".equals(n.path("type").asText())) {
                    c2Seqs.add(n.path("seq").asInt());
                    l2.countDown();
                }
            }
        }, URI.create("ws://localhost:" + port + "/ws?matchId=demo&since=" + (latest - 2)).toString()).get(5, TimeUnit.SECONDS);

        assertTrue(l1.await(5, TimeUnit.SECONDS));
        assertTrue(l2.await(5, TimeUnit.SECONDS));
        s1.close();
        s2.close();

        assertEquals(latest, c1Seqs.size());
        assertEquals(List.of(latest - 1, latest), c2Seqs);
    }
}
