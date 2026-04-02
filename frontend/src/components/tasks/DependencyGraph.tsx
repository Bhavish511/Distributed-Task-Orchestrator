import React from 'react';
import { Link } from 'react-router-dom';
import { ScheduledTask } from '../../types/task.types';
import { ArrowDown, Zap } from 'lucide-react';

interface DependencyGraphProps {
  currentTask: ScheduledTask;
  parentTask?: ScheduledTask | null;
  children: ScheduledTask[];
}

const Node: React.FC<{ task: ScheduledTask; isCurrent?: boolean }> = ({ task, isCurrent }) => (
  <Link
    to={`/tasks/${task.taskId}`}
    className={`group relative flex flex-col items-center p-4 min-w-[200px] transition-all duration-500 ${
      isCurrent 
        ? 'glass-card border-primary-500/50 shadow-lg shadow-primary-500/10 scale-105 z-10' 
        : 'bg-white/5 borer border-white/10 hover:border-white/30 hover:bg-white/10'
    } rounded-2xl`}
  >
    {isCurrent && (
      <div className="absolute -top-3 px-3 py-0.5 bg-primary-600 text-[10px] font-bold text-white rounded-full uppercase tracking-widest animate-pulse">
        Current Node
      </div>
    )}
    <div className={`p-2 rounded-xl mb-2 ${isCurrent ? 'bg-primary-500/20 text-primary-400' : 'bg-white/5 text-slate-400'}`}>
      <Zap size={18} />
    </div>
    <span className={`text-sm font-bold truncate max-w-full ${isCurrent ? 'text-white' : 'text-slate-300 group-hover:text-white'}`}>
      {task.taskName}
    </span>
    <span className="text-[10px] text-slate-500 font-mono mt-1">
      {task.cronExpression}
    </span>
  </Link>
);

const DependencyGraph: React.FC<DependencyGraphProps> = ({ currentTask, parentTask, children }) => {
  return (
    <div className="flex flex-col items-center py-8 space-y-12 overflow-x-auto min-h-[400px] justify-center">
      {/* Parent Section */}
      {parentTask ? (
        <div className="flex flex-col items-center space-y-6">
          <Node task={parentTask} />
          <div className="flex flex-col items-center">
            <div className="w-0.5 h-12 bg-gradient-to-b from-indigo-500 to-primary-500 animate-pulse"></div>
            <ArrowDown size={16} className="text-primary-500 -mt-1" />
          </div>
        </div>
      ) : (
        <div className="text-[10px] uppercase font-bold text-slate-600 tracking-[0.2em] mb-4">
          Root Task (No Ancestors)
        </div>
      )}

      {/* Current Task */}
      <div className="flex flex-col items-center">
        <Node task={currentTask} isCurrent />
        {children.length > 0 && (
          <div className="flex flex-col items-center mt-6">
            <div className="w-0.5 h-12 bg-gradient-to-b from-primary-500 to-emerald-500 animate-pulse"></div>
            <ArrowDown size={16} className="text-emerald-500 -mt-1" />
          </div>
        )}
      </div>

      {/* Children Section */}
      {children.length > 0 ? (
        <div className="flex flex-wrap justify-center gap-6">
          {children.map((child) => (
            <Node key={child.taskId} task={child} />
          ))}
        </div>
      ) : (
        <div className="text-[10px] uppercase font-bold text-slate-600 tracking-[0.2em] mt-4">
          Terminal Node (No Children)
        </div>
      )}
    </div>
  );
};

export default DependencyGraph;
