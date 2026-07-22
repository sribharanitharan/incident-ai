package com.incident.platform.controller;

import com.incident.platform.dto.DashboardMetrics;
import com.incident.platform.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/metrics")
    public ResponseEntity<DashboardMetrics> getMetrics() {
        return ResponseEntity.ok(dashboardService.getMetrics());
    }

    @PostMapping("/metrics/evict")
    public ResponseEntity<Void> evictCache() {
        dashboardService.evictCache();
        return ResponseEntity.noContent().build();
    }
}
