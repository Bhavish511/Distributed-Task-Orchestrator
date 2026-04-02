import React from 'react';
import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { Play, CheckCircle2, XCircle, ChevronRight, Zap, LucideIcon } from 'lucide-react';
import { ExecutionUpdateMessage } from '../../types/task.types';

interface StatusConfig {
  icon: LucideIcon;
  bg: string;
  dot: string;
  label: string;
}

const statusConfig: Record<string, StatusConfig> = {
  SUCCESS: {
    icon: CheckCircle2,
    bg: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
    dot: 'bg-emerald-500',
    label: 'text-emerald-600 dark:text-emerald-400',
  },
  FAILED: {
    icon: XCircle,
    bg: 'bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400',
    dot: 'bg-rose-500',
    label: 'text-rose-600 dark:text-rose-400',
  },
  RUNNING: {
    icon: Zap,
    bg: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
    dot: 'bg-blue-500 animate-pulse',
    label: 'text-blue-600 dark:text-blue-400',
  },
  EXECUTING: {
    icon: Zap,
    bg: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
    dot: 'bg-blue-500 animate-pulse',
    label: 'text-blue-600 dark:text-blue-400',
  },
  default: {
    icon: Play,
    bg: 'bg-slate-100 dark:bg-slate-800 text-slate-500',
    dot: 'bg-slate-400',
    label: 'text-slate-500',
  },
};

export interface LiveFeedProps {
  updates: ExecutionUpdateMessage[];
}

const LiveFeed: React.FC<LiveFeedProps> = ({ updates }) => {
  const isEmpty = updates.length === 0;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col h-full min-h-[400px]">
      {/* Header */}
      <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <h3 className="font-bold text-base dark:text-white">Live Feed</h3>
          {updates.length > 0 && (
            <span className="text-xs bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 font-bold px-2 py-0.5 rounded-full">
              {updates.length}
            </span>
          )}
        </div>
        <Link
          to="/history"
          aria-label="View all executions history"
          className="text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 flex items-center gap-1 transition-colors"
        >
          View All
          <ChevronRight size={12} aria-hidden="true" />
        </Link>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto w-full">
        {isEmpty ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-3 py-12">
            <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center">
              <Play size={24} className="text-slate-300 dark:text-slate-600" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium">Waiting for live updates…</p>
            <p className="text-xs text-slate-300 dark:text-slate-600">Events from the backend will appear here</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50 dark:divide-slate-800/60">
            {updates.map((update, index) => {
              const cfg = statusConfig[update.status] || statusConfig.default;
              const Icon = cfg.icon;
              return (
                <div
                  key={update.executionId || `live-feed-${index}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`View execution ${update.taskName}`}
                  className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group"
                >
                  <div className={`p-2 rounded-xl flex-shrink-0 ${cfg.bg}`}>
                    <Icon size={15} aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate dark:text-slate-200">{update.taskName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-[10px] font-bold uppercase tracking-wide ${cfg.label}`}>
                        {update.status}
                      </span>
                      {update.duration != null && (
                        <span className="text-[10px] text-slate-400">· {update.duration}ms</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-[10px] text-slate-400">
                      {formatDistanceToNow(new Date(update.timestamp || Date.now()), { addSuffix: true })}
                    </p>
                    <ChevronRight size={12} className="text-slate-300 group-hover:text-slate-400 ml-auto mt-0.5 transition-colors" aria-hidden="true" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveFeed;
