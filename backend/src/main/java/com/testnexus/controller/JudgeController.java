package com.testnexus.controller;

import com.testnexus.service.Judge0Service;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/judge")
@PreAuthorize("hasAuthority('ROLE_STUDENT')")
public class JudgeController {
    private final Judge0Service judge0Service;
    public JudgeController(Judge0Service judge0Service) { this.judge0Service = judge0Service; }

    @PostMapping("/run")
    public ResponseEntity<?> run(@RequestBody Map<String, Object> body) {
        Long questionId = Long.valueOf(body.get("questionId").toString());
        String sourceCode = (String) body.get("sourceCode");
        int languageId = Integer.parseInt(body.get("languageId").toString());
        if (sourceCode == null || sourceCode.isBlank()) return ResponseEntity.badRequest().body(Map.of("error", "Source code is required"));
        return ResponseEntity.ok(judge0Service.runCode(questionId, sourceCode, languageId));
    }

    @GetMapping("/languages")
    public ResponseEntity<?> languages() {
        return ResponseEntity.ok(List.of(
            Map.of("id", 71, "name", "Python 3"), Map.of("id", 62, "name", "Java"),
            Map.of("id", 63, "name", "JavaScript (Node)"), Map.of("id", 54, "name", "C++ (GCC)"),
            Map.of("id", 51, "name", "C#"), Map.of("id", 60, "name", "Go"), Map.of("id", 73, "name", "Rust")
        ));
    }
}
