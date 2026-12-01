import React from 'react';
import { Code2, Download, Eye, ChevronDown, Tags } from 'lucide-react';
import {
  PRAKTIKUM_MODULES,
  PraktikumModule,
  prepareModuleCode,
  downloadModuleFile,
} from '../data/praktikumModules';
import { FirebaseConfig } from '../types';

interface ModuleDownloadBarProps {
  selectedModuleId: string;
  onSelectModuleId: (id: string) => void;
  onOpenModal: () => void;
  onApplyPreset: (mod: PraktikumModule) => void;
  currentConfig: FirebaseConfig;
}

export const ModuleDownloadBar: React.FC<ModuleDownloadBarProps> = ({
  selectedModuleId,
  onSelectModuleId,
  onOpenModal,
  onApplyPreset,
  currentConfig,
}) => {
  const selectedModule: PraktikumModule =
    PRAKTIKUM_MODULES.find((m) => m.id === selectedModuleId) || PRAKTIKUM_MODULES[0];

  const isConfigured = Boolean(
    currentConfig.databaseURL.trim() && currentConfig.apiKey.trim()
  );

  const handleQuickDownload = () => {
    const content = prepareModuleCode(selectedModule, currentConfig, isConfigured);
    downloadModuleFile(selectedModule.fileName, content);
  };

  return (
    <section
      aria-label="Pemilih Source Code Modul Praktikum"
      className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:px-5 shadow-panel flex flex-col lg:flex-row lg:items-center justify-between gap-3.5"
    >
      {/* Left: Active Module Summary */}
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center shrink-0">
          <Code2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">
              Source Code Praktikum (.ino)
            </h2>
            {isConfigured && selectedModule.usesFirebase && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                Auto-isi Firebase
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 line-clamp-2 sm:truncate mt-0.5">
            {selectedModule.description}
          </p>
        </div>
      </div>

      {/* Right Controls: Module Dropdown + Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
        <div className="relative sm:w-64 lg:w-72">
          <select
            aria-label="Pilih Modul Praktikum"
            value={selectedModuleId}
            onChange={(e) => onSelectModuleId(e.target.value)}
            className="w-full h-9 appearance-none bg-slate-50 hover:bg-white border border-slate-200 rounded-xl pl-3 pr-9 text-xs font-semibold text-slate-800 focus:bg-white focus-ring transition-colors cursor-pointer truncate"
          >
            {PRAKTIKUM_MODULES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.modul} — {m.title}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
          {selectedModule.labelPreset && (
            <button
              type="button"
              onClick={() => onApplyPreset(selectedModule)}
              title="Ubah label Sakelar/Indikator/Gauge/Level sesuai modul ini"
              className="col-span-2 sm:col-span-1 h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100/80 text-xs font-semibold text-blue-700 transition-colors cursor-pointer whitespace-nowrap focus-ring"
            >
              <Tags className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Sesuaikan Label</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenModal}
            className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap focus-ring"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Lihat Kode</span>
          </button>

          <button
            type="button"
            onClick={handleQuickDownload}
            className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-control transition-colors cursor-pointer whitespace-nowrap focus-ring"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>Unduh .ino</span>
          </button>
        </div>
      </div>
    </section>
  );
};
