import React, { useState } from 'react';
import { Settings, Server, Clock, Palette, Info, Save, RefreshCw, LucideIcon } from 'lucide-react';
import useTaskStore from '../store/taskStore';
import Button from '../components/common/Button';

interface SectionProps {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ icon: Icon, title, children }) => (
  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
    <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
      <div className="p-2 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-xl">
        <Icon size={18} aria-hidden="true" />
      </div>
      <h2 className="font-bold text-slate-800 dark:text-slate-100">{title}</h2>
    </div>
    <div className="p-6 space-y-5">{children}</div>
  </div>
);

interface FieldProps {
  label: string;
  hint?: string;
  children: React.ReactNode;
  htmlFor?: string;
}

const Field: React.FC<FieldProps> = ({ label, hint, children, htmlFor }) => (
  <div>
    <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">
      {label}
    </label>
    {hint && <p className="text-xs text-slate-400 mb-2">{hint}</p>}
    {children}
  </div>
);

const inputCls = `w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700
  bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-primary-500/20
  focus:border-primary-500 outline-none transition-all dark:text-slate-200`;

const POLL_OPTIONS = [
  { label: '10 seconds', value: 10000 },
  { label: '30 seconds', value: 30000 },
  { label: '1 minute',  value: 60000 },
  { label: '5 minutes', value: 300000 },
];

const SettingsPage: React.FC = () => {
  const store = useTaskStore();
  const [apiUrl, setApiUrl] = useState(store.apiBaseUrl);
  const [wsUrl,  setWsUrl]  = useState(store.wsBaseUrl);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    store.setApiBaseUrl(apiUrl);
    store.setWsBaseUrl(wsUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold dark:text-white mb-1 flex items-center gap-3">
          <Settings size={28} className="text-primary-500" aria-hidden="true" />
          Settings
        </h1>
        <p className="text-slate-500 text-sm">Configure your orchestrator frontend preferences.</p>
      </div>

      {/* Connection */}
      <Section icon={Server} title="API Connection">
        <Field label="API Base URL" hint="The root URL of your backend REST API." htmlFor="apiUrl">
          <input 
            id="apiUrl"
            value={apiUrl} 
            onChange={(e) => setApiUrl(e.target.value)} 
            className={inputCls} 
            placeholder="http://localhost:8080" 
            aria-label="API Base URL"
          />
        </Field>
        <Field label="WebSocket URL" hint="The STOMP/SockJS endpoint for real-time execution updates." htmlFor="wsUrl">
          <input 
            id="wsUrl"
            value={wsUrl} 
            onChange={(e) => setWsUrl(e.target.value)} 
            className={inputCls} 
            placeholder="http://localhost:8080/ws" 
            aria-label="WebSocket URL"
          />
        </Field>
      </Section>

      {/* Polling */}
      <Section icon={Clock} title="Polling Interval">
        <Field label="Stats refresh interval" hint="How often the dashboard stats should auto-refresh.">
          <div className="flex gap-2 flex-wrap">
            {POLL_OPTIONS.map(({ label, value }) => (
              <button
                key={value}
                onClick={() => store.setPollingInterval(value)}
                aria-label={`Set polling interval to ${label}`}
                aria-pressed={store.pollingInterval === value}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all border ${
                  store.pollingInterval === value
                    ? 'bg-primary-600 text-white border-primary-600 shadow shadow-primary-500/20'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-primary-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </Field>
      </Section>

      {/* Appearance */}
      <Section icon={Palette} title="Appearance">
        <Field label="Theme">
          <div className="flex gap-3">
            <button
              onClick={() => store.isDark && store.toggleDark()}
              aria-label="Switch to light mode"
              aria-pressed={!store.isDark}
              className={`flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                !store.isDark ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/20 dark:text-primary-400' : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
              }`}
            >
              ☀️ Light
            </button>
            <button
              onClick={() => !store.isDark && store.toggleDark()}
              aria-label="Switch to dark mode"
              aria-pressed={store.isDark}
              className={`flex-1 py-3 rounded-xl border-2 text-sm font-semibold transition-all ${
                store.isDark ? 'border-primary-500 bg-primary-900/20 text-primary-400 border-primary-500' : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
              }`}
            >
              🌙 Dark
            </button>
          </div>
        </Field>
      </Section>

      {/* About */}
      <Section icon={Info} title="About">
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            ['Application', 'Distributed Task Orchestrator'],
            ['Frontend Version', 'v1.0.0'],
            ['Framework', 'React 18 + Vite 5'],
            ['State Management', 'Zustand + TanStack Query'],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-xs text-slate-400 mb-0.5">{k}</p>
              <p className="font-semibold text-slate-700 dark:text-slate-200">{v}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Save */}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" icon={RefreshCw} onClick={() => { setApiUrl(store.apiBaseUrl); setWsUrl(store.wsBaseUrl); }} aria-label="Reset settings to saved values">
          Reset
        </Button>
        <Button icon={Save} onClick={handleSave} aria-label={saved ? 'Settings saved' : 'Save Settings'}>
          {saved ? '✓ Saved!' : 'Save Changes'}
        </Button>
      </div>
    </div>
  );
};

export default SettingsPage;
