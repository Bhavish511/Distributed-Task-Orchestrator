package com.orchestrator.backend.config;

import com.orchestrator.backend.model.ExecutionStatus;
import com.orchestrator.backend.model.ScheduledTask;
import com.orchestrator.backend.model.TaskExecution;
import com.orchestrator.backend.model.TaskStatus;
import com.orchestrator.backend.repository.ScheduledTaskRepository;
import com.orchestrator.backend.repository.TaskExecutionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Configuration
public class DummyDataInitializer {

    @Bean
    public CommandLineRunner initDummyData(ScheduledTaskRepository taskRepo, TaskExecutionRepository execRepo) {
        return args -> {
            if (taskRepo.count() == 0) {
                System.out.println("Inserting dummy data...");
                ScheduledTask task1 = new ScheduledTask();
                task1.setTaskName("Daily Data Sync");
                task1.setCronExpression("0 0 2 * * ?");
                task1.setDescription("Synchronizes master data across internal microservices");
                task1.setStatus(TaskStatus.ACTIVE);
                task1.setPayload("{\"source\": \"master-db\", \"target\": \"replica-1\"}");
                task1.setLastExecutionAt(Instant.now().minus(1, ChronoUnit.DAYS));
                task1.setNextRunAt(Instant.now().plus(6, ChronoUnit.HOURS));
                taskRepo.save(task1);

                ScheduledTask task2 = new ScheduledTask();
                task2.setTaskName("Weekly Report Generation");
                task2.setCronExpression("0 0 8 ? * MON");
                task2.setDescription("Generates weekly business performance reports");
                task2.setStatus(TaskStatus.PAUSED);
                task2.setPayload("{\"reportType\": \"business\", \"format\": \"pdf\"}");
                task2.setLastExecutionAt(Instant.now().minus(7, ChronoUnit.DAYS));
                task2.setNextRunAt(Instant.now().plus(2, ChronoUnit.DAYS));
                taskRepo.save(task2);

                if (execRepo.count() == 0) {
                    TaskExecution exec1 = new TaskExecution();
                    exec1.setScheduledTask(task1);
                    exec1.setStatus(ExecutionStatus.SUCCESS);
                    exec1.setStartTime(Instant.now().minus(24, ChronoUnit.HOURS));
                    exec1.setDuration(1500L);
                    exec1.setNodeId("worker-node-1");
                    execRepo.save(exec1);

                    TaskExecution exec2 = new TaskExecution();
                    exec2.setScheduledTask(task2);
                    exec2.setStatus(ExecutionStatus.FAILED);
                    exec2.setStartTime(Instant.now().minus(7, ChronoUnit.DAYS));
                    exec2.setDuration(450L);
                    exec2.setNodeId("worker-node-2");
                    execRepo.save(exec2);
                }
                System.out.println("Dummy data inserted successfully!");
            }
        };
    }
}
