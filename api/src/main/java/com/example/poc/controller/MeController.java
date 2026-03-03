package com.example.poc.controller;

import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class MeController {

    @GetMapping("/me")
    public Map<String, String> me(@AuthenticationPrincipal Jwt jwt) {
        String userId = jwt.getSubject();
        String email = jwt.getClaimAsString("email");
        String orgId = jwt.getClaimAsString("org_id");

        String displayEmail = email != null ? email : userId;

        return Map.of(
            "message", "Hello, " + displayEmail + "! You're authenticated as WorkOS user " + userId + ".",
            "userId", userId != null ? userId : "",
            "email", email != null ? email : "",
            "orgId", orgId != null ? orgId : ""
        );
    }
}
