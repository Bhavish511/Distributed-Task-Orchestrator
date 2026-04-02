package com.orchestrator.backend.controller;

import com.orchestrator.backend.model.TaskExecution;
import com.orchestrator.backend.repository.TaskExecutionRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/executions")
public class ExecutionController {

    private final TaskExecutionRepository repository;

    public ExecutionController(TaskExecutionRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public Page<TaskExecution> getAllExecutions(Pageable pageable) {
        return repository.findAll(pageable);
    }
}
