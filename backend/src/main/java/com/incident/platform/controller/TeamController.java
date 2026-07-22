package com.incident.platform.controller;

import com.incident.platform.dto.IncidentDtos;
import com.incident.platform.model.Team;
import com.incident.platform.repository.TeamRepository;
import com.incident.platform.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/teams")
@RequiredArgsConstructor
public class TeamController {

    private final TeamRepository teamRepository;
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<List<IncidentDtos.TeamDto>> getTeams() {
        List<IncidentDtos.TeamDto> teams = teamRepository.findAll()
                .stream()
                .map(IncidentDtos.TeamDto::from)
                .collect(Collectors.toList());
        return ResponseEntity.ok(teams);
    }

    @GetMapping("/{id}")
    public ResponseEntity<IncidentDtos.TeamDto> getTeam(@PathVariable UUID id) {
        return teamRepository.findById(id)
                .map(IncidentDtos.TeamDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
