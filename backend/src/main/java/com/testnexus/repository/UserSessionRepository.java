package com.testnexus.repository;

import com.testnexus.entity.UserSession;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserSessionRepository extends JpaRepository<UserSession, Long> {
    Optional<UserSession> findByUserId(Long userId);
    List<UserSession> findAllByUserId(Long userId);
    boolean existsByUserIdAndSessionId(Long userId, String sessionId);
    void deleteByUserId(Long userId);
}
