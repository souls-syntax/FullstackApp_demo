package com.testnexus.controller;

import com.testnexus.entity.FileUpload;
import com.testnexus.entity.User;
import com.testnexus.repository.FileUploadRepository;
import com.testnexus.service.FileUploadService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/uploads")
@PreAuthorize("isAuthenticated()")
public class FileUploadController {
    private final FileUploadRepository fileUploadRepository;
    private final FileUploadService fileUploadService;

    public FileUploadController(FileUploadRepository fileUploadRepository, FileUploadService fileUploadService) {
        this.fileUploadRepository = fileUploadRepository;
        this.fileUploadService = fileUploadService;
    }

    @PostMapping
    public ResponseEntity<FileUpload> upload(@RequestBody Map<String, String> body, @AuthenticationPrincipal User user) {
        String fileName = body.get("fileName");
        String originalFileName = body.get("originalFileName");
        String fileType = body.get("fileType");
        long fileSize = Long.parseLong(body.getOrDefault("fileSize", "0"));
        String filePath = body.get("filePath");
        String uploadCategory = body.get("uploadCategory");
        String metadata = body.get("metadata");
        FileUpload upload = fileUploadService.upload(fileName, originalFileName, fileType, fileSize, filePath, uploadCategory, metadata, user);
        return ResponseEntity.status(201).body(upload);
    }

    @GetMapping("/my")
    public ResponseEntity<List<FileUpload>> getMyUploads(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(fileUploadRepository.findByUploadedByIdOrderByCreatedAtDesc(user.getId()));
    }

    @GetMapping("/category/{category}")
    public ResponseEntity<List<FileUpload>> getByCategory(@PathVariable String category) {
        return ResponseEntity.ok(fileUploadRepository.findByUploadCategoryOrderByCreatedAtDesc(category));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal User user) {
        fileUploadService.delete(id, user);
        return ResponseEntity.noContent().build();
    }
}