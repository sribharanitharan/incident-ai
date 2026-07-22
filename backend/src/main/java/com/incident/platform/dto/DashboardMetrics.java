package com.incident.platform.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardMetrics {
    private long totalIncidents;
    private long openIncidents;
    private long resolvedIncidents;
    private long criticalIncidents;
    private long highIncidents;
    private long mediumIncidents;
    private long lowIncidents;
    private Map<String, Long> bySeverity;
    private Map<String, Long> byStatus;
    private List<IncidentDtos.IncidentDto> recentIncidents;
    private double avgResolutionHours;
}
