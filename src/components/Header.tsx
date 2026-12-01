import React from 'react';
import { ConnectionStatus, FirebaseConfig } from '../types';
import { Settings, RefreshCw, LayoutGrid, ToggleLeft, Activity, Terminal } from 'lucide-react';

interface HeaderProps {
  status: ConnectionStatus;
  config: FirebaseConfig;
  latencyMs: number | null;
  activeTab: 'all' | 'switches' | 'sensors' | 'logs';
  setActiveTab: (tab: 'all' | 'switches' | 'sensors' | 'logs') => void;
  onOpenConfig: () => void;
  onReconnect: () => void;
}

const NAV_TABS = [
  { id: 'all' as const, label: 'Semua', icon: LayoutGrid },
  { id: 'switches' as const, label: 'Sakelar', icon: ToggleLeft },
  { id: 'sensors' as const, label: 'Sensor & Gauge', icon: Activity },
  { id: 'logs' as const, label: 'Log', icon: Terminal },
];

export const Header: React.FC<HeaderProps> = ({
  status,
  config,
  latencyMs,
  activeTab,
  setActiveTab,
  onOpenConfig,
  onReconnect,
}) => {
  const getStatusBadge = (isCompact = false) => {
    switch (status) {
      case 'connected':
        return (
          <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Online</span>
            {latencyMs !== null && !isCompact && (
              <span className="text-[11px] font-mono tabular-nums text-emerald-700 pl-1.5 border-l border-emerald-200">
                {latencyMs}ms
              </span>
            )}
          </div>
        );
      case 'connecting':
        return (
          <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse shrink-0" aria-hidden="true" />
            <span>Menghubungkan</span>
          </div>
        );
      case 'error':
        return (
          <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-rose-500 shrink-0" aria-hidden="true" />
            <span>Terputus</span>
          </div>
        );
      default:
        return (
          <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
            <span className="h-2 w-2 rounded-full bg-slate-400 shrink-0" aria-hidden="true" />
            <span>Standby</span>
          </div>
        );
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Left: Brand & Active User Prefix */}
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <svg
            viewBox="0 0 40 40"
            className="w-9 h-9 shrink-0 shadow-control rounded-[9px]"
            aria-hidden="true"
          >
            <rect width="40" height="40" rx="10" fill="#0f172a" />
            <rect x="7" y="10" width="26" height="15" rx="7.5" fill="none" stroke="#ffffff" strokeWidth="2.6" />
            <circle cx="25.5" cy="17.5" r="4.2" fill="#f97316" />
            <rect x="15" y="29" width="10" height="2.2" rx="1.1" fill="#64748b" />
          </svg>
          <div className="min-w-0 leading-tight">
            <div className="flex items-baseline gap-1.5 whitespace-nowrap">
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900">
                IoT-KIT
              </h1>
              <span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-500">
                PRAKTIKUM
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenConfig}
              className="text-[11px] text-slate-500 hover:text-slate-900 transition-colors flex items-center gap-1 cursor-pointer truncate max-w-[160px] sm:max-w-[220px] rounded focus-ring"
              title="Ubah konfigurasi Firebase & User ID"
            >
              <span>User:</span>
              <span className="font-mono font-semibold text-slate-700 underline decoration-slate-300 underline-offset-2 truncate">
                /{config.devicePrefix || 'root'}
              </span>
            </button>
          </div>
        </div>

        {/* Center: Desktop Segmented View Tabs */}
        <nav
          aria-label="Navigasi tampilan dashboard"
          className="hidden lg:flex items-center p-1 bg-slate-100 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-600 shrink-0"
        >
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-pressed={isActive}
                className={`h-8 flex items-center gap-1.5 px-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap focus-ring ${
                  isActive
                    ? 'bg-white text-slate-900 shadow-control font-bold'
                    : 'hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Connection Status, Refresh & Config */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
          <div className="sm:hidden">{getStatusBadge(true)}</div>
          <div className="hidden sm:block">{getStatusBadge(false)}</div>

          <button
            type="button"
            onClick={onReconnect}
            title="Muat Ulang Koneksi"
            aria-label="Muat ulang koneksi Firebase"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-transparent hover:border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer focus-ring"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenConfig}
            aria-label="Buka pengaturan akun Firebase"
            className="h-8 flex items-center gap-1.5 px-2.5 sm:px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white shadow-control transition-colors cursor-pointer focus-ring"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Konfigurasi</span>
          </button>
        </div>
      </div>
    </header>
  );
};
