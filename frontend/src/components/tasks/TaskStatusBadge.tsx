import React from 'react';
import Badge from '../common/Badge';
import { TaskStatus } from '../../types/task.types';

export interface TaskStatusBadgeProps {
  status: TaskStatus | string;
}

const TaskStatusBadge: React.FC<TaskStatusBadgeProps> = ({ status }) => {
  const variants: Record<string, 'success' | 'warning' | 'info' | 'danger' | 'neutral'> = {
    ACTIVE: 'success',
    PAUSED: 'warning',
    COMPLETED: 'info',
    FAILED: 'danger',
    SCHEDULED: 'neutral',
  };

  return (
    <Badge variant={variants[status] || 'neutral'}>
      {status}
    </Badge>
  );
};

export default TaskStatusBadge;
