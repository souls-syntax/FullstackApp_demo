package com.testnexus.repository;

import com.testnexus.entity.Certificate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CertificateRepository extends JpaRepository<Certificate, Long> {
    Optional<Certificate> findByCertId(String certId);
    Optional<Certificate> findByExamResultId(Long examResultId);
    List<Certificate> findByExamResult_Student_Id(Long studentId);
    boolean existsByExamResultId(Long examResultId);
}
