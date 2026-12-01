import React, { useState, useEffect } from 'react';
import { Loader2, Pencil, Check, X } from 'lucide-react';
import { loadSavedLabels, saveLabels, DEFAULT_LABELS } from '../lib/labels';
import { ConfirmResetButton } from './ConfirmResetButton';

interface SwitchPanelProps {
  switches: Record<number, boolean>;
  disabled?: boolean;
  labelVersion?: number;
  onToggleSwitch: (channel: number, newState: boolean) => Promise<void>;
  onBatchToggle: (newState: boolean) => Promise<void>;
}

export const SwitchPanel: React.FC<SwitchPanelProps> = ({
  switches,
  disabled = false,
  labelVersion = 0,
  onToggleSwitch,
  onBatchToggle,
}) => {
  const [labels, setLabels] = useState<Record<number, string>>(() => loadSavedLabels().switches);
  const [editingCh, setEditingCh] = useState<number | null>(null);
  const [tempLabel, setTempLabel] = useState<string>('');
  const [loadingChannels, setLoadingChannels] = useState<Record<number, boolean>>({});
  const [batchLoading, setBatchLoading] = useState<boolean>(false);

  useEffect(() => {
    setLabels(loadSavedLabels().switches);
  }, [labelVersion]);

  const startEdit = (ch: number, currentName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCh(ch);
    setTempLabel(currentName);
  };

  const saveEdit = (ch: number, e?: React.MouseEvent | React.FormEvent) => {
    if (e) e.stopPropagation();
    const newName = tempLabel.trim() || `Sakelar ${ch}`;
    const next = { ...labels, [ch]: newName };
    setLabels(next);
    const full = loadSavedLabels();
    full.switches = next;
    saveLabels(full);
    setEditingCh(null);
  };

  const handleResetNames = () => {
    setLabels(DEFAULT_LABELS.switches);
    const full = loadSavedLabels();
    full.switches = DEFAULT_LABELS.switches;
    saveLabels(full);
    setEditingCh(null);
  };

  const handleToggle = async (channel: number) => {
    if (disabled || editingCh === channel || loadingChannels[channel]) return;
    const currentState = !!switches[channel];
    setLoadingChannels((prev) => ({ ...prev, [channel]: true }));
    try {
      await onToggleSwitch(channel, !currentState);
    } finally {
      setLoadingChannels((prev) => ({ ...prev, [channel]: false }));
    }
  };

  const handleTileKeyDown = (channel: number, e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled || editingCh === channel) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleToggle(channel);
    }
  };

  const handleBatch = async (targetState: boolean) => {
    if (disabled) return;
    setBatchLoading(true);
    try {
      await onBatchToggle(targetState);
    } finally {
      setBatchLoading(false);
    }
  };

  const channelList = [1, 2, 3, 4, 5, 6, 7, 8];
  const activeCount = Object.values(switches).filter(Boolean).length;

  return (
    <section aria-labelledby="switch-panel-title" className="panel-surface p-4 sm:p-5 flex flex-col">
      {/* Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 id="switch-panel-title" className="text-base font-bold text-slate-900 tracking-tight">
              Sakelar & Relay
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold tabular-nums">
              <span className={`w-1.5 h-1.5 rounded-full ${activeCount > 0 ? 'bg-emerald-500' : 'bg-slate-400'}`} />
              <span>{activeCount}/8 Aktif</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Ketuk kartu untuk mengubah status ON/OFF perangkat.
          </p>
        </div>

        {/* Batch Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {disabled && (
            <span className="h-8 inline-flex items-center text-[11px] font-medium px-2.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
              Hubungkan Firebase untuk kontrol
            </span>
          )}
          <button
            type="button"
            onClick={() => handleBatch(true)}
            disabled={disabled || batchLoading || activeCount === 8}
            className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-xs transition-colors shadow-control cursor-pointer focus-ring"
          >
            Nyalakan Semua
          </button>
          <button
            type="button"
            onClick={() => handleBatch(false)}
            disabled={disabled || batchLoading || activeCount === 0}
            className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 font-semibold text-xs transition-colors cursor-pointer focus-ring"
          >
            Matikan Semua
          </button>
          <ConfirmResetButton onConfirm={handleResetNames} title="Reset nama sakelar bawaan" />
        </div>
      </div>

      {/* Grid of Actuator Switch Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
        {channelList.map((ch) => {
          const isActive = !!switches[ch];
          const isLoading = !!loadingChannels[ch];
          const isThisEditing = editingCh === ch;
          const currentName = labels[ch] || `Sakelar ${ch}`;

          return (
            <div
              key={ch}
              onClick={() => handleToggle(ch)}
              onKeyDown={(e) => handleTileKeyDown(ch, e)}
              role="button"
              tabIndex={disabled ? -1 : 0}
              aria-pressed={isActive}
              aria-disabled={disabled}
              aria-label={`${currentName} (${isActive ? 'ON' : 'OFF'})`}
              className={`text-left p-3.5 rounded-xl border transition-all duration-150 select-none flex flex-col justify-between min-h-[112px] focus-ring ${
                disabled
                  ? 'bg-slate-50 border-slate-200/80 opacity-70 cursor-not-allowed'
                  : isActive
                  ? 'bg-emerald-50/80 border-emerald-300 shadow-card ring-1 ring-emerald-500/20 cursor-pointer'
                  : 'bg-white hover:bg-slate-50 border-slate-200 shadow-card hover:border-slate-300 cursor-pointer'
              }`}
            >
              {/* Top Row: Channel Badge & Toggle Pill */}
              <div className="flex items-center justify-between w-full gap-2">
                <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                  CH-{String(ch).padStart(2, '0')}
                </span>

                <div
                  aria-hidden="true"
                  className={`w-10 h-5 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
                    isActive ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                >
                  {isLoading ? (
                    <div className="w-4 h-4 rounded-full bg-white flex items-center justify-center shadow-control">
                      <Loader2 className="w-2.5 h-2.5 animate-spin text-slate-600" />
                    </div>
                  ) : (
                    <div className="w-4 h-4 rounded-full bg-white shadow-control" />
                  )}
                </div>
              </div>

              {/* Middle: Editable Name */}
              <div className="my-2.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                {isThisEditing ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      autoFocus
                      aria-label={`Ubah nama sakelar ${ch}`}
                      value={tempLabel}
                      onChange={(e) => setTempLabel(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(ch);
                        if (e.key === 'Escape') setEditingCh(null);
                      }}
                      className="w-full min-w-0 text-xs font-semibold bg-white border border-blue-500 px-2 py-1 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                    />
                    <button
                      type="button"
                      onClick={(e) => saveEdit(ch, e)}
                      aria-label="Simpan nama"
                      className="p-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingCh(null);
                      }}
                      aria-label="Batal ubah nama"
                      className="p-1.5 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 shrink-0 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[13px] font-bold text-slate-900 truncate" title={currentName}>
                      {currentName}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => startEdit(ch, currentName, e)}
                      aria-label={`Ubah nama ${currentName}`}
                      title="Ubah nama"
                      className="p-1.5 -mr-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer focus-ring"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom: Node Path & State */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="font-mono text-slate-400">switch{ch}</span>
                <span className={`font-bold tracking-wide ${isActive ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {isActive ? 'ON' : 'OFF'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
