package com.orchestrator.backend.service;

import com.orchestrator.backend.dto.CreateTaskRequest;
import com.orchestrator.backend.job.TaskExecutionJob;
import com.orchestrator.backend.model.ScheduledTask;
import com.orchestrator.backend.model.TaskStatus;
import com.orchestrator.backend.repository.ScheduledTaskRepository;
import org.quartz.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class TaskService {
    
    private static final Logger log = LoggerFactory.getLogger(TaskService.class);

    private final ScheduledTaskRepository repository;
    private final Scheduler scheduler;

    public TaskService(ScheduledTaskRepository repository, Scheduler scheduler) {
        this.repository = repository;
        this.scheduler = scheduler;
    }

    @Transactional
    public ScheduledTask createTask(CreateTaskRequest request) throws SchedulerException {
        ScheduledTask task = new ScheduledTask();
        if (!CronExpression.isValidExpression(request.getCronExpression())) {
            throw new IllegalArgumentException("Invalid Cron expression: " + request.getCronExpression());
        }
        
        task.setTaskName(request.getTaskName());
        task.setCronExpression(request.getCronExpression());
        task.setDescription(request.getDescription());
        task.setPayload(request.getPayload());
        task.setStatus(TaskStatus.ACTIVE);
        task.setTags(request.getTags());
        
        if (request.getParentTaskId() != null && !request.getParentTaskId().isEmpty()) {
            UUID parentId = UUID.fromString(request.getParentTaskId());
            validateCircularDependency(null, parentId);
            task.setParentTaskId(parentId);
        }
        
        task = repository.save(task);

        scheduleJob(task);
        
        updateNextRunTime(task);
        return repository.save(task);
    }

    @Transactional
    public ScheduledTask updateTask(UUID id, CreateTaskRequest request) throws SchedulerException {
        ScheduledTask task = repository.findById(id).orElseThrow(() -> new IllegalArgumentException("Task not found"));
        
        // If cron changed, we need to reschedule
        boolean cronChanged = !task.getCronExpression().equals(request.getCronExpression());
        
        if (!CronExpression.isValidExpression(request.getCronExpression())) {
            throw new IllegalArgumentException("Invalid Cron expression: " + request.getCronExpression());
        }
        
        task.setTaskName(request.getTaskName());
        task.setCronExpression(request.getCronExpression());
        task.setDescription(request.getDescription());
        task.setPayload(request.getPayload());
        task.setTags(request.getTags());

        if (request.getParentTaskId() != null && !request.getParentTaskId().isEmpty()) {
            UUID parentId = UUID.fromString(request.getParentTaskId());
            if (parentId.equals(id)) {
                throw new IllegalArgumentException("A task cannot be its own parent");
            }
            validateCircularDependency(id, parentId);
            task.setParentTaskId(parentId);
        } else {
            task.setParentTaskId(null);
        }
        
        if (cronChanged) {
            unscheduleJob(id);
            if (task.getStatus() == TaskStatus.ACTIVE) {
                scheduleJob(task);
            }
        }
        
        updateNextRunTime(task);
        return repository.save(task);
    }

    @Transactional
    public void deleteTask(UUID id) throws SchedulerException {
        // Nullify parent reference for children to maintain hierarchy integrity
        List<ScheduledTask> children = repository.findByParentTaskId(id);
        for (ScheduledTask child : children) {
            child.setParentTaskId(null);
            repository.save(child);
        }
        
        unscheduleJob(id);
        repository.deleteById(id);
    }

    @Transactional
    public ScheduledTask toggleTaskStatus(UUID id) throws SchedulerException {
        ScheduledTask task = repository.findById(id).orElseThrow(() -> new IllegalArgumentException("Task not found"));
        JobKey jobKey = JobKey.jobKey(id.toString(), "orchestrator");
        
        if (task.getStatus() == TaskStatus.ACTIVE) {
            task.setStatus(TaskStatus.PAUSED);
            scheduler.pauseJob(jobKey);
        } else {
            task.setStatus(TaskStatus.ACTIVE);
            scheduler.resumeJob(jobKey);
        }
        
        updateNextRunTime(task);
        return repository.save(task);
    }

    @Transactional
    public void triggerTask(UUID id) throws SchedulerException {
        JobKey jobKey = JobKey.jobKey(id.toString(), "orchestrator");
        if (scheduler.checkExists(jobKey)) {
            log.info("Triggering existing job for task: {}", id);
            scheduler.triggerJob(jobKey);
        } else {
            // Task might be paused or not yet scheduled in Quartz
            log.info("Creating temporary trigger for manual task execution: {}", id);
            ScheduledTask task = repository.findById(id).orElseThrow();
            
            JobDetail jobDetail = JobBuilder.newJob(TaskExecutionJob.class)
                .withIdentity("manual_" + id.toString() + "_" + System.currentTimeMillis(), "manual")
                .usingJobData("taskId", task.getTaskId().toString())
                .storeDurably(true)
                .build();
            
            Trigger trigger = TriggerBuilder.newTrigger()
                .withIdentity("manual_trigger_" + id.toString() + "_" + System.currentTimeMillis(), "manual")
                .startNow()
                .build();
                
            scheduler.scheduleJob(jobDetail, trigger);
        }
    }

    @Transactional
    public void triggerChildTasks(UUID parentTaskId) {
        List<ScheduledTask> children = repository.findByParentTaskId(parentTaskId);
        for (ScheduledTask child : children) {
            try {
                log.info("Triggering child task: {} (ID: {})", child.getTaskName(), child.getTaskId());
                triggerTask(child.getTaskId());
            } catch (SchedulerException e) {
                log.error("Failed to trigger child task: {}", child.getTaskId(), e);
            }
        }
    }

    private void scheduleJob(ScheduledTask task) throws SchedulerException {
        JobDetail jobDetail = JobBuilder.newJob(TaskExecutionJob.class)
                .withIdentity(task.getTaskId().toString(), "orchestrator")
                .storeDurably(true)
                .build();

        CronTrigger trigger = TriggerBuilder.newTrigger()
                .withIdentity(task.getTaskId().toString(), "orchestrator")
                .withSchedule(CronScheduleBuilder.cronSchedule(task.getCronExpression()))
                .build();

        scheduler.scheduleJob(jobDetail, trigger);
    }

    private void unscheduleJob(UUID id) throws SchedulerException {
        JobKey jobKey = JobKey.jobKey(id.toString(), "orchestrator");
        scheduler.deleteJob(jobKey);
    }

    private void updateNextRunTime(ScheduledTask task) throws SchedulerException {
        TriggerKey triggerKey = TriggerKey.triggerKey(task.getTaskId().toString(), "orchestrator");
        Trigger trigger = scheduler.getTrigger(triggerKey);
        if (trigger != null && trigger.getNextFireTime() != null) {
            task.setNextRunAt(trigger.getNextFireTime().toInstant());
        } else {
            task.setNextRunAt(null);
        }
    }

    private void validateCircularDependency(UUID currentTaskId, UUID parentId) {
        if (currentTaskId != null && currentTaskId.equals(parentId)) {
            throw new IllegalArgumentException("Task dependency cycle detected: A task cannot depend on itself.");
        }
        
        UUID nextParentId = parentId;
        while (nextParentId != null) {
            ScheduledTask parent = repository.findById(nextParentId).orElse(null);
            if (parent == null) break;
            
            nextParentId = parent.getParentTaskId();
            if (currentTaskId != null && currentTaskId.equals(nextParentId)) {
                throw new IllegalArgumentException("Task dependency cycle detected: Setting this parent would create a loop.");
            }
            
            // Prevent infinite loop if DB is already corrupted
            if (nextParentId != null && nextParentId.equals(parentId)) {
                throw new IllegalArgumentException("Existing task dependency cycle detected in the chain.");
            }
        }
    }
}
