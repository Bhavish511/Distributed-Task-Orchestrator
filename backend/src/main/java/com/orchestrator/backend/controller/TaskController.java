package com.orchestrator.backend.controller;

import com.orchestrator.backend.dto.CreateTaskRequest;
import com.orchestrator.backend.model.ScheduledTask;
import com.orchestrator.backend.model.TaskExecution;
import com.orchestrator.backend.repository.ScheduledTaskRepository;
import com.orchestrator.backend.repository.TaskExecutionRepository;
import com.orchestrator.backend.service.TaskService;
import org.quartz.SchedulerException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.UUID;

@RestController
@RequestMapping("/api/tasks")
public class TaskController {

    private final ScheduledTaskRepository repository;
    private final TaskExecutionRepository executionRepository;
    private final TaskService taskService;

    public TaskController(ScheduledTaskRepository repository, TaskExecutionRepository executionRepository, TaskService taskService) {
        this.repository = repository;
        this.executionRepository = executionRepository;
        this.taskService = taskService;
    }

    @GetMapping
    public Page<ScheduledTask> getAllTasks(Pageable pageable) {
        return repository.findAll(pageable);
    }

    @GetMapping("/list")
    public java.util.List<ScheduledTask> getTaskList() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<ScheduledTask> getTask(@PathVariable UUID id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ScheduledTask createTask(@Valid @RequestBody CreateTaskRequest request) throws SchedulerException {
        return taskService.createTask(request);
    }

    @PutMapping("/{id}")
    public ScheduledTask updateTask(@PathVariable UUID id, @Valid @RequestBody CreateTaskRequest request) throws SchedulerException {
        return taskService.updateTask(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTask(@PathVariable UUID id) throws SchedulerException {
        taskService.deleteTask(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/status")
    public ScheduledTask toggleTaskStatus(@PathVariable UUID id) throws SchedulerException {
        return taskService.toggleTaskStatus(id);
    }
    
    @PostMapping("/{id}/trigger")
    public ResponseEntity<Void> triggerTask(@PathVariable UUID id) throws SchedulerException {
        taskService.triggerTask(id);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{id}/executions")
    public org.springframework.data.domain.Page<TaskExecution> getTaskExecutions(@PathVariable UUID id, org.springframework.data.domain.Pageable pageable) {
        return executionRepository.findByScheduledTaskTaskIdOrderByStartTimeDesc(id, pageable);
    }

    @GetMapping("/{id}/children")
    public java.util.List<ScheduledTask> getTaskChildren(@PathVariable UUID id) {
        return repository.findByParentTaskId(id);
    }
}
