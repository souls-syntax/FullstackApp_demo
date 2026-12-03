package com.testnexus.service;

import com.testnexus.entity.FileUpload;
import com.testnexus.entity.User;
import com.testnexus.repository.FileUploadRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class FileUploadService {
    private final FileUploadRepository fileUploadRepository;

    public FileUploadService(FileUploadRepository fileUploadRepository) {
        this.fileUploadRepository = fileUploadRepository;
    }

    @Transactional
    public FileUpload upload(String fileName, String originalFileName, String fileType, long fileSize, String filePath, String uploadCategory, String metadata, User uploader) {
        FileUpload upload = new FileUpload();
        upload.setUploadedBy(uploader);
        upload.setFileName(fileName);
        upload.setOriginalFileName(originalFileName);
        upload.setFileType(fileType);
        upload.setFileSize(fileSize);
        upload.setFilePath(filePath);
        upload.setUploadCategory(uploadCategory);
        upload.setMetadata(metadata);
        upload.setCreatedAt(LocalDateTime.now());
        return fileUploadRepository.save(upload);
    }

    public List<FileUpload> getByUser(Long userId) {
        return fileUploadRepository.findByUploadedByIdOrderByCreatedAtDesc(userId);
    }

    public List<FileUpload> getByCategory(String category) {
        return fileUploadRepository.findByUploadCategoryOrderByCreatedAtDesc(category);
    }

    @Transactional
    public void delete(Long id, User requester) {
        FileUpload upload = fileUploadRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("File upload not found: " + id));
        if (!upload.getUploadedBy().getId().equals(requester.getId()) && requester.getRole() != User.Role.ROLE_SUPERADMIN) {
            throw new SecurityException("Access denied");
        }
        fileUploadRepository.delete(upload);
    }
}