import React, { useState, useEffect } from 'react';
import { Pencil, Check, X } from 'lucide-react';
import { loadSavedLabels, saveLabels, DEFAULT_LABELS } from '../lib/labels';
import { IndicatorValue } from '../types';
import { ConfirmResetButton } from './ConfirmResetButton';

interface IndicatorPanelProps {
  indicators: Record<number, IndicatorValue>;
  labelVersion?: number;
}

export const IndicatorPanel: React.FC<IndicatorPanelProps> = ({ indicators, labelVersion = 0 }) => {
  const [labels, setLabels] = useState<Record<number, string>>(() => loadSavedLabels().indicators);
  const [editingCh, setEditingCh] = useState<number | null>(null);
  const [tempLabel, setTempLabel] = useState<string>('');

  useEffect(() => {
    setLabels(loadSavedLabels().indicators);
  }, [labelVersion]);

  const startEdit = (ch: number, currentName: string) => {
    setEditingCh(ch);
    setTempLabel(currentName);
  };

  const saveEdit = (ch: number) => {
    const newName = tempLabel.trim() || `Indikator ${ch}`;
    const next = { ...labels, [ch]: newName };
    setLabels(next);
    const full = loadSavedLabels();
    full.indicators = next;
    saveLabels(full);
    setEditingCh(null);
  };

  const handleResetNames = () => {
    setLabels(DEFAULT_LABELS.indicators);
    const full = loadSavedLabels();
    full.indicators = DEFAULT_LABELS.indicators;
    saveLabels(full);
    setEditingCh(null);
  };

  const channelList = [1, 2, 3, 4, 5, 6, 7, 8];
  const activeCount = Object.values(indicators).filter((v) => v?.active).length;

  return (
    <section aria-labelledby="indicator-panel-title" className="panel-surface p-4 sm:p-5 flex flex-col">
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 id="indicator-panel-title" className="text-base font-bold text-slate-900 tracking-tight">
              Indikator Sensor
            </h2>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold tabular-nums">
              <span className={`w-1.5 h-1.5 rounded-full ${activeCount > 0 ? 'bg-blue-600' : 'bg-slate-400'}`} />
              <span>{activeCount}/8 Aktif</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Pembacaan input digital realtime dari ESP32 / ESP8266.
          </p>
        </div>

        <ConfirmResetButton onConfirm={handleResetNames} title="Reset nama indikator bawaan" />
      </div>

      {/* Grid of 8 Read-Only Indicator Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
        {channelList.map((ch) => {
          const indState = indicators[ch] || { active: false, text: null };
          const isHigh = indState.active;
          const statusText = indState.text;
          const isThisEditing = editingCh === ch;
          const currentName = labels[ch] || `Indikator ${ch}`;

          return (
            <div
              key={ch}
              className={`p-3.5 rounded-xl border transition-colors flex flex-col justify-between min-h-[112px] ${
                isHigh
                  ? 'bg-blue-50/75 border-blue-300 shadow-card ring-1 ring-blue-500/15'
                  : 'bg-slate-50/60 border-slate-200/90'
              }`}
            >
              {/* Top Row: Channel Badge & Live Status */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold text-slate-600 bg-white border border-slate-200/80 px-2 py-0.5 rounded-md">
                  IN-{String(ch).padStart(2, '0')}
                </span>

                <div className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full transition-colors ${
                      isHigh ? 'bg-blue-600 ring-2 ring-blue-200' : 'bg-slate-300'
                    }`}
                  />
                  <span
                    className={`text-[11px] font-bold font-mono ${
                      isHigh ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    {isHigh ? 'HIGH' : 'LOW'}
                  </span>
                </div>
              </div>

              {/* Middle: Editable Name */}
              <div className="my-2.5">
                {isThisEditing ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      autoFocus
                      aria-label={`Ubah nama indikator ${ch}`}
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
                      onClick={() => saveEdit(ch)}
                      aria-label="Simpan nama"
                      className="p-1.5 rounded-md bg-blue-600 text-white hover:bg-blue-700 shrink-0 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCh(null)}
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
                      onClick={() => startEdit(ch, currentName)}
                      aria-label={`Ubah nama ${currentName}`}
                      title="Ubah nama"
                      className="p-1.5 -mr-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-white transition-colors shrink-0 cursor-pointer focus-ring"
                    >
                      <Pencil className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Optional String Status from ESP (e.g. PIR / RFID) */}
              {statusText && (
                <div
                  className={`mb-2 px-2 py-1 rounded-md text-[11px] font-mono font-semibold truncate border ${
                    isHigh
                      ? 'bg-blue-100/80 text-blue-900 border-blue-200'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                  title={statusText}
                >
                  {statusText}
                </div>
              )}

              {/* Bottom: Node Tag & Logic 1/0 */}
              <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                <span className="font-mono text-slate-400">indicator{ch}</span>
                <span className={`font-mono font-semibold ${isHigh ? 'text-blue-700' : 'text-slate-500'}`}>
                  {isHigh ? 'Logika 1' : 'Logika 0'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
