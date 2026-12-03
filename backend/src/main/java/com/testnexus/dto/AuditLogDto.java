package com.testnexus.dto;

import com.testnexus.entity.AuditLog;
import java.time.LocalDateTime;

public class AuditLogDto {

    public static class Response {
        private Long id;
        private Long performedBy;
        private String performedByName;
        private String action;
        private String entity;
        private Long entityId;
        private String oldValue;
        private String newValue;
        private LocalDateTime timestamp;

        public Response(AuditLog log) {
            this.id = log.getId();
            this.performedBy = log.getPerformedBy();
            this.performedByName = log.getPerformedByName();
            this.action = log.getAction();
            this.entity = log.getEntity();
            this.entityId = log.getEntityId();
            this.oldValue = log.getOldValue();
            this.newValue = log.getNewValue();
            this.timestamp = log.getTimestamp();
        }

        public Long getId() { return id; }
        public Long getPerformedBy() { return performedBy; }
        public String getPerformedByName() { return performedByName; }
        public String getAction() { return action; }
        public String getEntity() { return entity; }
        public Long getEntityId() { return entityId; }
        public String getOldValue() { return oldValue; }
        public String getNewValue() { return newValue; }
        public LocalDateTime getTimestamp() { return timestamp; }
    }
}
