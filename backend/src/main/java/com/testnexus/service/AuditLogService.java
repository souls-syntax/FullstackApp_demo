package com.testnexus.service;

import com.testnexus.entity.AuditLog;
import com.testnexus.entity.User;
import com.testnexus.repository.AuditLogRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

// Writes and lists administrative action records (account creation, exam approval,
// certificate issuance, deletion, deactivation) for Head Admin accountability review.
@Service
public class AuditLogService {
    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void log(User actor, String action, String entity, Long entityId, String oldValue, String newValue) {
        auditLogRepository.save(new AuditLog(
                actor != null ? actor.getId() : null,
                actor != null ? actor.getName() : "system",
                action, entity, entityId, oldValue, newValue, null));
    }

    public Page<AuditLog> list(Pageable pageable) {
        return auditLogRepository.findAllByOrderByTimestampDesc(pageable);
    }
}
