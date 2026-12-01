import React, { useState, useEffect } from 'react';
import { Settings2 } from 'lucide-react';
import { loadSavedLabels, saveLabels, DEFAULT_LABELS } from '../lib/labels';
import { ConfirmResetButton } from './ConfirmResetButton';

interface GaugePanelProps {
  gauge1: number;
  gauge2: number;
  labelVersion?: number;
}

export const GaugePanel: React.FC<GaugePanelProps> = ({ gauge1, gauge2, labelVersion = 0 }) => {
  const [gaugesConfig, setGaugesConfig] = useState(() => loadSavedLabels().gauges);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  useEffect(() => {
    setGaugesConfig(loadSavedLabels().gauges);
  }, [labelVersion]);

  const handleUpdate = (ch: number, field: 'label' | 'unit' | 'max', value: string | number) => {
    const next = {
      ...gaugesConfig,
      [ch]: {
        ...gaugesConfig[ch],
        [field]: value,
      },
    };
    setGaugesConfig(next);
    const full = loadSavedLabels();
    full.gauges = next;
    saveLabels(full);
  };

  const handleReset = () => {
    setGaugesConfig(DEFAULT_LABELS.gauges);
    const full = loadSavedLabels();
    full.gauges = DEFAULT_LABELS.gauges;
    saveLabels(full);
    setIsEditing(false);
  };

  const renderGaugeSVG = (ch: number, value: number, gradientId: string, stop1: string, stop2: string) => {
    const cfg = gaugesConfig[ch] || DEFAULT_LABELS.gauges[ch];
    const span = cfg.max > 0 ? cfg.max : 1;
    const clampedVal = Math.max(0, Math.min(span, value));
    const ratio = Math.max(0, Math.min(1, clampedVal / span));

    const formattedVal = typeof value === 'number' ? value.toFixed(1) : '0.0';
    const valFontSize =
      formattedVal.length >= 6 ? 18 : formattedVal.length === 5 ? 22 : 26;

    const r = 78;
    const cx = 100;
    const cy = 92;
    const circumference = Math.PI * r;
    const strokeDashoffset = circumference * (1 - ratio);

    return (
      <div className="flex flex-col justify-between p-4 bg-slate-50/80 rounded-xl border border-slate-200/90 w-full">
        {/* Top Channel tag & name */}
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-mono font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200 shrink-0">
              G-0{ch}
            </span>
            <span className="text-xs font-bold text-slate-900 truncate" title={cfg.label}>
              {cfg.label}
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-500 shrink-0">
            Max {cfg.max}
          </span>
        </div>

        {/* Semi-circular Dial SVG */}
        <div className="my-2 w-full flex justify-center">
          <svg
            viewBox="0 0 200 112"
            role="img"
            aria-label={`${cfg.label}: ${formattedVal} ${cfg.unit}`}
            className="w-full max-w-[220px] overflow-visible select-none"
          >
            <defs>
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={stop1} />
                <stop offset="100%" stopColor={stop2} />
              </linearGradient>
            </defs>

            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="11"
              strokeLinecap="round"
            />

            <path
              d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
              fill="none"
              stroke={`url(#${gradientId})`}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300 ease-out"
            />

            <text
              x={cx}
              y={cy - 12}
              textAnchor="middle"
              className="fill-slate-900 font-mono font-extrabold"
              style={{ fontSize: `${valFontSize}px` }}
            >
              {formattedVal}
            </text>

            <text
              x={cx}
              y={cy + 7}
              textAnchor="middle"
              className="fill-slate-500 font-sans font-semibold"
              style={{ fontSize: '11px' }}
            >
              {cfg.unit}
            </text>
          </svg>
        </div>

        {/* Bottom Metadata Row */}
        <div className="flex items-center justify-between w-full text-[11px] text-slate-500 font-mono pt-2.5 border-t border-slate-200/70">
          <span>gauge{ch}</span>
          <span className="text-slate-700 font-bold tabular-nums bg-white px-2 py-0.5 rounded-md border border-slate-200">
            {Math.round(ratio * 100)}%
          </span>
        </div>
      </div>
    );
  };

  return (
    <section aria-labelledby="gauge-panel-title" className="panel-surface p-4 sm:p-5 flex flex-col">
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
        <div>
          <h2 id="gauge-panel-title" className="text-base font-bold text-slate-900 tracking-tight">
            Pengukuran Analog
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pembacaan sensor analog realtime dalam dial gauge.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            aria-expanded={isEditing}
            className={`h-8 inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer focus-ring ${
              isEditing
                ? 'bg-slate-900 text-white shadow-control'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'Tutup' : 'Atur Nama & Satuan'}</span>
          </button>
          <ConfirmResetButton onConfirm={handleReset} title="Reset gauge ke bawaan" />
        </div>
      </div>

      {/* Inline Settings Editor */}
      {isEditing && (
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs ui-fade-in">
          {[1, 2].map((ch) => {
            const cfg = gaugesConfig[ch] || DEFAULT_LABELS.gauges[ch];
            const labelId = `gauge-label-${ch}`;
            const unitId = `gauge-unit-${ch}`;
            const maxId = `gauge-max-${ch}`;

            return (
              <div key={ch} className="p-3 bg-white rounded-lg border border-slate-200 shadow-card space-y-2.5">
                <span className="font-bold text-slate-900 block">Konfigurasi Gauge {ch}</span>
                <div>
                  <label htmlFor={labelId} className="text-[11px] font-medium text-slate-600 block mb-1">
                    Nama Sensor
                  </label>
                  <input
                    id={labelId}
                    type="text"
                    value={cfg.label}
                    onChange={(e) => handleUpdate(ch, 'label', e.target.value)}
                    placeholder="Nama sensor"
                    className="w-full h-8 bg-slate-50 border border-slate-200 px-2.5 rounded-lg text-slate-900 text-xs focus:bg-white focus-ring"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor={unitId} className="text-[11px] font-medium text-slate-600 block mb-1">
                      Satuan
                    </label>
                    <input
                      id={unitId}
                      type="text"
                      value={cfg.unit}
                      onChange={(e) => handleUpdate(ch, 'unit', e.target.value)}
                      placeholder="°C / RPM / %"
                      className="w-full h-8 bg-slate-50 border border-slate-200 px-2.5 rounded-lg text-slate-900 text-xs focus:bg-white focus-ring"
                    />
                  </div>
                  <div>
                    <label htmlFor={maxId} className="text-[11px] font-medium text-slate-600 block mb-1">
                      Nilai Maksimal
                    </label>
                    <input
                      id={maxId}
                      type="number"
                      min={1}
                      value={cfg.max}
                      onChange={(e) => handleUpdate(ch, 'max', Math.max(1, Number(e.target.value) || 100))}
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

      {/* Gauges Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
        {renderGaugeSVG(1, gauge1, 'gaugeGrad1', '#2563eb', '#4f46e5')}
        {renderGaugeSVG(2, gauge2, 'gaugeGrad2', '#059669', '#0d9488')}
      </div>
    </section>
  );
};
