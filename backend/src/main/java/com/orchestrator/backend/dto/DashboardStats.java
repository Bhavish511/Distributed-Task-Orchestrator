package com.orchestrator.backend.dto;

import java.util.List;
import java.util.Map;

public class DashboardStats {
    private long totalTasks;
    private long successful;
    private long failed;
    private long runningNow;
    private double successRate;
    private long activeNodes;
    private long uptimeHours;
    private List<Map<String, Object>> executionsByDay;

    public long getTotalTasks() { return totalTasks; }
    public void setTotalTasks(long totalTasks) { this.totalTasks = totalTasks; }

    public long getSuccessful() { return successful; }
    public void setSuccessful(long successful) { this.successful = successful; }

    public long getFailed() { return failed; }
    public void setFailed(long failed) { this.failed = failed; }

    public long getRunningNow() { return runningNow; }
    public void setRunningNow(long runningNow) { this.runningNow = runningNow; }

    public double getSuccessRate() { return successRate; }
    public void setSuccessRate(double successRate) { this.successRate = successRate; }

    public List<Map<String, Object>> getExecutionsByDay() { return executionsByDay; }
    public void setExecutionsByDay(List<Map<String, Object>> executionsByDay) { this.executionsByDay = executionsByDay; }

    public long getActiveNodes() { return activeNodes; }
    public void setActiveNodes(long activeNodes) { this.activeNodes = activeNodes; }

    public long getUptimeHours() { return uptimeHours; }
    public void setUptimeHours(long uptimeHours) { this.uptimeHours = uptimeHours; }
}
