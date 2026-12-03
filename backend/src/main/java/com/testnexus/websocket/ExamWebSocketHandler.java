package com.testnexus.websocket;

import com.testnexus.entity.ActivityLog;
import com.testnexus.entity.ActivityLog.EventType;
import com.testnexus.entity.Exam;
import com.testnexus.entity.User;
import com.testnexus.repository.ActivityLogRepository;
import com.testnexus.repository.ExamRepository;
import com.testnexus.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class ExamWebSocketHandler {
    private static final Logger log = LoggerFactory.getLogger(ExamWebSocketHandler.class);
    private final SimpMessagingTemplate messagingTemplate;
    private final ActivityLogRepository activityLogRepository;
    private final ExamRepository examRepository;
    private final UserRepository userRepository;

    public ExamWebSocketHandler(SimpMessagingTemplate messagingTemplate, ActivityLogRepository activityLogRepository,
                                 ExamRepository examRepository, UserRepository userRepository) {
        this.messagingTemplate = messagingTemplate; this.activityLogRepository = activityLogRepository;
        this.examRepository = examRepository; this.userRepository = userRepository;
    }

    @MessageMapping("/exam.event")
    public void handleExamEvent(@Payload ExamSessionMessage message) {
        switch (message.getType()) {
            case "TAB_SWITCH"      -> handleTabSwitch(message);
            case "FULLSCREEN_EXIT" -> handleFullscreenExit(message);
            case "PING"            -> handlePing(message);
            default -> log.warn("Unknown WS event type: {}", message.getType());
        }
    }

    private void handleTabSwitch(ExamSessionMessage message) {
        logActivity(message.getExamId(), message.getStudentId(), EventType.TAB_SWITCH, "Tab switch #" + message.getViolationCount());
        broadcastToAdmin(message.getExamId(), message);
        int limit = examRepository.findById(message.getExamId()).map(Exam::getMaxTabSwitches).orElse(5);
        if (message.getViolationCount() != null && message.getViolationCount() >= limit) {
            logActivity(message.getExamId(), message.getStudentId(), EventType.TAB_LIMIT_EXCEEDED, "Exceeded " + limit + " tab switches");
            sendToStudent(message.getStudentId(), ExamSessionMessage.builder().type("FORCE_SUBMIT")
                    .examId(message.getExamId()).studentId(message.getStudentId()).reason("tabLimit")
                    .detail("Exceeded " + limit + " tab switches").build());
        }
    }

    private void handleFullscreenExit(ExamSessionMessage message) {
        logActivity(message.getExamId(), message.getStudentId(), EventType.FULLSCREEN_EXIT, null);
        broadcastToAdmin(message.getExamId(), message);
    }

    private void handlePing(ExamSessionMessage message) {
        sendToStudent(message.getStudentId(), ExamSessionMessage.builder().type("PONG")
                .examId(message.getExamId()).studentId(message.getStudentId()).build());
    }

    public void sendTimerSync(Long examId, Long studentId, long remainingSeconds) {
        sendToStudent(studentId, ExamSessionMessage.builder().type("TIMER_SYNC")
                .examId(examId).studentId(studentId).remainingSeconds(remainingSeconds).build());
        if (remainingSeconds <= 0)
            sendToStudent(studentId, ExamSessionMessage.builder().type("FORCE_SUBMIT")
                    .examId(examId).studentId(studentId).reason("timeout").detail("Exam time expired").build());
    }

    public void sendFaceAlert(Long examId, Long studentId, String faceStatus) {
        logActivity(examId, studentId, faceStatus.equals("no_face") ? EventType.NO_FACE : EventType.MULTI_FACE, faceStatus);
        ExamSessionMessage alert = ExamSessionMessage.builder().type("FACE_ALERT")
                .examId(examId).studentId(studentId).faceStatus(faceStatus).build();
        broadcastToAdmin(examId, alert); sendToStudent(studentId, alert);
    }

    private void broadcastToAdmin(Long examId, ExamSessionMessage message) {
        messagingTemplate.convertAndSend("/topic/exam/" + examId, message);
    }

    private void sendToStudent(Long studentId, ExamSessionMessage message) {
        messagingTemplate.convertAndSend("/topic/student/" + studentId, message);
    }

    private void logActivity(Long examId, Long studentId, EventType type, String detail) {
        try {
            Exam exam = examRepository.findById(examId).orElseThrow(() -> new EntityNotFoundException("Exam not found"));
            User student = userRepository.findById(studentId).orElseThrow(() -> new EntityNotFoundException("User not found"));
            activityLogRepository.save(ActivityLog.builder().exam(exam).student(student).eventType(type).detail(detail).build());
        } catch (Exception e) { log.error("Failed to log activity: {}", e.getMessage()); }
    }
}
