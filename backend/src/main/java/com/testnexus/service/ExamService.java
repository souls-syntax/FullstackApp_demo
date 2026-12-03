package com.testnexus.service;

import com.testnexus.dto.ExamDto;
import com.testnexus.dto.QuestionDto;
import com.testnexus.entity.ActivityLog;
import com.testnexus.entity.ActivityLog.EventType;
import com.testnexus.entity.Exam;
import com.testnexus.entity.Exam.ExamStatus;
import com.testnexus.entity.ExamResult;
import com.testnexus.entity.Question;
import com.testnexus.entity.User;
import com.testnexus.entity.User.Role;
import com.testnexus.repository.ActivityLogRepository;
import com.testnexus.repository.ExamRepository;
import com.testnexus.repository.ExamResultRepository;
import com.testnexus.repository.QuestionRepository;
import com.testnexus.util.ShuffleUtil;
import com.testnexus.websocket.ExamTimerStore;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class ExamService {
    private static final Logger log = LoggerFactory.getLogger(ExamService.class);
    private final ExamRepository examRepository;
    private final QuestionRepository questionRepository;
    private final ExamResultRepository examResultRepository;
    private final ActivityLogRepository activityLogRepository;
    private final QuestionService questionService;
    private final GradingService gradingService;
    private final ExamTimerStore examTimerStore;
    private final ObjectMapper objectMapper;
    private final AuditLogService auditLogService;

    public ExamService(ExamRepository examRepository, QuestionRepository questionRepository,
                       ExamResultRepository examResultRepository, ActivityLogRepository activityLogRepository,
                       QuestionService questionService, GradingService gradingService,
                       ExamTimerStore examTimerStore, ObjectMapper objectMapper, AuditLogService auditLogService) {
        this.examRepository = examRepository; this.questionRepository = questionRepository;
        this.examResultRepository = examResultRepository; this.activityLogRepository = activityLogRepository;
        this.questionService = questionService; this.gradingService = gradingService;
        this.examTimerStore = examTimerStore; this.objectMapper = objectMapper;
        this.auditLogService = auditLogService;
    }

    // ---------- Create / Update / Draft-Approval workflow ----------

    public ExamDto.Response create(ExamDto.Request req, User author) {
        ExamStatus status = ExamStatus.DRAFT;
        Exam exam = Exam.builder().title(req.getTitle()).description(req.getDescription()).mode(req.getMode()).duration(req.getDuration())
                .startTime(req.getStartTime()).endTime(req.getEndTime())
                .showResult(req.isShowResult()).showCertificate(req.isShowCertificate()).isFinalExam(req.isFinalExam())
                .randomizeQ(req.isRandomizeQ()).randomizeOpts(req.isRandomizeOpts())
                .webcamEnabled(req.isWebcamEnabled()).maxTabSwitches(req.getMaxTabSwitches()).lateJoinCapEnabled(req.isLateJoinCapEnabled())
                .negativeMarking(req.isNegativeMarking()).negativeMarkPercent(req.getNegativeMarkPercent()).passingMarks(req.getPassingMarks())
                .scheduledAt(req.getScheduledAt())
                .mcqQuestionIds(toJson(req.getMcqQuestionIds())).codingQuestionIds(toJson(req.getCodingQuestionIds()))
                .sqlQuestionIds(toJson(req.getSqlQuestionIds())).webDevQuestionIds(toJson(req.getWebDevQuestionIds()))
                .randomizeMcqCount(req.getRandomizeMcqCount()).randomizeCodingCount(req.getRandomizeCodingCount())
                .status(status).createdBy(author).build();
        Exam saved = examRepository.save(exam);
        auditLogService.log(author, "CREATE", "Exam", saved.getId(), null, saved.getTitle() + " (" + status + ")");
        return toResponse(saved, null);
    }

    /** Faculty may only edit their own exam, and only while it's DRAFT or REJECTED (not once live/pending/closed). */
    public ExamDto.Response update(Long id, ExamDto.Request req, User actor) {
        Exam exam = findOrThrow(id);
        assertOwnerOrSuperAdmin(exam, actor);
        if (exam.getStatus() != ExamStatus.DRAFT && exam.getStatus() != ExamStatus.REJECTED)
            throw new IllegalStateException("Only DRAFT or REJECTED exams can be edited. Close/duplicate this exam instead.");
        exam.setTitle(req.getTitle()); exam.setDescription(req.getDescription()); exam.setMode(req.getMode()); exam.setDuration(req.getDuration());
        exam.setStartTime(req.getStartTime()); exam.setEndTime(req.getEndTime());
        exam.setShowResult(req.isShowResult()); exam.setShowCertificate(req.isShowCertificate()); exam.setFinalExam(req.isFinalExam());
        exam.setRandomizeQ(req.isRandomizeQ()); exam.setRandomizeOpts(req.isRandomizeOpts());
        exam.setWebcamEnabled(req.isWebcamEnabled()); exam.setMaxTabSwitches(req.getMaxTabSwitches()); exam.setLateJoinCapEnabled(req.isLateJoinCapEnabled());
        exam.setNegativeMarking(req.isNegativeMarking()); exam.setNegativeMarkPercent(req.getNegativeMarkPercent()); exam.setPassingMarks(req.getPassingMarks());
        exam.setScheduledAt(req.getScheduledAt());
        exam.setMcqQuestionIds(toJson(req.getMcqQuestionIds())); exam.setCodingQuestionIds(toJson(req.getCodingQuestionIds()));
        exam.setSqlQuestionIds(toJson(req.getSqlQuestionIds())); exam.setWebDevQuestionIds(toJson(req.getWebDevQuestionIds()));
        exam.setRandomizeMcqCount(req.getRandomizeMcqCount()); exam.setRandomizeCodingCount(req.getRandomizeCodingCount());
        if (exam.getStatus() == ExamStatus.REJECTED) {
            exam.setReviewedBy(null);
            exam.setApprovedAt(null);
            exam.setRejectReason(null);
        }
        Exam saved = examRepository.save(exam);
        auditLogService.log(actor, "UPDATE", "Exam", saved.getId(), null, saved.getTitle());
        return toResponse(saved, null);
    }

    public ExamDto.Response submitForApproval(Long id, User actor) {
        Exam exam = findOrThrow(id);
        assertOwnerOrSuperAdmin(exam, actor);
        if (exam.getStatus() != ExamStatus.DRAFT && exam.getStatus() != ExamStatus.REJECTED)
            throw new IllegalStateException("Only DRAFT or REJECTED exams can be submitted for approval");
        exam.setStatus(ExamStatus.PENDING_APPROVAL);
        exam.setReviewedBy(null);
        exam.setApprovedAt(null);
        exam.setRejectReason(null);
        auditLogService.log( actor, "SUBMIT_FOR_APPROVAL", "Exam", exam.getId(), "DRAFT", "PENDING_APPROVAL");
        return toResponse(examRepository.save(exam), null);
    }

    @Transactional
    public ExamDto.Response selfApprove(Long id, User actor) {
        Exam exam = findOrThrow(id);
        assertOwnerOrSuperAdmin(exam, actor);
        if (actor.getRole() != Role.ROLE_FACULTY)
            throw new AccessDeniedException("Only Faculty can self approve Internal Exams.");
        if (exam.isFinalExam()) 
            throw new IllegalStateException( "Final Exams must be submitted for Head Admin approval.");
        if (exam.getStatus() != ExamStatus.DRAFT && exam.getStatus() != ExamStatus.REJECTED) 
            throw new IllegalStateException( "Only Draft or Rejected exams can be self approved.");
        String oldStatus = exam.getStatus().name();
        exam.setStatus(ExamStatus.PUBLISHED);
        exam.setReviewedBy(actor);
        exam.setApprovedAt(LocalDateTime.now());
        exam.setRejectReason(null);
        auditLogService.log( actor, "SELF_APPROVE", "Exam", exam.getId(), oldStatus, "PUBLISHED");
        return toResponse(examRepository.save(exam), null);
    }

    // Head Admin approves Internal and Final exams.
    public ExamDto.Response approve(Long id, User reviewer) {
        Exam exam = findOrThrow(id);
        if (exam.getStatus() != ExamStatus.PENDING_APPROVAL)
            throw new IllegalStateException("Only exams pending approval can be approved");
        String oldStatus = exam.getStatus().name();
        exam.setStatus(ExamStatus.PUBLISHED);
        exam.setReviewedBy(reviewer);
        exam.setApprovedAt(LocalDateTime.now());
        exam.setRejectReason(null);
        auditLogService.log(reviewer, "APPROVE", "Exam", exam.getId(), oldStatus, "PUBLISHED");
        return toResponse(examRepository.save(exam), null);
    }

    public ExamDto.Response reject(Long id, User reviewer, String reason) {
        Exam exam = findOrThrow(id);
        if (exam.getStatus() != ExamStatus.PENDING_APPROVAL)
            throw new IllegalStateException("Only exams pending approval can be rejected");
        String oldStatus = exam.getStatus().name();
        exam.setStatus(ExamStatus.REJECTED);
        exam.setReviewedBy(reviewer);
        exam.setApprovedAt(null);
        exam.setRejectReason(reason == null || reason.isBlank() ? "No reason provided" : reason);
        auditLogService.log(reviewer, "REJECT", "Exam", exam.getId(), oldStatus, "REJECTED (" + exam.getRejectReason() + ")");
        return toResponse(examRepository.save(exam), null);
    }

    // Opens/closes an exam and returns the updated exam for the frontend to refresh with.
    public ExamDto.Response setStatus(Long id, ExamStatus status, User actor) {
        Exam e = findOrThrow(id);
        assertOwnerOrSuperAdmin(e, actor);
        e.setStatus(status);
        return toResponse(examRepository.save(e), null);
    }

    // Flips result visibility and cascades it to already-submitted results too, since each
    // result snapshots showResult at submission time.
    @Transactional
    public ExamDto.Response toggleShowResult(Long id, User actor) {
        Exam e = findOrThrow(id);
        assertOwnerOrSuperAdmin(e, actor);
        boolean newValue = !e.isShowResult();
        e.setShowResult(newValue);
        List<ExamResult> results = examResultRepository.findByExamId(id);
        results.forEach(r -> r.setShowResult(newValue));
        examResultRepository.saveAll(results);
        return toResponse(examRepository.save(e), null);
    }

    // Attaches bulk-uploaded MCQ questions to an exam; allowed on any non-closed exam.
    public ExamDto.Response appendMcqQuestions(Long id, List<Long> newQuestionIds, User actor) {
        Exam e = findOrThrow(id);
        assertOwnerOrSuperAdmin(e, actor);
        if (e.getStatus() == ExamStatus.COMPLETED) throw new IllegalStateException("Cannot add questions to a completed exam");
        List<Long> current = new ArrayList<>(parseIds(e.getMcqQuestionIds()));
        for (Long qid : newQuestionIds) if (!current.contains(qid)) current.add(qid);
        e.setMcqQuestionIds(toJson(current));
        return toResponse(examRepository.save(e), null);
    }

    // Deletes an exam and its activity logs. Results are cascade-deleted via JPA unless they
    // exist, in which case only the Head Admin may force the delete; faculty are pointed at
    // close() instead to preserve student grade history.
    @Transactional
    public void delete(Long id, User actor) {
        Exam e = findOrThrow(id);
        assertOwnerOrSuperAdmin(e, actor);
        if (!e.getResults().isEmpty() && actor.getRole() != Role.ROLE_SUPERADMIN)
            throw new IllegalStateException("Cannot delete an exam that already has submitted results. Close it instead to stop new attempts, or ask the Head Admin to force-delete it.");
        activityLogRepository.deleteAll(activityLogRepository.findByExamId(id));
        auditLogService.log(actor, "DELETE", "Exam", id, e.getTitle(), null);
        examRepository.delete(e);
    }

    private void assertOwnerOrSuperAdmin(Exam exam, User actor) {
        boolean owner = exam.getCreatedBy() != null && exam.getCreatedBy().getId().equals(actor.getId());
        if (!owner && actor.getRole() != Role.ROLE_SUPERADMIN)
            throw new AccessDeniedException("Only the exam's creator or the Head Admin can manage this exam");
    }

    // ---------- Reads ----------

    /** Faculty see only their own exams (all statuses); Head Admin sees every exam. */
    public List<ExamDto.Response> getAllForAdmin(User actor) {
        List<Exam> exams = actor.getRole() == Role.ROLE_SUPERADMIN ? examRepository.findAll() : examRepository.findByCreatedById(actor.getId());
        return exams.stream().map(e -> toResponse(e, null)).toList();
    }

    public List<ExamDto.Response> getFacultyDrafts(User faculty) {
        return examRepository.findByCreatedByIdAndStatusIn( faculty.getId(), 
        List.of( ExamStatus.DRAFT, ExamStatus.REJECTED)).stream().map(e -> toResponse(e, null)).toList();
    }

    /** Peer-approval queue: every PENDING_APPROVAL exam, from any faculty (including the viewer's own). */
    public List<ExamDto.Response> getPendingApproval() {
        return examRepository.findByStatusOrderByCreatedAtAsc(ExamStatus.PENDING_APPROVAL).stream().map(e -> toResponse(e, null)).toList();
    }

    public List<ExamDto.Response> getActiveForStudent() {
        LocalDateTime now = LocalDateTime.now();
        return examRepository.findAll().stream()
                .filter(e -> e.getStatus() == ExamStatus.PUBLISHED)
                .filter(e -> e.getStartTime() != null && !now.isBefore(e.getStartTime()))
                .filter(e -> e.getEndTime() != null && !now.isAfter(e.getEndTime()))
                .map(e -> toResponse(e, null))
                .toList();
    }

    public ExamDto.Response getById(Long id, Long studentIdOrNull) { return toResponse(findOrThrow(id), studentIdOrNull); }

    // Starts an attempt: registers the server-side timer and returns the exam with this
    // student's randomized question/option order applied.
    @Transactional
    public ExamDto.StartResponse startAttempt(Long examId, User student) {
        LocalDateTime now = LocalDateTime.now();
        Exam exam = findOrThrow(examId);
        if (exam.getStatus() != ExamStatus.PUBLISHED) throw new IllegalStateException("This exam is not currently active");
        if (exam.getStartTime() == null || exam.getEndTime() == null || now.isBefore(exam.getStartTime()) || now.isAfter(exam.getEndTime())) {
            throw new IllegalStateException("This exam is not currently active");
        }
        if (examResultRepository.existsByExamIdAndStudentId(examId, student.getId()))
            throw new IllegalStateException("You have already submitted this exam");

        boolean lateJoin = false;
        int minutes = exam.getDuration();
        if (!examTimerStore.hasSession(examId, student.getId())) {
            if (exam.isLateJoinCapEnabled() && exam.getEndTime() != null && now.isAfter(exam.getStartTime() != null ? exam.getStartTime() : now)) {
                long minutesLeft = ChronoUnit.MINUTES.between(now, exam.getEndTime());
                if (minutesLeft < minutes) { minutes = (int) Math.max(0, minutesLeft); lateJoin = true; }
            }
            examTimerStore.startSession(examId, student.getId(), minutes);
            if (lateJoin) activityLogRepository.save(ActivityLog.builder().exam(exam).student(student)
                    .eventType(EventType.LATE_JOIN).detail("Joined late; time capped to " + minutes + " min").build());
        }
        long remaining = examTimerStore.getRemainingSeconds(examId, student.getId());
        return new ExamDto.StartResponse(toResponse(exam, student.getId()), remaining, lateJoin);
    }

    @Transactional
    public ExamResult submit(Long examId, User student, ExamDto.SubmitRequest req) {
        Exam exam = findOrThrow(examId);
        if (examResultRepository.existsByExamIdAndStudentId(examId, student.getId()))
            throw new IllegalArgumentException("You have already submitted this exam");
        GradingService.GradingResult grading = gradingService.grade(exam, req, student.getId());
        String faceViolationsJson = "{}";
        if (req.getFaceViolations() != null) {
            try { faceViolationsJson = objectMapper.writeValueAsString(req.getFaceViolations()); } catch (Exception ignored) {}
        }
        String mcqAnswersJson = null;
        if (req.getMcqAnswers() != null) {
            try { mcqAnswersJson = objectMapper.writeValueAsString(req.getMcqAnswers()); } catch (Exception ignored) {}
        }
        String reviewsJson = null;
        if (req.getReviewedQuestionIds() != null) {
            try { reviewsJson = objectMapper.writeValueAsString(req.getReviewedQuestionIds()); } catch (Exception ignored) {}
        }
        String questionTimesJson = null;
        if (req.getQuestionTimes() != null) {
            try { questionTimesJson = objectMapper.writeValueAsString(req.getQuestionTimes()); } catch (Exception ignored) {}
        }
        String answerSnapshot = req.getAnswerSnapshot();
        if (grading.executionDetails != null && !grading.executionDetails.isEmpty()) {
            try {
                Map<String, Object> snapshot = answerSnapshot != null
                        ? objectMapper.readValue(answerSnapshot, new TypeReference<Map<String, Object>>() {})
                        : new java.util.HashMap<>();
                snapshot.put("executionDetails", grading.executionDetails);
                answerSnapshot = objectMapper.writeValueAsString(snapshot);
            } catch (Exception e) {
                log.warn("Failed to merge execution details into answerSnapshot: {}", e.getMessage());
            }
        }
        ExamResult result = ExamResult.builder().exam(exam).student(student)
                .examTitle(exam.getTitle()).mode(exam.getMode()).showResult(exam.isShowResult()).isFinalExam(exam.isFinalExam())
                .mcqScore(grading.mcqScore).codingScore(grading.codingScore)
                .sqlScore(grading.sqlScore).webScore(grading.webScore)
                .totalScore(grading.totalScore).maxScore(grading.maxScore)
                .percentage(grading.percentage).passed(grading.passed).grade(grading.grade)
                .submitReason(req.getSubmitReason()).tabSwitchCount(req.getTabSwitchCount())
                .faceViolations(faceViolationsJson).timeUsedSeconds(req.getTimeUsedSeconds())
                .mcqAnswersSnapshot(mcqAnswersJson).reviewsSnapshot(reviewsJson).answerSnapshot(answerSnapshot)
                .questionTimesSnapshot(questionTimesJson)
                .build();
        ExamResult saved = examResultRepository.save(result);
        activityLogRepository.save(ActivityLog.builder().exam(exam).student(student).eventType(EventType.EXAM_SUBMITTED)
                .detail("reason=" + req.getSubmitReason()).build());
        examTimerStore.endSession(examId, student.getId());
        return saved;
    }

    // ---------- Response assembly ----------

    /** studentIdOrNull: when present, applies that student's randomizeQ/randomizeOpts view and strips answers. */
    private ExamDto.Response toResponse(Exam exam, Long studentIdOrNull) {
        boolean forStudent = studentIdOrNull != null;
        List<QuestionDto.Response> mcqQ    = loadQuestions(exam, exam.getMcqQuestionIds(), forStudent, exam.getRandomizeMcqCount(), studentIdOrNull);
        List<QuestionDto.Response> codingP = loadQuestions(exam, exam.getCodingQuestionIds(), forStudent, exam.getRandomizeCodingCount(), studentIdOrNull);
        List<QuestionDto.Response> sqlP    = loadQuestions(exam, exam.getSqlQuestionIds(), forStudent, 0, studentIdOrNull);
        List<QuestionDto.Response> webP    = loadQuestions(exam, exam.getWebDevQuestionIds(), forStudent, 0, studentIdOrNull);
        if (forStudent) {
            mcqQ = mcqQ.stream().map(questionService::stripForStudent).toList();
            codingP = codingP.stream().map(questionService::stripForStudent).toList();
            sqlP = sqlP.stream().map(questionService::stripForStudent).toList();
            webP = webP.stream().map(questionService::stripForStudent).toList();
        }
        return ExamDto.Response.builder().id(exam.getId()).title(exam.getTitle()).description(exam.getDescription()).mode(exam.getMode())
                .duration(exam.getDuration()).startTime(exam.getStartTime()).endTime(exam.getEndTime())
                .status(exam.getStatus().name()).showResult(exam.isShowResult()).showCertificate(exam.isShowCertificate()).isFinalExam(exam.isFinalExam())
                .randomizeQ(exam.isRandomizeQ()).randomizeOpts(exam.isRandomizeOpts())
                .webcamEnabled(exam.isWebcamEnabled()).maxTabSwitches(exam.getMaxTabSwitches()).lateJoinCapEnabled(exam.isLateJoinCapEnabled())
                .negativeMarking(exam.isNegativeMarking()).negativeMarkPercent(exam.getNegativeMarkPercent()).passingMarks(exam.getPassingMarks())
                .scheduledAt(exam.getScheduledAt()).publishedAt(exam.getPublishedAt()).completedAt(exam.getCompletedAt()).archivedAt(exam.getArchivedAt())
                .cloneSourceExamId(exam.getCloneSourceExamId())
                .mcqQ(mcqQ).codingP(codingP).sqlP(sqlP).webP(webP)
                .totalStudents(exam.getResults().size())
                .createdById(exam.getCreatedBy() != null ? exam.getCreatedBy().getId() : null)
                .createdByName(exam.getCreatedBy() != null ? exam.getCreatedBy().getName() : null)
                .reviewedById(exam.getReviewedBy() != null ? exam.getReviewedBy().getId() : null)
                .reviewedByName(exam.getReviewedBy() != null ? exam.getReviewedBy().getName() : null)
                .approvedAt(exam.getApprovedAt()).rejectReason(exam.getRejectReason())
                .build();
    }

    private List<QuestionDto.Response> loadQuestions(Exam exam, String json, boolean forStudent, int count, Long studentId) {
        List<Long> ids = parseIds(json);
        if (ids.isEmpty()) return List.of();
        if (forStudent && count > 0 && count < ids.size()) {
            // Stable per-student subset, then apply question-order shuffle if enabled.
            ids = ShuffleUtil.resolveShownIds(studentId, ids, count);
        } else if (forStudent && exam.isRandomizeQ()) {
            ids = ShuffleUtil.shuffledOrder(studentId, ids);
        }
        List<Question> questions = ids.stream().flatMap(id -> questionRepository.findById(id).stream()).toList();
        return questions.stream().map(q -> {
            QuestionDto.Response r = forStudent ? questionService.toStudentResponse(q) : questionService.toResponseWithDetails(q);
            
            if (forStudent && exam.isRandomizeOpts() && q.getType() == Question.QuestionType.MCQ && r.getOptions() != null && r.getOptions().isArray()) {
                r.setOptions(shuffleOptions(studentId, q.getId(), r.getOptions()));
            }
            return r;
        }).toList();
    }

    private JsonNode shuffleOptions(long studentId, long questionId, JsonNode options) {
        int size = options.size();
        List<Integer> perm = ShuffleUtil.optionPermutation(studentId, questionId, size);
        var arr = objectMapper.createArrayNode();
        for (int displayed = 0; displayed < size; displayed++) arr.add(options.get(perm.get(displayed)));
        return arr;
    }


    private Exam findOrThrow(Long id) {
        return examRepository.findById(id).orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Exam not found: " + id));
    }

    private List<Long> parseIds(String json) {
        if (json == null || json.isBlank()) return List.of();
        try { return objectMapper.readValue(json, new TypeReference<List<Long>>() {}); } catch (Exception e) { return List.of(); }
    }

    private String toJson(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return "[]";
        try { return objectMapper.writeValueAsString(ids); } catch (Exception e) { return "[]"; }
    }
}
