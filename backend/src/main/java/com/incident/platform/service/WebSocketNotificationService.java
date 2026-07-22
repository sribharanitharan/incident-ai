package com.incident.platform.service;

import com.incident.platform.dto.IncidentDtos;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class WebSocketNotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Broadcast incident update to all subscribers of /topic/incidents
     */
    public void sendIncidentUpdate(String action, IncidentDtos.IncidentDto incident) {
        Map<String, Object> payload = Map.of(
                "action", action,
                "incident", incident
        );
        messagingTemplate.convertAndSend("/topic/incidents", payload);
        if (incident.getId() != null) {
            messagingTemplate.convertAndSend("/topic/incidents/" + incident.getId(), payload);
        }
        log.debug("WebSocket broadcast: action={}, incidentId={}", action, incident.getId());
    }

    /**
     * Send comment update to subscribers of a specific incident
     */
    public void sendCommentUpdate(UUID incidentId, IncidentDtos.CommentDto comment) {
        Map<String, Object> payload = Map.of(
                "action", "NEW_COMMENT",
                "comment", comment
        );
        messagingTemplate.convertAndSend("/topic/comments/" + incidentId, payload);
        log.debug("WebSocket comment broadcast: incidentId={}", incidentId);
    }

    /**
     * Send notification to a specific user
     */
    public void sendUserNotification(String userEmail, String message, String type) {
        Map<String, Object> payload = Map.of(
                "message", message,
                "type", type,
                "timestamp", java.time.Instant.now().toString()
        );
        messagingTemplate.convertAndSendToUser(userEmail, "/queue/notifications", payload);
    }
}
