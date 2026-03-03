package com.example.poc.controller;

import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final RestClient restClient = RestClient.create();

    @Value("${WORKOS_CLIENT_ID}")
    private String clientId;

    @Value("${WORKOS_API_KEY}")
    private String apiKey;

    /**
     * Exchanges a WorkOS authorization code for an access token server-side.
     * This avoids the CORS issue that occurs when the browser tries to call
     * the WorkOS authenticate endpoint directly.
     */
    @PostMapping("/callback")
    public Map<String, Object> callback(@RequestBody Map<String, String> body) {
        String code = body.get("code");

        @SuppressWarnings("unchecked")
        Map<String, Object> workosResponse = restClient.post()
            .uri("https://api.workos.com/user_management/authenticate")
            .contentType(MediaType.APPLICATION_JSON)
            .body(Map.of(
                "grant_type", "authorization_code",
                "code", code,
                "client_id", clientId,
                "client_secret", apiKey
            ))
            .retrieve()
            .body((Class<Map<String, Object>>) (Class<?>) Map.class);

        // Return the access token (and any other fields) to the Angular client
        return workosResponse;
    }
}
