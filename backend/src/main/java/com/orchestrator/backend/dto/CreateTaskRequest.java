package com.orchestrator.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CreateTaskRequest {
    @NotBlank
    @Size(min = 3, max = 255)
    private String taskName;

    @NotBlank
    private String cronExpression;

    @Size(max = 500)
    private String description;

    private String payload;

    private String parentTaskId;
    
    private String tags;

    public String getTaskName() { return taskName; }
    public void setTaskName(String taskName) { this.taskName = taskName; }

    public String getCronExpression() { return cronExpression; }
    public void setCronExpression(String cronExpression) { this.cronExpression = cronExpression; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getPayload() { return payload; }
    public void setPayload(String payload) { this.payload = payload; }

    public String getParentTaskId() { return parentTaskId; }
    public void setParentTaskId(String parentTaskId) { this.parentTaskId = parentTaskId; }

    public String getTags() { return tags; }
    public void setTags(String tags) { this.tags = tags; }
}
