package com.testnexus.controller;

import com.testnexus.entity.User;
import com.testnexus.repository.ExamResultRepository;
import com.testnexus.repository.UserRepository;
import com.testnexus.service.CsvImportExportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/csv")
@PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
public class CsvImportExportController {
    private final CsvImportExportService csvImportExportService;
    private final UserRepository userRepository;
    private final ExamResultRepository examResultRepository;

    public CsvImportExportController(CsvImportExportService csvImportExportService, UserRepository userRepository, ExamResultRepository examResultRepository) {
        this.csvImportExportService = csvImportExportService;
        this.userRepository = userRepository;
        this.examResultRepository = examResultRepository;
    }

    @PostMapping("/import/users")
    public ResponseEntity<Map<String, Object>> importUsers(@RequestBody Map<String, String> payload, @AuthenticationPrincipal User actor) {
        String csvContent = payload.get("csvContent");
        if (csvContent == null || csvContent.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "csvContent is required"));
        }
        List<Map<String, String>> rows = csvImportExportService.parseCsvUsers(csvContent);
        return ResponseEntity.ok(Map.of("parsedRows", rows.size(), "rows", rows));
    }

    @GetMapping("/export/users")
    public ResponseEntity<String> exportUsers(@AuthenticationPrincipal User actor) {
        List<User> users = userRepository.findAll();
        String csv = csvImportExportService.exportUsersCsv(users);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=users.csv")
                .contentType(MediaType.TEXT_PLAIN)
                .body(csv);
    }

    @GetMapping("/export/results/{examId}")
    public ResponseEntity<String> exportResults(@PathVariable Long examId, @AuthenticationPrincipal User actor) {
        List<Object[]> results = examResultRepository.findRawResultsForExam(examId);
        String csv = csvImportExportService.exportResultsCsv(results);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=results_exam_" + examId + ".csv")
                .contentType(MediaType.TEXT_PLAIN)
                .body(csv);
    }
}