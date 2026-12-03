package com.testnexus.controller;

import com.testnexus.entity.Exam;
import com.testnexus.entity.User;
import com.testnexus.service.ExamCloneService;
import com.testnexus.service.ExamPreviewService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/exams")
public class ExamClonePreviewController {
    private final ExamCloneService examCloneService;
    private final ExamPreviewService examPreviewService;

    public ExamClonePreviewController(ExamCloneService examCloneService, ExamPreviewService examPreviewService) {
        this.examCloneService = examCloneService;
        this.examPreviewService = examPreviewService;
    }

    @PostMapping("/{id}/clone")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<Exam> cloneExam(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        return ResponseEntity.status(201).body(examCloneService.cloneExam(id, actor));
    }

    @GetMapping("/{id}/preview")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<Exam> previewExam(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(examPreviewService.preview(id));
    }
}