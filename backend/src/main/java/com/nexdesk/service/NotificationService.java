package com.nexdesk.service;

import com.nexdesk.common.exception.ResourceNotFoundException;
import com.nexdesk.domain.entity.Notification;
import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.entity.User;
import com.nexdesk.dto.notification.NotificationDto;
import com.nexdesk.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;

    @Transactional
    public void notifyUser(User recipient, Ticket ticket, String title, String message) {
        if (recipient == null) return;
        notificationRepository.save(Notification.builder()
                .user(recipient)
                .ticket(ticket)
                .title(title)
                .message(message)
                .read(false)
                .build());
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> getForUser(Long userId) {
        return notificationRepository.findTop20ByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(NotificationDto::from).toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(Long notificationId, Long userId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        n.setRead(true);
        notificationRepository.save(n);
    }
}
