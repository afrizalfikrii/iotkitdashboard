import React, { useState, useEffect } from 'react';
import { Pencil, Check, X, Settings2 } from 'lucide-react';
import { loadSavedLabels, saveLabels, DEFAULT_LABELS } from '../lib/labels';
import { ConfirmResetButton } from './ConfirmResetButton';

interface HLevelPanelProps {
  hlevel1: number;
  hlevel2: number;
  labelVersion?: number;
}

export const HLevelPanel: React.FC<HLevelPanelProps> = ({ hlevel1, hlevel2, labelVersion = 0 }) => {
  const [labels, setLabels] = useState<Record<number, string>>(() => loadSavedLabels().hlevels);
  const [meta, setMeta] = useState<Record<number, { unit: string; max: number }>>(
    () => loadSavedLabels().hlevelMeta
  );
  const [editingCh, setEditingCh] = useState<number | null>(null);
  const [tempLabel, setTempLabel] = useState<string>('');
  const [isEditingMeta, setIsEditingMeta] = useState<boolean>(false);

  useEffect(() => {
    const saved = loadSavedLabels();
    setLabels(saved.hlevels);
    setMeta(saved.hlevelMeta);
  }, [labelVersion]);

  const startEdit = (ch: number, currentName: string) => {
    setEditingCh(ch);
    setTempLabel(currentName);
  };

  const saveEdit = (ch: number) => {
    const newName = tempLabel.trim() || `Level Bar ${ch}`;
    const next = { ...labels, [ch]: newName };
    setLabels(next);
    const full = loadSavedLabels();
    full.hlevels = next;
    saveLabels(full);
    setEditingCh(null);
  };

  const handleMetaUpdate = (ch: number, field: 'unit' | 'max', value: string | number) => {
    const current = meta[ch] || DEFAULT_LABELS.hlevelMeta[ch];
    const next = {
      ...meta,
      [ch]: {
        ...current,
        [field]: value,
      },
    };
    setMeta(next);
    const full = loadSavedLabels();
    full.hlevelMeta = next;
    saveLabels(full);
  };

  const handleResetNames = () => {
    setLabels(DEFAULT_LABELS.hlevels);
    setMeta(DEFAULT_LABELS.hlevelMeta);
    const full = loadSavedLabels();
    full.hlevels = DEFAULT_LABELS.hlevels;
    full.hlevelMeta = DEFAULT_LABELS.hlevelMeta;
    saveLabels(full);
    setEditingCh(null);
    setIsEditingMeta(false);
  };

  const formatTick = (num: number): string => {
    return Number.isInteger(num) ? String(num) : num.toFixed(0);
  };

  const renderBar = (ch: number, val: number, nodeName: string, barColor: string) => {
    const cfgMeta = meta[ch] || DEFAULT_LABELS.hlevelMeta[ch];
    const maxVal = cfgMeta.max > 0 ? cfgMeta.max : 100;
    const unit = cfgMeta.unit || '%';
    const clamped = Math.max(0, Math.min(maxVal, val));
    const percent = Math.round((clamped / maxVal) * 100);
    const isThisEditing = editingCh === ch;
    const currentName = labels[ch] || `Level Bar ${ch}`;

    return (
      <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/90">
        {/* Top Header with Editable Name & Live Readout */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-mono font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
              HL-0{ch}
            </span>

            {isThisEditing ? (
              <div className="flex items-center gap-1 min-w-0">
                <input
                  type="text"
                  autoFocus
                  aria-label={`Ubah nama level bar ${ch}`}
                  value={tempLabel}
                  onChange={(e) => setTempLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') saveEdit(ch);
                    if (e.key === 'Escape') setEditingCh(null);
                  }}
                  className="w-full min-w-0 max-w-[160px] text-xs font-semibold bg-white border border-blue-500 px-2 py-1 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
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
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-xs font-bold text-slate-900 truncate" title={currentName}>
                  {currentName}
                </span>
                <button
                  type="button"
                  onClick={() => startEdit(ch, currentName)}
                  aria-label={`Ubah nama ${currentName}`}
                  title="Ubah nama"
                  className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-white transition-colors shrink-0 cursor-pointer focus-ring"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <span className="text-[11px] font-mono text-slate-400 hidden sm:inline shrink-0">
                  · {nodeName}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-sm font-extrabold text-slate-900 font-mono tabular-nums">
              {typeof val === 'number' ? val.toFixed(1) : '0.0'}
            </span>
            {unit !== '%' && (
              <span className="text-xs font-semibold text-slate-500">{unit}</span>
            )}
            <span className="px-2 py-0.5 rounded-md text-xs font-bold font-mono tabular-nums bg-white text-slate-700 border border-slate-200">
              {percent}%
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-label={currentName}
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={maxVal}
          className="w-full h-3 bg-slate-200/90 rounded-full overflow-hidden p-0.5 border border-slate-200/80"
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Dynamic Scale Ticks */}
        <div className="flex justify-between text-[10px] font-mono tabular-nums text-slate-500 mt-1.5 px-0.5">
          <span>0{unit === '%' ? '%' : ''}</span>
          <span>{formatTick(maxVal * 0.25)}{unit === '%' ? '%' : ''}</span>
          <span>{formatTick(maxVal * 0.5)}{unit === '%' ? '%' : ''}</span>
          <span>{formatTick(maxVal * 0.75)}{unit === '%' ? '%' : ''}</span>
          <span>{formatTick(maxVal)} {unit}</span>
        </div>
      </div>
    );
  };

  return (
    <section aria-labelledby="hlevel-panel-title" className="panel-surface p-4 sm:p-5 flex flex-col">
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div>
          <h2 id="hlevel-panel-title" className="text-base font-bold text-slate-900 tracking-tight">
            Level Bar (1 & 2)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Indikator kapasitas atau jarak dengan skala yang dapat disesuaikan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditingMeta(!isEditingMeta)}
            aria-expanded={isEditingMeta}
            className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-ring ${
              isEditingMeta
                ? 'bg-slate-900 text-white shadow-control'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{isEditingMeta ? 'Tutup' : 'Atur Skala'}</span>
          </button>

          <ConfirmResetButton onConfirm={handleResetNames} title="Reset nama dan skala bawaan" />
        </div>
      </div>

      {/* Inline Scale & Unit Editor */}
      {isEditingMeta && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs ui-fade-in">
          {[1, 2].map((ch) => {
            const cfgMeta = meta[ch] || DEFAULT_LABELS.hlevelMeta[ch];
            const unitId = `hlevel-unit-${ch}`;
            const maxId = `hlevel-max-${ch}`;
            return (
              <div key={ch} className="p-3 bg-white rounded-lg border border-slate-200 shadow-card space-y-2.5">
                <span className="font-bold text-slate-900 block">Skala Level Bar {ch}</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={unitId} className="text-[11px] font-medium text-slate-600 block mb-1">
                      Satuan
                    </label>
                    <input
                      id={unitId}
                      type="text"
                      value={cfgMeta.unit}
                      onChange={(e) => handleMetaUpdate(ch, 'unit', e.target.value)}
                      placeholder="% / cm / m"
                      className="w-full h-8 bg-slate-50 border border-slate-200 px-2.5 rounded-lg text-slate-900 text-xs focus:bg-white focus-ring"
                    />
                  </div>
                  <div>
                    <label htmlFor={maxId} className="text-[11px] font-medium text-slate-600 block mb-1">
                      Maksimal
                    </label>
                    <input
                      id={maxId}
                      type="number"
                      min={1}
                      value={cfgMeta.max}
                      onChange={(e) => handleMetaUpdate(ch, 'max', Math.max(1, Number(e.target.value) || 100))}
                      placeholder="100"
                      className="w-full h-8 bg-slate-50 border border-slate-200 px-2.5 rounded-lg text-slate-900 text-xs focus:bg-white focus-ring"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Level Bars Container */}
      <div className="space-y-3.5 flex-1 justify-center flex flex-col">
        {renderBar(1, hlevel1, 'hlevel1', 'bg-blue-600')}
        {renderBar(2, hlevel2, 'hlevel2', 'bg-emerald-600')}
      </div>
    </section>
  );
};
