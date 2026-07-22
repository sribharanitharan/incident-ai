package com.incident.platform.repository;

import com.incident.platform.model.Postmortem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface PostmortemRepository extends JpaRepository<Postmortem, UUID> {
    Optional<Postmortem> findByIncidentId(UUID incidentId);
    boolean existsByIncidentId(UUID incidentId);
}
