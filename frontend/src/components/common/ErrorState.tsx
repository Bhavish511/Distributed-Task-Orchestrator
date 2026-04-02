import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './Button';

export interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

const ErrorState: React.FC<ErrorStateProps> = ({ message = 'Failed to load data.', onRetry }) => (
  <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-900 rounded-2xl border border-rose-100 dark:border-rose-900/30 shadow-sm text-center">
    <div className="w-12 h-12 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-full flex items-center justify-center mb-4">
      <AlertTriangle size={24} aria-hidden="true" />
    </div>
    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-4">{message}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" onClick={onRetry} aria-label="Retry loading data">
        Retry
      </Button>
    )}
  </div>
);

export default ErrorState;
