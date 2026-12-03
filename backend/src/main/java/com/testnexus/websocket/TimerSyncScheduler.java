package com.testnexus.websocket;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class TimerSyncScheduler {
    private final ExamTimerStore timerStore;
    private final ExamWebSocketHandler wsHandler;

    public TimerSyncScheduler(ExamTimerStore timerStore, ExamWebSocketHandler wsHandler) {
        this.timerStore = timerStore; this.wsHandler = wsHandler;
    }

    @Scheduled(fixedRate = 5000)
    public void syncTimers() {
        timerStore.getAllSessions().forEach((key, session) -> {
            String[] parts = key.split(":");
            Long examId = Long.parseLong(parts[0]); Long studentId = Long.parseLong(parts[1]);
            long remaining = timerStore.getRemainingSeconds(examId, studentId);
            wsHandler.sendTimerSync(examId, studentId, remaining);
            if (remaining <= 0) timerStore.endSession(examId, studentId);
        });
    }
}
