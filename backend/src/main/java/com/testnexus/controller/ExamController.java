package com.testnexus.controller;

import com.testnexus.dto.ExamDto;
import com.testnexus.dto.ResultDto;
import com.testnexus.entity.Exam.ExamStatus;
import com.testnexus.entity.ExamResult;
import com.testnexus.entity.User;
import com.testnexus.entity.User.Role;
import com.testnexus.service.ExamService;
import com.testnexus.service.ResultService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/exams")
public class ExamController {
    private final ExamService examService;
    private final ResultService resultService;
    public ExamController(ExamService examService, ResultService resultService) {
        this.examService = examService; this.resultService = resultService;
    }

    @GetMapping
    public ResponseEntity<List<ExamDto.Response>> list(@AuthenticationPrincipal User user) {
        boolean isStaff = user.getRole() == Role.ROLE_FACULTY || user.getRole() == Role.ROLE_SUPERADMIN;
        return ResponseEntity.ok(isStaff ? examService.getAllForAdmin(user) : examService.getActiveForStudent());
    }

    @GetMapping("/pending-approval")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<List<ExamDto.Response>> pendingApproval() {
        return ResponseEntity.ok(examService.getPendingApproval());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ExamDto.Response> getById(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Long studentId = user.getRole() == Role.ROLE_STUDENT ? user.getId() : null;
        return ResponseEntity.ok(examService.getById(id, studentId));
    }

    @PostMapping("/{id}/start")
    @PreAuthorize("hasAuthority('ROLE_STUDENT')")
    public ResponseEntity<ExamDto.StartResponse> start(@PathVariable Long id, @AuthenticationPrincipal User student) {
        return ResponseEntity.ok(examService.startAttempt(id, student));
    }

    @PostMapping("/create")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> create(@Valid @RequestBody ExamDto.Request req, @AuthenticationPrincipal User author) {
        return ResponseEntity.status(201).body(examService.create(req, author));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> update(@PathVariable Long id, @Valid @RequestBody ExamDto.Request req, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(examService.update(id, req, actor));
    }

    /**
     * Returns only Draft and Rejected exams created by the logged-in faculty.
     * Head Admin receives all Draft and Rejected exams.
     */
    @GetMapping("/drafts")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<List<ExamDto.Response>> facultyDrafts(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(examService.getFacultyDrafts(user));
    }

    @PatchMapping("/{id}/submit-for-approval")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> submitForApproval(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(examService.submitForApproval(id, actor));
    }

    @PatchMapping("/{id}/self-approve")
    @PreAuthorize("hasAuthority('ROLE_FACULTY')")
    public ResponseEntity<ExamDto.Response> selfApprove( @PathVariable Long id, @AuthenticationPrincipal User faculty) {
        return ResponseEntity.ok(examService.selfApprove(id, faculty));
    }

    @PatchMapping("/{id}/approve")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> approve(@PathVariable Long id, @AuthenticationPrincipal User reviewer) {
        return ResponseEntity.ok(examService.approve(id, reviewer));
    }

    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> reject(@PathVariable Long id, @RequestBody(required = false) ExamDto.RejectRequest req, @AuthenticationPrincipal User reviewer) {
        return ResponseEntity.ok(examService.reject(id, reviewer, req != null ? req.getReason() : null));
    }

    @PatchMapping("/{id}/open")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> open(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(examService.setStatus(id, ExamStatus.PUBLISHED, actor));
    }

    @PatchMapping("/{id}/close")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> close(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(examService.setStatus(id, ExamStatus.COMPLETED, actor));
    }

    @PatchMapping("/{id}/toggle-result")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> toggleResult(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(examService.toggleShowResult(id, actor));
    }

    @PostMapping("/{id}/mcq-questions")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ExamDto.Response> appendMcqQuestions(@PathVariable Long id, @RequestBody List<Long> questionIds, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(examService.appendMcqQuestions(id, questionIds, actor));
    }

    @DeleteMapping("/{id}/delete")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        examService.delete(id, actor); return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("hasAuthority('ROLE_STUDENT')")
    public ResponseEntity<ResultDto.Response> submit(@PathVariable Long id, @RequestBody ExamDto.SubmitRequest req, @AuthenticationPrincipal User student) {
        ExamResult saved = examService.submit(id, student, req);
        return ResponseEntity.status(201).body(resultService.getById(saved.getId(), true));
    }
}
