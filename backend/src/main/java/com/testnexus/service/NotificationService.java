package com.testnexus.service;

import com.testnexus.entity.Notification;
import com.testnexus.entity.User;
import com.testnexus.repository.NotificationRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class NotificationService {
    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void send(User recipient, String type, String title, String message, String referenceType, Long referenceId) {
        Notification n = new Notification();
        n.setUser(recipient);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setReferenceType(referenceType);
        n.setReferenceId(referenceId);
        notificationRepository.save(n);
    }

    @Transactional
    public void sendBulk(List<User> recipients, String type, String title, String message, String referenceType, Long referenceId) {
        for (User recipient : recipients) {
            send(recipient, type, title, message, referenceType, referenceId);
        }
    }

    public List<Notification> getForUser(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Notification> getUnreadForUser(Long userId) {
        return notificationRepository.findByUserIdAndReadOrderByCreatedAtDesc(userId, false);
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markAsRead(Long notificationId, Long userId) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new EntityNotFoundException("Notification not found"));
        if (!n.getUser().getId().equals(userId)) throw new AccessDeniedException("Access denied");
        n.setRead(true);
        notificationRepository.save(n);
    }

    @Transactional
    public void markAllAsRead(Long userId) {
        notificationRepository.findByUserIdAndReadOrderByCreatedAtDesc(userId, false).forEach(n -> {
            n.setRead(true);
            notificationRepository.save(n);
        });
    }
}