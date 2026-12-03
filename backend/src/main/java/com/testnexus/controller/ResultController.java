package com.testnexus.controller;

import com.testnexus.dto.ResultAnalysisDto;
import com.testnexus.dto.ResultDto;
import com.testnexus.entity.User;
import com.testnexus.service.ResultAnalysisService;
import com.testnexus.service.ResultService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/results")
public class ResultController {
    private final ResultService resultService;
    private final ResultAnalysisService resultAnalysisService;
    public ResultController(ResultService resultService, ResultAnalysisService resultAnalysisService) {
        this.resultService = resultService; this.resultAnalysisService = resultAnalysisService;
    }

    @GetMapping("/my")
    @PreAuthorize("hasAuthority('ROLE_STUDENT')")
    public ResponseEntity<List<ResultDto.Response>> myResults(@AuthenticationPrincipal User student) {
        return ResponseEntity.ok(resultService.getMyResults(student.getId()));
    }

    @GetMapping("/exam/{examId}")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<List<ResultDto.Response>> examResults(@PathVariable Long examId) {
        return ResponseEntity.ok(resultService.getResultsForExam(examId));
    }

    @GetMapping("/{resultId}")
    public ResponseEntity<ResultDto.Response> getById(@PathVariable Long resultId, @AuthenticationPrincipal User user) {
        resultService.assertCanView(resultId, user);
        return ResponseEntity.ok(resultService.getById(resultId, true));
    }

    @GetMapping("/{resultId}/certificate")
    public ResponseEntity<ResultDto.Response> getCertificateData(@PathVariable Long resultId, @AuthenticationPrincipal User user) {
        resultService.assertCanView(resultId, user);
        return ResponseEntity.ok(resultService.getById(resultId, false));
    }

    /** Real backend-computed data for the 12-section "My Analysis" page — see ResultAnalysisDto. */
    @GetMapping("/{resultId}/analysis")
    public ResponseEntity<ResultAnalysisDto.Response> getAnalysis(@PathVariable Long resultId, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(resultAnalysisService.analyze(resultId, user));
    }

    @GetMapping("/analytics/{examId}")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<ResultDto.AnalyticsSummary> analytics(@PathVariable Long examId) {
        return ResponseEntity.ok(resultService.getAnalytics(examId));
    }
}
