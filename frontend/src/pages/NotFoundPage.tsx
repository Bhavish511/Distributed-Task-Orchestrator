import React from 'react';
import { Link } from 'react-router-dom';
import { Home, AlertTriangle } from 'lucide-react';

const NotFoundPage: React.FC = () => (
  <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4 animate-in fade-in duration-500">
    <div className="w-24 h-24 bg-rose-50 dark:bg-rose-900/20 rounded-3xl flex items-center justify-center mb-6 shadow-xl shadow-rose-100 dark:shadow-rose-900/20">
      <AlertTriangle size={44} className="text-rose-500" aria-hidden="true" />
    </div>
    <p className="text-8xl font-black text-slate-900 dark:text-white mb-2">404</p>
    <h1 className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-3">Page Not Found</h1>
    <p className="text-slate-500 max-w-sm mb-8 text-sm">
      The page you're looking for doesn't exist or has been moved.
    </p>
    <Link
      to="/"
      aria-label="Return to Dashboard"
      className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-semibold text-sm transition-colors shadow-lg shadow-primary-500/20"
    >
      <Home size={16} aria-hidden="true" />
      Back to Dashboard
    </Link>
  </div>
);

export default NotFoundPage;
