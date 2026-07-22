package com.incident.platform.dto;

import com.incident.platform.model.Comment;
import com.incident.platform.model.Incident;
import com.incident.platform.model.Postmortem;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

public class IncidentDtos {

    @Data
    public static class CreateIncidentRequest {
        @NotBlank private String title;
        @NotBlank private String description;
        @NotNull  private String severity;
        private String teamId;
        private List<String> tags;
        private List<String> affectedServices;
    }

    @Data
    public static class UpdateIncidentRequest {
        private String title;
        private String description;
        private String severity;
        private String status;
        private String assigneeId;
        private String teamId;
        private List<String> tags;
        private List<String> affectedServices;
    }

    @Data
    public static class AddCommentRequest {
        @NotBlank private String content;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IncidentDto {
        private UUID id;
        private String title;
        private String description;
        private String severity;
        private String status;
        private AuthDtos.UserDto reporter;
        private AuthDtos.UserDto assignee;
        private TeamDto team;
        private List<String> tags;
        private List<String> affectedServices;
        private ZonedDateTime createdAt;
        private ZonedDateTime updatedAt;
        private ZonedDateTime resolvedAt;
        private int commentCount;

        public static IncidentDto from(Incident incident) {
            return IncidentDto.builder()
                    .id(incident.getId())
                    .title(incident.getTitle())
                    .description(incident.getDescription())
                    .severity(incident.getSeverity().name())
                    .status(incident.getStatus().name())
                    .reporter(incident.getReporter() != null ? AuthDtos.UserDto.from(incident.getReporter()) : null)
                    .assignee(incident.getAssignee() != null ? AuthDtos.UserDto.from(incident.getAssignee()) : null)
                    .team(incident.getTeam() != null ? TeamDto.from(incident.getTeam()) : null)
                    .tags(incident.getTags())
                    .affectedServices(incident.getAffectedServices())
                    .createdAt(incident.getCreatedAt())
                    .updatedAt(incident.getUpdatedAt())
                    .resolvedAt(incident.getResolvedAt())
                    .commentCount(incident.getComments() != null ? incident.getComments().size() : 0)
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CommentDto {
        private UUID id;
        private UUID incidentId;
        private AuthDtos.UserDto author;
        private String content;
        private ZonedDateTime createdAt;
        private ZonedDateTime updatedAt;

        public static CommentDto from(Comment comment) {
            return CommentDto.builder()
                    .id(comment.getId())
                    .incidentId(comment.getIncident().getId())
                    .author(AuthDtos.UserDto.from(comment.getAuthor()))
                    .content(comment.getContent())
                    .createdAt(comment.getCreatedAt())
                    .updatedAt(comment.getUpdatedAt())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PostmortemDto {
        private UUID id;
        private UUID incidentId;
        private String rootCause;
        private String timeline;
        private String impact;
        private String mitigationSteps;
        private String lessonsLearned;
        private String actionItems;
        private boolean aiGenerated;
        private ZonedDateTime generatedAt;
        private ZonedDateTime createdAt;
        private ZonedDateTime updatedAt;

        public static PostmortemDto from(Postmortem p) {
            return PostmortemDto.builder()
                    .id(p.getId())
                    .incidentId(p.getIncident().getId())
                    .rootCause(p.getRootCause())
                    .timeline(p.getTimeline())
                    .impact(p.getImpact())
                    .mitigationSteps(p.getMitigationSteps())
                    .lessonsLearned(p.getLessonsLearned())
                    .actionItems(p.getActionItems())
                    .aiGenerated(p.isAiGenerated())
                    .generatedAt(p.getGeneratedAt())
                    .createdAt(p.getCreatedAt())
                    .updatedAt(p.getUpdatedAt())
                    .build();
        }
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TeamDto {
        private UUID id;
        private String name;
        private String description;

        public static TeamDto from(com.incident.platform.model.Team team) {
            return TeamDto.builder()
                    .id(team.getId())
                    .name(team.getName())
                    .description(team.getDescription())
                    .build();
        }
    }
}
