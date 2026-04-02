import React from 'react';

export interface SkeletonProps {
  className?: string;
  variant?: 'rect' | 'circle' | 'text';
}

const Skeleton: React.FC<SkeletonProps> = ({ className = '', variant = 'rect' }) => {
  const variants: Record<string, string> = {
    rect: 'rounded-xl',
    circle: 'rounded-full',
    text: 'rounded-md h-4 w-full',
  };

  return (
    <div 
      className={`bg-slate-200 dark:bg-slate-800 animate-pulse ${variants[variant]} ${className}`}
    />
  );
};

export const CardSkeleton: React.FC = () => (
  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
    <div className="flex justify-between items-start mb-4">
      <Skeleton className="w-12 h-12" variant="rect" />
    </div>
    <div className="space-y-3">
      <Skeleton className="w-1/2 h-4" variant="text" />
      <Skeleton className="w-3/4 h-8" variant="text" />
      <Skeleton className="w-1/3 h-3" variant="text" />
    </div>
  </div>
);

export interface TableSkeletonProps {
  rows?: number;
}

export const TableSkeleton: React.FC<TableSkeletonProps> = ({ rows = 5 }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
    <div className="space-y-1">
      {[...Array(rows)].map((_, i) => (
        <div key={`table-skeleton-${i}`} className="px-6 py-4 flex items-center justify-between border-b border-slate-50 dark:border-slate-800/60 last:border-0">
          <div className="flex flex-col gap-2 w-1/4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
      ))}
    </div>
  </div>
);

// Section 3: Add StatsSkeleton for 5-column dashboard KPI loading
export const StatsSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-5">
    {[...Array(5)].map((_, i) => (
      <CardSkeleton key={`stats-skeleton-${i}`} />
    ))}
  </div>
);

export default Skeleton;
