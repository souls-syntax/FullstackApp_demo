package com.testnexus.controller;

import com.testnexus.service.AnalyticsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/analytics")
@PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
public class AnalyticsController {
    private final AnalyticsService analyticsService;
    public AnalyticsController(AnalyticsService analyticsService) { this.analyticsService = analyticsService; }

    @GetMapping("/dashboard")
    public ResponseEntity<?> dashboard() { return ResponseEntity.ok(analyticsService.getDashboardStats()); }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<?> examAnalytics(@PathVariable Long examId) { return ResponseEntity.ok(analyticsService.getExamAnalytics(examId)); }
}
