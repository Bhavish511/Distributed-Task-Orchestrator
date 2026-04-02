package com.orchestrator.backend.controller;

import com.orchestrator.backend.dto.DashboardStats;
import com.orchestrator.backend.model.ExecutionStatus;
import com.orchestrator.backend.repository.ScheduledTaskRepository;
import com.orchestrator.backend.repository.TaskExecutionRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final ScheduledTaskRepository taskRepository;
    private final TaskExecutionRepository execRepository;

    public DashboardController(ScheduledTaskRepository taskRepository, TaskExecutionRepository execRepository) {
        this.taskRepository = taskRepository;
        this.execRepository = execRepository;
    }

    @GetMapping("/stats")
    public DashboardStats getStats() {
        DashboardStats stats = new DashboardStats();
        stats.setTotalTasks(taskRepository.count());
        
        Instant yesterday = Instant.now().minus(24, ChronoUnit.HOURS);
        stats.setSuccessful(execRepository.countByStatusAndStartTimeAfter(ExecutionStatus.SUCCESS, yesterday));
        stats.setFailed(execRepository.countByStatusAndStartTimeAfter(ExecutionStatus.FAILED, yesterday));
        stats.setRunningNow(execRepository.countByStatus(ExecutionStatus.RUNNING));
        
        long totalSuccess = execRepository.countByStatus(com.orchestrator.backend.model.ExecutionStatus.SUCCESS);
        long totalFailed = execRepository.countByStatus(com.orchestrator.backend.model.ExecutionStatus.FAILED);
        long total = totalSuccess + totalFailed;
        stats.setSuccessRate(total == 0 ? 100.0 : (double) totalSuccess / total * 100.0);
        
        // Active Nodes: distinct nodeIds in the last 1 hour
        Instant oneHourAgo = Instant.now().minus(1, ChronoUnit.HOURS);
        stats.setActiveNodes(execRepository.countActiveNodesAfter(oneHourAgo));
        
        // Simple Uptime Estimation (in a real app this would be tracked from process start)
        stats.setUptimeHours(24); // Placeholder for 24h as a baseline
        
        stats.setExecutionsByDay(new ArrayList<>());
        return stats;
    }
}
