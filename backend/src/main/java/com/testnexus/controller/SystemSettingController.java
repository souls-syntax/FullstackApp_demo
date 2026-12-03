package com.testnexus.controller;

import com.testnexus.entity.SystemSetting;
import com.testnexus.service.SystemSettingService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/settings")
@PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
public class SystemSettingController {
    private final SystemSettingService systemSettingService;

    public SystemSettingController(SystemSettingService systemSettingService) {
        this.systemSettingService = systemSettingService;
    }

    @GetMapping
    public ResponseEntity<List<SystemSetting>> getAll() {
        return ResponseEntity.ok(systemSettingService.getAll());
    }

    @GetMapping("/{key}")
    public ResponseEntity<SystemSetting> get(@PathVariable String key) {
        return systemSettingService.getSetting(key)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{key}")
    public ResponseEntity<SystemSetting> set(@PathVariable String key, @RequestBody Map<String, String> body) {
        String value = body.get("value");
        String description = body.getOrDefault("description", "");
        String type = body.getOrDefault("type", "STRING");
        return ResponseEntity.ok(systemSettingService.set(key, value, description, type));
    }
}