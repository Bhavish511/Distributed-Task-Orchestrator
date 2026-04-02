import React from 'react';
import { RefreshCcw } from 'lucide-react';

export interface RetryBadgeProps {
  attemptNumber: number;
  maxRetries: number;
}

const RetryBadge: React.FC<RetryBadgeProps> = ({ attemptNumber, maxRetries }) => {
  if (attemptNumber <= 1) {
    return null;
  }

  if (attemptNumber <= maxRetries) {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-[10px] px-2 py-0.5 rounded border bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800" aria-label={`Retry ${attemptNumber} of ${maxRetries}`}>
        <RefreshCcw size={10} />
        Retry {attemptNumber}/{maxRetries}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 font-semibold text-[10px] px-2 py-0.5 rounded border bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-800" aria-label="Retries Exhausted">
      <RefreshCcw size={10} />
      Retries Exhausted
    </span>
  );
};

export default RetryBadge;
