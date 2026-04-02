package com.orchestrator.backend.repository;

import com.orchestrator.backend.model.TaskExecution;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.UUID;

@Repository
public interface TaskExecutionRepository extends JpaRepository<TaskExecution, UUID> {
    
    long countByStatusAndStartTimeAfter(com.orchestrator.backend.model.ExecutionStatus status, Instant after);
    
    long countByStatus(com.orchestrator.backend.model.ExecutionStatus status);
    
    @Query("SELECT COUNT(DISTINCT e.nodeId) FROM TaskExecution e WHERE e.startTime > :after")
    long countActiveNodesAfter(Instant after);
    
    org.springframework.data.domain.Page<TaskExecution> findByScheduledTaskTaskIdOrderByStartTimeDesc(UUID taskId, org.springframework.data.domain.Pageable pageable);
}
