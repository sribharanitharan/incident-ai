package com.incident.platform.repository;

import com.incident.platform.model.Incident;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Repository
public interface IncidentRepository extends JpaRepository<Incident, UUID> {

    Page<Incident> findByStatusOrderByCreatedAtDesc(Incident.Status status, Pageable pageable);

    Page<Incident> findBySeverityOrderByCreatedAtDesc(Incident.Severity severity, Pageable pageable);

    @Query("""
        SELECT i FROM Incident i
        WHERE (:status IS NULL OR i.status = :status)
          AND (:severity IS NULL OR i.severity = :severity)
          AND (:search IS NULL OR LOWER(i.title) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY i.createdAt DESC
    """)
    Page<Incident> findWithFilters(
            @Param("status") Incident.Status status,
            @Param("severity") Incident.Severity severity,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("SELECT COUNT(i) FROM Incident i WHERE i.status = :status")
    long countByStatus(@Param("status") Incident.Status status);

    @Query("SELECT COUNT(i) FROM Incident i WHERE i.severity = :severity")
    long countBySeverity(@Param("severity") Incident.Severity severity);

    @Query("""
        SELECT i.severity as severity, COUNT(i) as count
        FROM Incident i
        GROUP BY i.severity
    """)
    List<Map<String, Object>> countGroupedBySeverity();

    @Query("""
        SELECT i.status as status, COUNT(i) as count
        FROM Incident i
        GROUP BY i.status
    """)
    List<Map<String, Object>> countGroupedByStatus();

    List<Incident> findTop5ByOrderByCreatedAtDesc();
}
