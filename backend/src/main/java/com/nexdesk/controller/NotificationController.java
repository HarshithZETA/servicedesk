package com.nexdesk.controller;

import com.nexdesk.dto.notification.NotificationDto;
import com.nexdesk.security.UserPrincipal;
import com.nexdesk.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<Map<String, Object>> list(@AuthenticationPrincipal UserPrincipal principal) {
        List<NotificationDto> items = notificationService.getForUser(principal.getId());
        long unread = notificationService.getUnreadCount(principal.getId());
        return ResponseEntity.ok(Map.of("items", items, "unreadCount", unread));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable Long id,
                                         @AuthenticationPrincipal UserPrincipal principal) {
        notificationService.markRead(id, principal.getId());
        return ResponseEntity.noContent().build();
    }
}
