package com.incident.platform.service;

import com.incident.platform.dto.IncidentDtos;
import com.incident.platform.model.Incident;
import com.incident.platform.model.Postmortem;
import com.incident.platform.repository.IncidentRepository;
import com.incident.platform.repository.PostmortemRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZonedDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AIService {

    private final ChatClient chatClient;
    private final IncidentRepository incidentRepository;
    private final PostmortemRepository postmortemRepository;

    @Transactional
    public IncidentDtos.PostmortemDto generatePostmortem(UUID incidentId) {
        Incident incident = incidentRepository.findById(incidentId)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + incidentId));

        String prompt = buildPostmortemPrompt(incident);
        log.info("Generating AI postmortem for incident: {}", incidentId);

        String aiResponse;
        try {
            aiResponse = chatClient.prompt()
                    .user(prompt)
                    .call()
                    .content();
        } catch (Exception e) {
            log.error("AI generation failed: {}", e.getMessage());
            aiResponse = generateFallbackPostmortem(incident);
        }

        // Parse sections from AI response
        PostmortemSections sections = parsePostmortemSections(aiResponse);

        Postmortem postmortem = postmortemRepository.findByIncidentId(incidentId)
                .orElse(Postmortem.builder().incident(incident).build());

        postmortem.setRootCause(sections.rootCause());
        postmortem.setTimeline(sections.timeline());
        postmortem.setImpact(sections.impact());
        postmortem.setMitigationSteps(sections.mitigationSteps());
        postmortem.setLessonsLearned(sections.lessonsLearned());
        postmortem.setActionItems(sections.actionItems());
        postmortem.setAiGenerated(true);
        postmortem.setGeneratedAt(ZonedDateTime.now());

        postmortem = postmortemRepository.save(postmortem);
        return IncidentDtos.PostmortemDto.from(postmortem);
    }

    public String generateRootCauseAnalysis(UUID incidentId) {
        Incident incident = incidentRepository.findById(incidentId)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + incidentId));

        String prompt = buildRootCausePrompt(incident);
        log.info("Generating root cause analysis for incident: {}", incidentId);

        try {
            return chatClient.prompt()
                    .user(prompt)
                    .call()
                    .content();
        } catch (Exception e) {
            log.error("Root cause AI generation failed: {}", e.getMessage());
            return generateFallbackRootCause(incident);
        }
    }

    public String generateMitigationPlan(UUID incidentId) {
        Incident incident = incidentRepository.findById(incidentId)
                .orElseThrow(() -> new IllegalArgumentException("Incident not found: " + incidentId));

        String prompt = buildMitigationPrompt(incident);

        try {
            return chatClient.prompt()
                    .user(prompt)
                    .call()
                    .content();
        } catch (Exception e) {
            log.error("Mitigation AI generation failed: {}", e.getMessage());
            return "Failed to generate mitigation plan. Please check your AI configuration and API key.";
        }
    }

    private String buildPostmortemPrompt(Incident incident) {
        return String.format("""
            You are an experienced Site Reliability Engineer (SRE) conducting an incident postmortem.
            
            Incident Details:
            - Title: %s
            - Severity: %s
            - Status: %s
            - Description: %s
            - Affected Services: %s
            - Tags: %s
            - Created: %s
            - Resolved: %s
            
            Please generate a comprehensive incident postmortem report with the following sections.
            Use the exact section headers as shown (with ##):
            
            ## ROOT CAUSE
            [Detailed technical root cause analysis]
            
            ## TIMELINE
            [Chronological sequence of events during the incident]
            
            ## IMPACT
            [Business and technical impact assessment]
            
            ## MITIGATION STEPS
            [Steps taken and recommended to mitigate the issue]
            
            ## LESSONS LEARNED
            [Key takeaways and what could be improved]
            
            ## ACTION ITEMS
            [Specific, actionable items with suggested owners and timelines]
            
            Be specific, technical, and constructive. Focus on systemic issues rather than individual blame.
            """,
                incident.getTitle(),
                incident.getSeverity(),
                incident.getStatus(),
                incident.getDescription(),
                incident.getAffectedServices() != null ? String.join(", ", incident.getAffectedServices()) : "N/A",
                incident.getTags() != null ? String.join(", ", incident.getTags()) : "N/A",
                incident.getCreatedAt(),
                incident.getResolvedAt() != null ? incident.getResolvedAt() : "Not yet resolved"
        );
    }

    private String buildRootCausePrompt(Incident incident) {
        return String.format("""
            As an SRE expert, analyze this incident and provide a detailed root cause analysis.
            
            Incident: %s
            Severity: %s
            Description: %s
            Affected Services: %s
            
            Provide a structured root cause analysis covering:
            1. Immediate cause (what directly triggered the incident)
            2. Contributing factors (conditions that allowed it to happen)
            3. Root cause (the fundamental systemic issue)
            4. Detection gaps (why it wasn't caught earlier)
            
            Be technical and specific.
            """,
                incident.getTitle(), incident.getSeverity(),
                incident.getDescription(),
                incident.getAffectedServices() != null ? String.join(", ", incident.getAffectedServices()) : "N/A"
        );
    }

    private String buildMitigationPrompt(Incident incident) {
        return String.format("""
            As an SRE expert, provide a mitigation plan for this incident.
            
            Incident: %s
            Severity: %s
            Status: %s
            Description: %s
            Affected Services: %s
            
            Provide:
            1. Immediate mitigation steps (to stop the bleeding)
            2. Short-term fixes (within 24 hours)
            3. Long-term preventive measures
            4. Monitoring improvements to detect this faster in future
            
            Be actionable and specific.
            """,
                incident.getTitle(), incident.getSeverity(), incident.getStatus(),
                incident.getDescription(),
                incident.getAffectedServices() != null ? String.join(", ", incident.getAffectedServices()) : "N/A"
        );
    }

    private PostmortemSections parsePostmortemSections(String response) {
        String rootCause = extractSection(response, "ROOT CAUSE", "TIMELINE");
        String timeline = extractSection(response, "TIMELINE", "IMPACT");
        String impact = extractSection(response, "IMPACT", "MITIGATION STEPS");
        String mitigationSteps = extractSection(response, "MITIGATION STEPS", "LESSONS LEARNED");
        String lessonsLearned = extractSection(response, "LESSONS LEARNED", "ACTION ITEMS");
        String actionItems = extractSectionToEnd(response, "ACTION ITEMS");

        return new PostmortemSections(
                rootCause.isBlank() ? response : rootCause,
                timeline, impact, mitigationSteps, lessonsLearned, actionItems
        );
    }

    private String extractSection(String text, String start, String end) {
        int startIdx = text.indexOf("## " + start);
        int endIdx = text.indexOf("## " + end);
        if (startIdx == -1) return "";
        startIdx += ("## " + start).length();
        if (endIdx == -1 || endIdx <= startIdx) return text.substring(startIdx).trim();
        return text.substring(startIdx, endIdx).trim();
    }

    private String extractSectionToEnd(String text, String start) {
        int startIdx = text.indexOf("## " + start);
        if (startIdx == -1) return "";
        return text.substring(startIdx + ("## " + start).length()).trim();
    }

    private String generateFallbackPostmortem(Incident incident) {
        return """
            ## ROOT CAUSE
            AI generation unavailable. Please configure a valid API key.
            Based on the incident description: """ + incident.getDescription() + """
            
            ## TIMELINE
            - Incident created and investigation initiated
            - Team notified and response initiated
            
            ## IMPACT
            Affected services: """ + (incident.getAffectedServices() != null ? String.join(", ", incident.getAffectedServices()) : "Unknown") + """
            
            ## MITIGATION STEPS
            - Investigate root cause
            - Apply fix
            - Monitor for recurrence
            
            ## LESSONS LEARNED
            - Improve monitoring and alerting
            - Review deployment procedures
            
            ## ACTION ITEMS
            - [ ] Configure AI API key for automated postmortem generation
            - [ ] Review and update runbooks
            """;
    }

    private String generateFallbackRootCause(Incident incident) {
        return "AI root cause analysis unavailable. Please configure a valid OpenAI API key in application.yml. " +
               "Incident: " + incident.getTitle() + " | Severity: " + incident.getSeverity();
    }

    private record PostmortemSections(
            String rootCause,
            String timeline,
            String impact,
            String mitigationSteps,
            String lessonsLearned,
            String actionItems
    ) {}
}
