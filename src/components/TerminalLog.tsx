import React, { useState, useRef, useEffect } from 'react';
import { ActivityLog } from '../types';
import { Clock, Trash2, ChevronDown, ChevronUp, ArrowUpRight, ArrowDownLeft, Info } from 'lucide-react';

interface TerminalLogProps {
  logs: ActivityLog[];
  onClear: () => void;
}

export const TerminalLog: React.FC<TerminalLogProps> = ({ logs, onClear }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [filter, setFilter] = useState<'ALL' | 'TX' | 'RX'>('ALL');
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const filteredLogs = logs.filter((log) => {
    if (filter === 'ALL') return true;
    return log.direction === filter;
  });

  useEffect(() => {
    if (isExpanded && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
      if (isNearBottom) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [logs, isExpanded]);

  return (
    <section aria-labelledby="terminal-log-title" className="panel-surface overflow-hidden flex flex-col">
      {/* Header Bar */}
      <div className="px-4 sm:px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4 text-slate-600" />
          </div>
          <div className="min-w-0">
            <h2 id="terminal-log-title" className="text-sm font-bold text-slate-900 tracking-tight">
              Log Aktivitas
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Riwayat komunikasi data ke dan dari ESP
            </p>
          </div>
        </div>

        {/* Right Tools: Filter, Clear, Collapse */}
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Filter arah log"
            className="flex items-center p-0.5 bg-slate-200/80 rounded-lg text-xs font-semibold text-slate-600"
          >
            <button
              type="button"
              onClick={() => setFilter('ALL')}
              aria-pressed={filter === 'ALL'}
              className={`h-7 px-2.5 rounded-md transition-colors cursor-pointer focus-ring ${
                filter === 'ALL' ? 'bg-white text-slate-900 shadow-control font-bold' : 'hover:text-slate-900'
              }`}
            >
              Semua ({logs.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('TX')}
              aria-pressed={filter === 'TX'}
              className={`h-7 px-2.5 rounded-md transition-colors cursor-pointer focus-ring ${
                filter === 'TX' ? 'bg-white text-amber-800 shadow-control font-bold' : 'hover:text-slate-900'
              }`}
            >
              Kirim
            </button>
            <button
              type="button"
              onClick={() => setFilter('RX')}
              aria-pressed={filter === 'RX'}
              className={`h-7 px-2.5 rounded-md transition-colors cursor-pointer focus-ring ${
                filter === 'RX' ? 'bg-white text-emerald-800 shadow-control font-bold' : 'hover:text-slate-900'
              }`}
            >
              Terima
            </button>
          </div>

          <button
            type="button"
            onClick={onClear}
            disabled={logs.length === 0}
            aria-label="Bersihkan riwayat log"
            title="Bersihkan Riwayat"
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-600 hover:text-rose-600 transition-colors cursor-pointer focus-ring"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Ciutkan log aktivitas' : 'Bentangkan log aktivitas'}
            title={isExpanded ? 'Ciutkan log' : 'Bentangkan log'}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer focus-ring"
          >
            {isExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Activity Log Stream */}
      {isExpanded && (
        <div
          ref={scrollContainerRef}
          className="bg-white max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs"
        >
          {filteredLogs.length === 0 ? (
            <div className="py-8 px-4 text-center text-slate-500">
              <p className="text-xs font-semibold text-slate-600">Belum ada riwayat aktivitas data.</p>
              <p className="text-xs text-slate-400 mt-1">
                Tekan tombol sakelar atau kirim data dari ESP untuk melihat log di sini.
              </p>
            </div>
          ) : (
            filteredLogs.map((log) => {
              const isTX = log.direction === 'TX';
              const isRX = log.direction === 'RX';

              return (
                <div
                  key={log.id}
                  className="px-4 sm:px-5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold shrink-0 border ${
                        isTX
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : isRX
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {isTX && <ArrowUpRight className="w-3 h-3 text-amber-700" />}
                      {isRX && <ArrowDownLeft className="w-3 h-3 text-emerald-700" />}
                      {!isTX && !isRX && <Info className="w-3 h-3 text-slate-500" />}
                      <span>{isTX ? 'Kirim' : isRX ? 'Terima' : 'Sistem'}</span>
                    </span>

                    <span className="text-xs font-bold text-slate-800 font-mono shrink-0">
                      [{log.channel}]
                    </span>

                    <span className="text-xs text-slate-600 break-words sm:truncate">
                      {log.payload}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0 self-end sm:self-auto">
                    {log.timestamp}
                  </span>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};
