package com.testnexus.websocket;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class ExamTimerStore {
    private static final Logger log = LoggerFactory.getLogger(ExamTimerStore.class);
    private final Map<String, ExamSession> sessions = new ConcurrentHashMap<>();

    public record ExamSession(long startEpochSecond, int durationSeconds) {}

    public void startSession(Long examId, Long studentId, int durationMinutes) {
        sessions.put(key(examId, studentId), new ExamSession(Instant.now().getEpochSecond(), durationMinutes * 60));
        log.info("Timer started: exam={} student={} duration={}min", examId, studentId, durationMinutes);
    }

    public long getRemainingSeconds(Long examId, Long studentId) {
        ExamSession session = sessions.get(key(examId, studentId));
        if (session == null) return -1;
        return Math.max(0, session.durationSeconds() - (Instant.now().getEpochSecond() - session.startEpochSecond()));
    }

    public boolean hasSession(Long examId, Long studentId) { return sessions.containsKey(key(examId, studentId)); }
    public void endSession(Long examId, Long studentId) { sessions.remove(key(examId, studentId)); }
    public Map<String, ExamSession> getAllSessions() { return Map.copyOf(sessions); }
    private String key(Long examId, Long studentId) { return examId + ":" + studentId; }
}
