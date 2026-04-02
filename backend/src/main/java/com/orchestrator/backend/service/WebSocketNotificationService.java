package com.orchestrator.backend.service;

import com.orchestrator.backend.model.TaskExecution;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Service
public class WebSocketNotificationService {
    
    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketNotificationService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    public void broadcastExecutionUpdate(TaskExecution execution) {
        messagingTemplate.convertAndSend("/topic/task-updates", execution);
    }
}
