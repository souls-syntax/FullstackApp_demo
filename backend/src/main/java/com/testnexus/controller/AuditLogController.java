package com.testnexus.controller;

import com.testnexus.dto.AuditLogDto;
import com.testnexus.service.AuditLogService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

// Head Admin's view of administrative action history (account creation, exam approval,
// certificate issuance, deletion, deactivation) — separate from exam_activity_logs, which
// records student proctoring events.
@RestController
@RequestMapping("/api/audit-logs")
@PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
public class AuditLogController {
    private final AuditLogService auditLogService;
    public AuditLogController(AuditLogService auditLogService) { this.auditLogService = auditLogService; }

    @GetMapping
    public ResponseEntity<?> list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(auditLogService.list(PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp")))
                .map(AuditLogDto.Response::new));
    }
}
