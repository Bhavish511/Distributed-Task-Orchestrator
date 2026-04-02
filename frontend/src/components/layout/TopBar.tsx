import React, { useEffect } from 'react';
import { Search, Bell, Sun, Moon, Wifi, WifiOff, Settings } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import useTaskStore from '../../store/taskStore';
import { useApiHealth } from '../../hooks/useTasks';

const TopBar: React.FC = () => {
  const isDark = useTaskStore((s) => s.isDark);
  const toggleDark = useTaskStore((s) => s.toggleDark);
  const searchQuery = useTaskStore((s) => s.searchQuery);
  const setSearchQuery = useTaskStore((s) => s.setSearchQuery);
  const user = useTaskStore((s) => s.user);
  const logout = useTaskStore((s) => s.logout);
  const { data: health, isError: healthError } = useApiHealth();

  // Sync persisted dark mode on mount
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  const isOnline = !healthError && health?.status === 'UP';

  return (
    <header className="h-16 glass-card border-none mx-4 mt-4 mb-2 rounded-2xl flex items-center justify-between px-6 sticky top-4 z-20 overflow-visible">
      {/* Search */}
      <div className="relative w-80">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} aria-hidden="true" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search for tasks, nodes, or history..."
          aria-label="Search tasks"
          className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-400 transition-all text-slate-200 placeholder:text-slate-500"
        />
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        {/* API Health Indicator */}
        <div
          title={isOnline ? 'Backend connected' : 'Backend offline'}
          aria-label={isOnline ? 'System is online' : 'System is offline'}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            isOnline
              ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400'
          }`}
        >
          {isOnline ? <Wifi size={13} aria-hidden="true" /> : <WifiOff size={13} aria-hidden="true" />}
          <span className="hidden sm:inline">{isOnline ? 'Connected' : 'Offline'}</span>
        </div>

        {/* Dark Mode Toggle */}
        <button
          onClick={toggleDark}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>

        {/* Notifications */}
        <button 
          aria-label="View notifications"
          className="w-9 h-9 flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 transition-colors relative"
        >
          <Bell size={18} aria-hidden="true" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full ring-2 ring-white dark:ring-slate-900" />
        </button>

        {/* Settings Link */}
        <NavLink
          to="/settings"
          aria-label="Open settings"
          className={({ isActive }) =>
            `w-9 h-9 flex items-center justify-center rounded-xl transition-colors ${
              isActive
                ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600'
            }`
          }
        >
          <Settings size={18} aria-hidden="true" />
        </NavLink>

        {/* Divider + User */}
        <div className="w-px h-6 bg-slate-200 dark:bg-slate-700" />
        <div 
          className="flex items-center gap-2.5 cursor-pointer group" 
          onClick={() => logout()}
          role="button" 
          tabIndex={0} 
          title="Click to Logout"
          aria-label="User profile menu - Logout"
        >
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-rose-600 transition-colors">{user?.username || 'User'}</p>
            <p className="text-[10px] text-slate-400">Logout</p>
          </div>
          <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow">
            {user?.username ? user.username.charAt(0).toUpperCase() : 'U'}
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
