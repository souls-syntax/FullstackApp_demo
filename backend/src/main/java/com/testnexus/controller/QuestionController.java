package com.testnexus.controller;

import com.testnexus.dto.QuestionDto;
import com.testnexus.entity.Question.QuestionType;
import com.testnexus.entity.User;
import com.testnexus.service.QuestionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/questions")
@PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
public class QuestionController {
    private final QuestionService questionService;
    public QuestionController(QuestionService questionService) { this.questionService = questionService; }

    @GetMapping
    public ResponseEntity<List<QuestionDto.Response>> getAll(@RequestParam(required = false) QuestionType type,
                                                               @RequestParam(required = false) String topic) {
        return ResponseEntity.ok(questionService.search(type, topic));
    }

    @GetMapping("/{id}")
    public ResponseEntity<QuestionDto.Response> getById(@PathVariable Long id) { return ResponseEntity.ok(questionService.getById(id)); }

    @PostMapping
    public ResponseEntity<QuestionDto.Response> create(@Valid @RequestBody QuestionDto.Request req, @AuthenticationPrincipal User admin) {
        return ResponseEntity.status(201).body(questionService.create(req, admin));
    }

    @PutMapping("/{id}")
    public ResponseEntity<QuestionDto.Response> update(@PathVariable Long id, @Valid @RequestBody QuestionDto.Request req) {
        return ResponseEntity.ok(questionService.update(id, req));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) { questionService.delete(id); return ResponseEntity.noContent().build(); }
}
