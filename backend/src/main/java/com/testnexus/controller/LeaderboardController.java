package com.testnexus.controller;

import com.testnexus.dto.LeaderboardDto;
import com.testnexus.service.LeaderboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/leaderboard")
@PreAuthorize("isAuthenticated()")
public class LeaderboardController {
    private final LeaderboardService leaderboardService;

    public LeaderboardController(LeaderboardService leaderboardService) {
        this.leaderboardService = leaderboardService;
    }

    @GetMapping("/exam/{examId}")
    public ResponseEntity<LeaderboardDto.Response> getExamLeaderboard(@PathVariable Long examId) {
        return ResponseEntity.ok(leaderboardService.getExamLeaderboard(examId));
    }
}
