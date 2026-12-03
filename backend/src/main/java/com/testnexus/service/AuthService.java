package com.testnexus.service;

import com.testnexus.dto.AuthDto;
import com.testnexus.entity.RefreshToken;
import com.testnexus.entity.User;
import com.testnexus.entity.User.Role;
import com.testnexus.entity.UserSession;
import com.testnexus.exception.UserAlreadyLoggedInException;
import com.testnexus.repository.RefreshTokenRepository;
import com.testnexus.repository.UserRepository;
import com.testnexus.repository.UserSessionRepository;
import com.testnexus.security.JwtUtil;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;

@Service
public class AuthService {
    private static final long REFRESH_TOKEN_DAYS = 7;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final UserSessionRepository userSessionRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditLogService auditLogService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil, AuthenticationManager authenticationManager,
            UserSessionRepository userSessionRepository, RefreshTokenRepository refreshTokenRepository,
            AuditLogService auditLogService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.authenticationManager = authenticationManager;
        this.userSessionRepository = userSessionRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.auditLogService = auditLogService;
    }

    // Any new login replaces the previous session entirely — enforces Single Active
    // Session.
    @Transactional
    public AuthDto.AuthResponse login(AuthDto.LoginRequest req) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword()));
        User user = (User) auth.getPrincipal();

        // Single Active Session (Faculty & Student only)
        // Head Admin is allowed to sign in from multiple devices.
        if (user.getRole() != Role.ROLE_SUPERADMIN && userSessionRepository.findByUserId(user.getId()).isPresent()) {
            throw new UserAlreadyLoggedInException(
                "This account is already logged in on another device.\n" +
                "Please log out from the active session before signing in again."
            );
        }
        String sessionId = jwtUtil.generateOpaqueId();
        startNewSession(user, sessionId);
        String refreshToken = issueRefreshToken(user);
        auditLogService.log(user, "LOGIN", "User", user.getId(), null, null);
        return buildResponse(
                jwtUtil.generateToken(user, sessionId),
                refreshToken,
                user);
    }

    public AuthDto.AuthResponse register(AuthDto.RegisterRequest req) {
        if (userRepository.existsByEmail(req.getEmail()))
            throw new IllegalArgumentException("Email is already registered");
        User user = User.builder().name(req.getName()).email(req.getEmail())
                .password(passwordEncoder.encode(req.getPassword()))
                .role(Role.ROLE_STUDENT).branch(req.getBranch()).year(req.getYear()).build();
        userRepository.save(user);
        String sessionId = jwtUtil.generateOpaqueId();
        startNewSession(user, sessionId);
        String refreshToken = issueRefreshToken(user);
        return buildResponse(jwtUtil.generateToken(user, sessionId), refreshToken, user);
    }

    // Issues a new access token from a still-valid refresh token, without requiring
    // a full re-login. Does not touch the active session — only the access token is
    // renewed.
    public AuthDto.RefreshResponse refresh(String refreshTokenValue) {
        RefreshToken stored = refreshTokenRepository.findByToken(refreshTokenValue)
                .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));
        if (!stored.isValid())
            throw new BadCredentialsException("Refresh token has expired or been revoked");
        User user = userRepository.findById(stored.getUserId())
                .orElseThrow(() -> new BadCredentialsException("Account no longer exists"));
        String sessionId = userSessionRepository.findByUserId(user.getId())
                .map(UserSession::getSessionId)
                .orElseGet(() -> {
                    String newSessionId = jwtUtil.generateOpaqueId();
                    startNewSession(user, newSessionId);
                    return newSessionId;
                });
        return new AuthDto.RefreshResponse(jwtUtil.generateToken(user, sessionId));
    }

    // Ends this user's active session and revokes their refresh token — after this,
    // both the access token in hand and any refresh token are rejected everywhere.
    @Transactional
    public void logout(User user) {
        userSessionRepository.deleteByUserId(user.getId());
        refreshTokenRepository.deleteByUserId(user.getId());
        auditLogService.log(user, "LOGOUT", "User", user.getId(), null, null);
    }

    private void startNewSession(User user, String sessionId) {
        // Faculty & Student -> Single Active Session
        if (user.getRole() != Role.ROLE_SUPERADMIN) {
            userSessionRepository.deleteByUserId(user.getId());
        }

        // Head Admin -> Keep all sessions
        userSessionRepository.save(new UserSession(user.getId(), sessionId, null, null));
    }

    private String issueRefreshToken(User user) {
        refreshTokenRepository.deleteByUserId(user.getId());
        String token = jwtUtil.generateOpaqueId();
        refreshTokenRepository
                .save(new RefreshToken(user.getId(), token, LocalDateTime.now().plusDays(REFRESH_TOKEN_DAYS)));
        return token;
    }

    private String frontendRole(Role role) {
        return switch (role) {
            case ROLE_SUPERADMIN -> "superadmin";
            case ROLE_FACULTY -> "faculty";
            case ROLE_STUDENT -> "student";
        };
    }

    private AuthDto.AuthResponse buildResponse(String token, String refreshToken, User user) {
        return new AuthDto.AuthResponse(
                token, refreshToken, user.getId(), user.getName(), user.getEmail(), frontendRole(user.getRole()),
                user.getBranch(), user.getYear(), user.getRoll(), user.getDept(), user.getSubject(),
                user.getInstitute(), user.getPhone(), user.isMustChangePassword(), user.isCanEditProfile());
    }
}
