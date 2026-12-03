package com.testnexus.repository;

import com.testnexus.entity.FileUpload;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FileUploadRepository extends JpaRepository<FileUpload, Long> {
    List<FileUpload> findByUploadedByIdOrderByCreatedAtDesc(Long userId);
    List<FileUpload> findByUploadCategoryOrderByCreatedAtDesc(String uploadCategory);
}