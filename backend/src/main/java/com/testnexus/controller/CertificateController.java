package com.testnexus.controller;

import com.testnexus.entity.Certificate;
import com.testnexus.entity.ExamResult;
import com.testnexus.entity.User;
import com.testnexus.repository.ExamResultRepository;
import com.testnexus.service.CertificateService;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/certificates")
public class CertificateController {
    private final CertificateService certificateService;
    private final ExamResultRepository examResultRepository;

    public CertificateController(CertificateService certificateService, ExamResultRepository examResultRepository) {
        this.certificateService = certificateService; this.examResultRepository = examResultRepository;
    }

    /** Head Admin/Faculty explicitly issue a certificate — students can never self-issue. */
    @PostMapping("/issue/{resultId}")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<?> issue(@PathVariable Long resultId, @AuthenticationPrincipal User issuer) {
        try {
            Certificate cert = certificateService.issue(resultId, issuer);
            return ResponseEntity.status(201).body(Map.of(
                    "certId", cert.getCertId(), "studentName", cert.getStudentName(),
                    "examTitle", cert.getExamTitle(), "issuedAt", cert.getIssuedAt()));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    /** Public verification lookup by certificate ID (e.g. a QR code / shared link target). */
    @GetMapping("/verify/{certId}")
    public ResponseEntity<?> verify(@PathVariable String certId) {
        try {
            Certificate cert = certificateService.getByCertId(certId);
            return ResponseEntity.ok(Map.of(
                    "valid", true, "certId", cert.getCertId(), "studentName", cert.getStudentName(),
                    "examTitle", cert.getExamTitle(), "grade", cert.getGrade(),
                    "percentage", cert.getPercentage(), "issuedAt", cert.getIssuedAt()));
        } catch (EntityNotFoundException e) {
            return ResponseEntity.ok(Map.of("valid", false));
        }
    }

    @GetMapping("/{resultId}")
    public ResponseEntity<byte[]> download(@PathVariable Long resultId, @AuthenticationPrincipal User user) {
        ExamResult result = examResultRepository.findById(resultId).orElseThrow(() -> new EntityNotFoundException("Result not found"));
        boolean isStaff = user.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_SUPERADMIN") || a.getAuthority().equals("ROLE_FACULTY"));
        if (!isStaff && !result.getStudent().getId().equals(user.getId())) return ResponseEntity.status(403).build();
        byte[] pdf = certificateService.generateCertificate(resultId);
        String filename = "TestNexus_Certificate_" + result.getStudent().getName().replaceAll("\\s+", "_") + ".pdf";
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF).contentLength(pdf.length).body(pdf);
    }

    @GetMapping("/{resultId}/preview")
    public ResponseEntity<byte[]> preview(@PathVariable Long resultId, @AuthenticationPrincipal User user) {
        ExamResult result = examResultRepository.findById(resultId).orElseThrow(() -> new EntityNotFoundException("Result not found"));
        boolean isStaff = user.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_SUPERADMIN") || a.getAuthority().equals("ROLE_FACULTY"));
        if (!isStaff && !result.getStudent().getId().equals(user.getId())) return ResponseEntity.status(403).build();
        byte[] pdf = certificateService.generateCertificate(resultId);
        return ResponseEntity.ok().header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .contentType(MediaType.APPLICATION_PDF).contentLength(pdf.length).body(pdf);
    }
}
