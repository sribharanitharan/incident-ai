package com.incident.platform.service;

import com.incident.platform.dto.IncidentDtos;
import com.incident.platform.model.*;
import com.incident.platform.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class IncidentService {

    private final IncidentRepository incidentRepository;
    private final UserRepository userRepository;
    private final TeamRepository teamRepository;
    private final CommentRepository commentRepository;
    private final AuditLogRepository auditLogRepository;
    private final WebSocketNotificationService wsNotificationService;
    private final RedisTemplate<String, Object> redisTemplate;
    private final ObjectMapper objectMapper;

    private static final String INCIDENT_CHANNEL = "incident:updates";

    @Transactional
    public IncidentDtos.IncidentDto createIncident(
            IncidentDtos.CreateIncidentRequest request,
            String reporterEmail
    ) {
        User reporter = userRepository.findByEmail(reporterEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Incident.Severity severity = Incident.Severity.valueOf(request.getSeverity().toUpperCase());

        Incident incident = Incident.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .severity(severity)
                .status(Incident.Status.OPEN)
                .reporter(reporter)
                .tags(request.getTags())
                .affectedServices(request.getAffectedServices())
                .build();

        if (request.getTeamId() != null) {
            teamRepository.findById(UUID.fromString(request.getTeamId()))
                    .ifPresent(incident::setTeam);
        }

        incident = incidentRepository.save(incident);
        logAudit("INCIDENT", incident.getId(), "CREATED", null, incident, reporter);

        // Invalidate dashboard cache
        redisTemplate.delete("dashboard:metrics");

        // Broadcast via Redis pub/sub and WebSocket
        IncidentDtos.IncidentDto dto = IncidentDtos.IncidentDto.from(incident);
        publishIncidentUpdate("CREATED", dto);

        return dto;
    }

    @Transactional(readOnly = true)
    public Page<IncidentDtos.IncidentDto> getIncidents(
            String status, String severity, String search, int page, int size
    ) {
        Incident.Status statusEnum = null;
        Incident.Severity severityEnum = null;

        if (status != null && !status.isBlank()) {
            try { statusEnum = Incident.Status.valueOf(status.toUpperCase()); } catch (Exception ignored) {}
        }
        if (severity != null && !severity.isBlank()) {
            try { severityEnum = Incident.Severity.valueOf(severity.toUpperCase()); } catch (Exception ignored) {}
        }

        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return incidentRepository.findWithFilters(statusEnum, severityEnum, search, pageable)
                .map(IncidentDtos.IncidentDto::from);
    }

    @Transactional(readOnly = true)
    public IncidentDtos.IncidentDto getIncidentById(UUID id) {
        return IncidentDtos.IncidentDto.from(findIncidentById(id));
    }

    @Transactional
    public IncidentDtos.IncidentDto updateIncident(
            UUID id,
            IncidentDtos.UpdateIncidentRequest request,
            String userEmail
    ) {
        Incident incident = findIncidentById(id);
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Incident oldState = copyIncident(incident);

        if (request.getTitle() != null)       incident.setTitle(request.getTitle());
        if (request.getDescription() != null) incident.setDescription(request.getDescription());
        if (request.getSeverity() != null)    incident.setSeverity(Incident.Severity.valueOf(request.getSeverity().toUpperCase()));
        if (request.getTags() != null)        incident.setTags(request.getTags());
        if (request.getAffectedServices() != null) incident.setAffectedServices(request.getAffectedServices());

        if (request.getStatus() != null) {
            Incident.Status newStatus = Incident.Status.valueOf(request.getStatus().toUpperCase());
            incident.setStatus(newStatus);
            if (newStatus == Incident.Status.RESOLVED || newStatus == Incident.Status.CLOSED) {
                incident.setResolvedAt(ZonedDateTime.now());
            }
        }

        if (request.getAssigneeId() != null) {
            userRepository.findById(UUID.fromString(request.getAssigneeId()))
                    .ifPresent(incident::setAssignee);
        }

        if (request.getTeamId() != null) {
            teamRepository.findById(UUID.fromString(request.getTeamId()))
                    .ifPresent(incident::setTeam);
        }

        incident = incidentRepository.save(incident);
        logAudit("INCIDENT", incident.getId(), "UPDATED", oldState, incident, user);

        redisTemplate.delete("dashboard:metrics");

        IncidentDtos.IncidentDto dto = IncidentDtos.IncidentDto.from(incident);
        publishIncidentUpdate("UPDATED", dto);

        return dto;
    }

    @Transactional
    public void deleteIncident(UUID id, String userEmail) {
        Incident incident = findIncidentById(id);
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        logAudit("INCIDENT", id, "DELETED", incident, null, user);
        incidentRepository.delete(incident);
        redisTemplate.delete("dashboard:metrics");
        publishIncidentUpdate("DELETED", IncidentDtos.IncidentDto.builder().id(id).build());
    }

    @Transactional
    public IncidentDtos.CommentDto addComment(UUID incidentId, String content, String userEmail) {
        Incident incident = findIncidentById(incidentId);
        User author = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        Comment comment = Comment.builder()
                .incident(incident)
                .author(author)
                .content(content)
                .build();
        comment = commentRepository.save(comment);

        IncidentDtos.CommentDto dto = IncidentDtos.CommentDto.from(comment);
        wsNotificationService.sendCommentUpdate(incidentId, dto);
        return dto;
    }

    @Transactional(readOnly = true)
    public List<IncidentDtos.CommentDto> getComments(UUID incidentId) {
        return commentRepository.findByIncidentIdOrderByCreatedAtAsc(incidentId)
                .stream().map(IncidentDtos.CommentDto::from).collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AuditLog> getTimeline(UUID incidentId) {
        return auditLogRepository.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("INCIDENT", incidentId);
    }

    private Incident findIncidentById(UUID id) {
        return incidentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + id));
    }

    private void publishIncidentUpdate(String action, IncidentDtos.IncidentDto dto) {
        try {
            String payload = objectMapper.writeValueAsString(
                    java.util.Map.of("action", action, "incident", dto)
            );
            redisTemplate.convertAndSend(INCIDENT_CHANNEL, payload);
            wsNotificationService.sendIncidentUpdate(action, dto);
        } catch (Exception e) {
            log.error("Failed to publish incident update", e);
        }
    }

    private void logAudit(String entityType, UUID entityId, String action, Object oldVal, Object newVal, User user) {
        try {
            AuditLog log = AuditLog.builder()
                    .entityType(entityType)
                    .entityId(entityId)
                    .action(action)
                    .oldValue(oldVal != null ? objectMapper.writeValueAsString(oldVal) : null)
                    .newValue(newVal != null ? objectMapper.writeValueAsString(newVal) : null)
                    .user(user)
                    .build();
            auditLogRepository.save(log);
        } catch (Exception e) {
            log.warn("Failed to write audit log", e);
        }
    }

    private Incident copyIncident(Incident i) {
        Incident copy = new Incident();
        copy.setId(i.getId());
        copy.setTitle(i.getTitle());
        copy.setStatus(i.getStatus());
        copy.setSeverity(i.getSeverity());
        return copy;
    }
}
