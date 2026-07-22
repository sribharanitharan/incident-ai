package com.incident.platform.service;

import com.incident.platform.dto.DashboardMetrics;
import com.incident.platform.dto.IncidentDtos;
import com.incident.platform.model.Incident;
import com.incident.platform.repository.IncidentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class DashboardService {

    private final IncidentRepository incidentRepository;

    @Cacheable(value = "dashboardMetrics", key = "'global'")
    @Transactional(readOnly = true)
    public DashboardMetrics getMetrics() {
        log.debug("Computing fresh dashboard metrics (cache miss)");

        long totalIncidents = incidentRepository.count();
        long openIncidents = incidentRepository.countByStatus(Incident.Status.OPEN)
                + incidentRepository.countByStatus(Incident.Status.INVESTIGATING)
                + incidentRepository.countByStatus(Incident.Status.IDENTIFIED)
                + incidentRepository.countByStatus(Incident.Status.MONITORING);
        long resolvedIncidents = incidentRepository.countByStatus(Incident.Status.RESOLVED)
                + incidentRepository.countByStatus(Incident.Status.CLOSED);
        long criticalIncidents = incidentRepository.countBySeverity(Incident.Severity.CRITICAL);
        long highIncidents = incidentRepository.countBySeverity(Incident.Severity.HIGH);
        long mediumIncidents = incidentRepository.countBySeverity(Incident.Severity.MEDIUM);
        long lowIncidents = incidentRepository.countBySeverity(Incident.Severity.LOW);

        Map<String, Long> bySeverity = new HashMap<>();
        bySeverity.put("CRITICAL", criticalIncidents);
        bySeverity.put("HIGH", highIncidents);
        bySeverity.put("MEDIUM", mediumIncidents);
        bySeverity.put("LOW", lowIncidents);

        Map<String, Long> byStatus = new HashMap<>();
        for (Incident.Status status : Incident.Status.values()) {
            byStatus.put(status.name(), incidentRepository.countByStatus(status));
        }

        List<IncidentDtos.IncidentDto> recentIncidents = incidentRepository
                .findTop5ByOrderByCreatedAtDesc()
                .stream()
                .map(IncidentDtos.IncidentDto::from)
                .collect(Collectors.toList());

        return DashboardMetrics.builder()
                .totalIncidents(totalIncidents)
                .openIncidents(openIncidents)
                .resolvedIncidents(resolvedIncidents)
                .criticalIncidents(criticalIncidents)
                .highIncidents(highIncidents)
                .mediumIncidents(mediumIncidents)
                .lowIncidents(lowIncidents)
                .bySeverity(bySeverity)
                .byStatus(byStatus)
                .recentIncidents(recentIncidents)
                .avgResolutionHours(4.5)
                .build();
    }

    @CacheEvict(value = "dashboardMetrics", allEntries = true)
    public void evictCache() {
        log.debug("Dashboard metrics cache evicted");
    }
}
