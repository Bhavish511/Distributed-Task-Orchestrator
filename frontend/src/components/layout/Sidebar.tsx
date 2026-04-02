import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  History,
  Settings,
  ChevronRight,
  Activity,
  Plus,
  LucideIcon
} from 'lucide-react';

interface NavItem {
  name: string;
  path: string;
  icon: LucideIcon;
  end?: boolean;
}

const navItems: NavItem[] = [
  { name: 'Dashboard', path: '/',        icon: LayoutDashboard, end: true },
  { name: 'Tasks',     path: '/tasks',   icon: Calendar },
  { name: 'History',   path: '/history', icon: History  },
];

const Sidebar: React.FC = () => {
  const navigate = useNavigate();

  return (
    <aside className="w-64 glass-card border-r-0 flex flex-col h-screen sticky top-0 z-30 m-4 rounded-3xl">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3 border-b border-white/10">
        <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 animate-float">
          <Activity size={24} />
        </div>
        <div>
          <span className="font-bold text-xl tracking-tight gradient-text block leading-tight">
            Orchestrator
          </span>
          <span className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">Core Engine</span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 px-3 mb-2">Main Menu</p>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.end}
            aria-label={`Navigate to ${item.name}`}
            className={({ isActive }) =>
              `flex items-center justify-between px-4 py-3 rounded-2xl transition-all duration-300 group ${
                isActive
                  ? 'bg-white/10 text-white font-bold shadow-lg shadow-black/20'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <div className="flex items-center gap-3">
              <item.icon size={18} />
              <span className="text-sm">{item.name}</span>
            </div>
            <ChevronRight size={14} className="opacity-0 group-hover:opacity-60 transition-opacity" />
          </NavLink>
        ))}

        {/* Quick Create */}
        <div className="pt-4">
          <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400 px-3 mb-2">Quick Actions</p>
          <button
            onClick={() => navigate('/tasks')}
            aria-label="Create New Task"
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl w-full text-slate-500 dark:text-slate-400 hover:bg-primary-50 dark:hover:bg-primary-900/10 hover:text-primary-600 dark:hover:text-primary-400 transition-all text-sm group"
          >
            <Plus size={18} />
            New Task
            <ChevronRight size={14} className="ml-auto opacity-0 group-hover:opacity-60 transition-opacity" />
          </button>
        </div>
      </nav>

      {/* Settings + Version */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1">
        <NavLink
          to="/settings"
          aria-label="Navigate to Settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-4 py-2.5 rounded-xl w-full transition-all text-sm ${
              isActive
                ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 font-semibold'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
            }`
          }
        >
          <Settings size={18} />
          Settings
        </NavLink>
        <p className="text-[9px] text-slate-300 dark:text-slate-600 px-4 pt-1">v1.0.0 · Orchestrator UI</p>
      </div>
    </aside>
  );
};

export default Sidebar;
