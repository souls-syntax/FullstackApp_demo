package com.testnexus.controller;

import com.testnexus.dto.AuthDto;
import com.testnexus.entity.User;
import com.testnexus.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody AuthDto.LoginRequest req) {
        try {
            return ResponseEntity.ok(authService.login(req));
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid email or password."));
        }
    }

    // NOTE: TestNexus has no public sign-up. Faculty and Student accounts are
    // created
    // exclusively by the Head Admin (see UserController — single + bulk create,
    // Phase 2).
    // /register kept disabled here rather than removed, in case a future
    // admin-invite
    // flow needs to reuse AuthService.register().
    @PostMapping("/register")
    public ResponseEntity<?> register() {
        return ResponseEntity.status(403)
                .body(Map.of("error", "Self-registration is disabled. Accounts are created by the Head Admin."));
    }

    @GetMapping("/validate")
    public ResponseEntity<?> validate() {
        return ResponseEntity.ok(Map.of("valid", true));
    }

    // Issues a new access token from a still-valid refresh token, without a full
    // re-login.
    @PostMapping("/refresh-token")
    public ResponseEntity<?> refreshToken(@Valid @RequestBody AuthDto.RefreshRequest req) {
        try {
            return ResponseEntity.ok(authService.refresh(req.getRefreshToken()));
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(401).body(Map.of("error", e.getMessage()));
        }
    }

    // Ends the current session server-side (Single Active Session row + refresh
    // token),
    // not just a client-side token clear.
    @PostMapping("/logout")
    public ResponseEntity<?> logout(@AuthenticationPrincipal User user) {
        authService.logout(user);
        return ResponseEntity.ok(Map.of("success", true));
    }

    // Functionally identical to /logout under the current single-session design
    // (there's
    // only ever one active session per account) — kept as its own endpoint since
    // the SRS/SDD
    // document it separately, and it reads more clearly at a force-logout call
    // site.
    @PostMapping("/logout-all")
    public ResponseEntity<?> logoutAll(@AuthenticationPrincipal User user) {
        authService.logout(user);
        return ResponseEntity.ok(Map.of("success", true));
    }
}
