package com.orchestrator.backend.job;

import com.orchestrator.backend.model.ExecutionStatus;
import com.orchestrator.backend.model.ScheduledTask;
import com.orchestrator.backend.model.TaskExecution;
import com.orchestrator.backend.repository.ScheduledTaskRepository;
import com.orchestrator.backend.repository.TaskExecutionRepository;
import com.orchestrator.backend.service.WebSocketNotificationService;
import com.orchestrator.backend.service.TaskService;
import org.quartz.JobExecutionContext;
import org.quartz.JobExecutionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.quartz.QuartzJobBean;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Component
public class TaskExecutionJob extends QuartzJobBean {

    private static final Logger log = LoggerFactory.getLogger(TaskExecutionJob.class);

    @Autowired
    private ScheduledTaskRepository taskRepository;

    @Autowired
    private TaskExecutionRepository executionRepository;

    @Autowired
    private WebSocketNotificationService notificationService;

    @Autowired
    private TaskService taskService;

    @Override
    @Transactional
    protected void executeInternal(JobExecutionContext context) throws JobExecutionException {
        String taskIdStr = context.getJobDetail().getJobDataMap().getString("taskId");
        if (taskIdStr == null) {
            taskIdStr = context.getJobDetail().getKey().getName();
        }
        
        UUID taskId;
        try {
            taskId = UUID.fromString(taskIdStr);
        } catch (IllegalArgumentException e) {
            log.error("Invalid UUID for task (JobKey: {}, DataMap: {}): {}", 
                context.getJobDetail().getKey().getName(), 
                context.getJobDetail().getJobDataMap().getString("taskId"),
                taskIdStr);
            return;
        }

        ScheduledTask task = taskRepository.findById(taskId).orElse(null);
        if (task == null) {
            log.warn("Task not found for Execution Job: {}", taskId);
            return;
        }

        int maxRetries = 3;
        int currentAttempt = 0;
        boolean success = false;

        while (currentAttempt <= maxRetries && !success) {
            // 1. Create Execution Record (RUNNING)
            TaskExecution execution = new TaskExecution();
            execution.setScheduledTask(task);
            execution.setStatus(ExecutionStatus.RUNNING);
            execution.setStartTime(Instant.now());
            execution.setNodeId(getNodeId());
            execution.setRetryCount(currentAttempt);
            execution = executionRepository.save(execution);

            notificationService.broadcastExecutionUpdate(execution);

            // 2. Simulate Work
            try {
                long workDuration = simulateWork(task.getPayload());
                execution.setDuration(workDuration);
                execution.setStatus(ExecutionStatus.SUCCESS);
                execution = executionRepository.save(execution);
                success = true;
                log.info("Task {} succeeded on attempt {}", task.getTaskName(), currentAttempt);
                
                // Trigger child tasks
                taskService.triggerChildTasks(taskId);
            } catch (Exception e) {
                log.error("Task {} failed on attempt {}", task.getTaskName(), currentAttempt, e);
                execution.setDuration(Duration.between(execution.getStartTime(), Instant.now()).toMillis());
                execution.setStatus(ExecutionStatus.FAILED);
                execution = executionRepository.save(execution);
                currentAttempt++;
                
                if (currentAttempt <= maxRetries) {
                    try { Thread.sleep(2000); } catch (InterruptedException ie) { Thread.currentThread().interrupt(); }
                }
            }

            // Update task last execution time
            task.setLastExecutionAt(Instant.now());
            taskRepository.save(task);

            // Broadcast completion
            notificationService.broadcastExecutionUpdate(execution);
        }
    }

    private long simulateWork(String payload) throws InterruptedException {
        // Just simulate variable delay to make the UI look alive
        long ms = ThreadLocalRandom.current().nextLong(500, 3000);
        
        // Fail if payload contains "fail": true
        if (payload != null && payload.contains("\"fail\":true")) {
            Thread.sleep(Math.min(ms, 1000));
            throw new RuntimeException("Simulated task failure based on payload");
        }
        
        Thread.sleep(ms);
        return ms;
    }

    private String getNodeId() {
        // In a real distributed system, we would return the current host/pod name
        String host = System.getenv("HOSTNAME");
        return host != null ? host : "worker-node-" + ThreadLocalRandom.current().nextInt(1, 10);
    }
}
