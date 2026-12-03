package com.testnexus.repository;

import com.testnexus.entity.ActivityLog;
import com.testnexus.entity.ActivityLog.EventType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {
    List<ActivityLog> findByStudentIdAndExamId(Long studentId, Long examId);
    List<ActivityLog> findByExamId(Long examId);
    long countByStudentIdAndExamIdAndEventType(Long studentId, Long examId, EventType eventType);
}
