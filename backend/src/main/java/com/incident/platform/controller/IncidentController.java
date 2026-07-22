package com.incident.platform.controller;

import com.incident.platform.dto.IncidentDtos;
import com.incident.platform.model.AuditLog;
import com.incident.platform.service.AIService;
import com.incident.platform.service.IncidentService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/incidents")
@RequiredArgsConstructor
public class IncidentController {

    private final IncidentService incidentService;
    private final AIService aiService;

    @GetMapping
    public ResponseEntity<Page<IncidentDtos.IncidentDto>> getIncidents(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String severity,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(incidentService.getIncidents(status, severity, search, page, size));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONDER')")
    public ResponseEntity<IncidentDtos.IncidentDto> createIncident(
            @RequestBody IncidentDtos.CreateIncidentRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(incidentService.createIncident(request, userDetails.getUsername()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<IncidentDtos.IncidentDto> getIncident(@PathVariable UUID id) {
        return ResponseEntity.ok(incidentService.getIncidentById(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONDER')")
    public ResponseEntity<IncidentDtos.IncidentDto> updateIncident(
            @PathVariable UUID id,
            @RequestBody IncidentDtos.UpdateIncidentRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ResponseEntity.ok(incidentService.updateIncident(id, request, userDetails.getUsername()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteIncident(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        incidentService.deleteIncident(id, userDetails.getUsername());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONDER')")
    public ResponseEntity<IncidentDtos.IncidentDto> assignIncident(
            @PathVariable UUID id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        IncidentDtos.UpdateIncidentRequest req = new IncidentDtos.UpdateIncidentRequest();
        req.setAssigneeId(body.get("assigneeId"));
        return ResponseEntity.ok(incidentService.updateIncident(id, req, userDetails.getUsername()));
    }

    @PostMapping("/{id}/comments")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONDER')")
    public ResponseEntity<IncidentDtos.CommentDto> addComment(
            @PathVariable UUID id,
            @RequestBody IncidentDtos.AddCommentRequest request,
            @AuthenticationPrincipal UserDetails userDetails
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(incidentService.addComment(id, request.getContent(), userDetails.getUsername()));
    }

    @GetMapping("/{id}/comments")
    public ResponseEntity<List<IncidentDtos.CommentDto>> getComments(@PathVariable UUID id) {
        return ResponseEntity.ok(incidentService.getComments(id));
    }

    @GetMapping("/{id}/timeline")
    public ResponseEntity<List<AuditLog>> getTimeline(@PathVariable UUID id) {
        return ResponseEntity.ok(incidentService.getTimeline(id));
    }

    // ===== AI Endpoints =====

    @PostMapping("/{id}/postmortem/generate")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONDER')")
    public ResponseEntity<IncidentDtos.PostmortemDto> generatePostmortem(@PathVariable UUID id) {
        return ResponseEntity.ok(aiService.generatePostmortem(id));
    }

    @GetMapping("/{id}/postmortem")
    public ResponseEntity<IncidentDtos.PostmortemDto> getPostmortem(@PathVariable UUID id) {
        return ResponseEntity.ok(aiService.generatePostmortem(id));
    }

    @PostMapping("/{id}/root-cause")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONDER')")
    public ResponseEntity<Map<String, String>> getRootCause(@PathVariable UUID id) {
        String analysis = aiService.generateRootCauseAnalysis(id);
        return ResponseEntity.ok(Map.of("analysis", analysis));
    }

    @PostMapping("/{id}/mitigation")
    @PreAuthorize("hasAnyRole('ADMIN', 'RESPONDER')")
    public ResponseEntity<Map<String, String>> getMitigation(@PathVariable UUID id) {
        String plan = aiService.generateMitigationPlan(id);
        return ResponseEntity.ok(Map.of("plan", plan));
    }
}
