import React from 'react';
import { LayoutGrid, ToggleLeft, Activity, Terminal, Settings } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'all' | 'switches' | 'sensors' | 'logs';
  setActiveTab: (tab: 'all' | 'switches' | 'sensors' | 'logs') => void;
  onOpenConfig: () => void;
  isConfigured: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenConfig,
  isConfigured,
}) => {
  const tabs = [
    { id: 'all' as const, label: 'Semua', icon: LayoutGrid },
    { id: 'switches' as const, label: 'Sakelar', icon: ToggleLeft },
    { id: 'sensors' as const, label: 'Sensor', icon: Activity },
    { id: 'logs' as const, label: 'Log', icon: Terminal },
  ];

  return (
    <nav
      aria-label="Navigasi mobile"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-nav px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-colors cursor-pointer focus-ring ${
                isActive
                  ? 'text-slate-900 font-bold'
                  : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              <div
                className={`w-10 h-7 rounded-lg flex items-center justify-center transition-colors ${
                  isActive ? 'bg-slate-900 text-white shadow-control' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[11px] leading-tight mt-0.5 tracking-tight">
                {tab.label}
              </span>
            </button>
          );
        })}

        {/* Configuration Button in Bottom Bar */}
        <button
          type="button"
          onClick={onOpenConfig}
          className="flex flex-col items-center justify-center py-1 px-1 rounded-xl text-slate-600 hover:text-slate-900 font-medium transition-colors cursor-pointer focus-ring"
          title="Buka Pengaturan Firebase"
        >
          <div className="w-10 h-7 rounded-lg flex items-center justify-center bg-slate-100 text-slate-700 relative">
            <Settings className="w-4 h-4" />
            {!isConfigured && (
              <span
                aria-label="Belum dikonfigurasi"
                className="absolute top-1 right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white"
              />
            )}
          </div>
          <span className="text-[11px] leading-tight mt-0.5 tracking-tight">
            Atur
          </span>
        </button>
      </div>
    </nav>
  );
};
