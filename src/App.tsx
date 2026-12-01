import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ConnectionStatus, FirebaseConfig, ActivityLog, IndicatorValue } from './types';
import { firebaseService, loadSavedConfig, saveConfig, clearSavedConfig } from './lib/firebase';
import { Header } from './components/Header';
import { ConfigModal } from './components/ConfigModal';
import { SourceCodeModal } from './components/SourceCodeModal';
import { ModuleDownloadBar } from './components/ModuleDownloadBar';
import { PRAKTIKUM_MODULES, PraktikumModule, applyModuleLabelPreset } from './data/praktikumModules';
import { SwitchPanel } from './components/SwitchPanel';
import { IndicatorPanel } from './components/IndicatorPanel';
import { GaugePanel } from './components/GaugePanel';
import { HLevelPanel } from './components/HLevelPanel';
import { TerminalLog } from './components/TerminalLog';
import { BottomNav } from './components/BottomNav';
import { AlertCircle, RefreshCw, Globe, Settings, CheckCircle2, X } from 'lucide-react';

const parseIndicatorValue = (raw: unknown): IndicatorValue => {
  if (typeof raw === 'boolean') {
    return { active: raw, text: null };
  }
  if (typeof raw === 'number') {
    return { active: raw > 0, text: null };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const lower = trimmed.toLowerCase();
    // Empty, boolean-false, or mobile-app default placeholders ("--", "-", "N/A", etc.)
    if (
      !trimmed ||
      /^[-_.\s]+$/.test(trimmed) ||
      ['0', 'false', 'low', 'off', 'null', 'none', 'na', 'n/a', 'nan', 'undefined', 'kosong', 'empty'].includes(lower)
    ) {
      return { active: false, text: null };
    }
    if (lower === '1' || lower === 'true' || lower === 'high' || lower === 'on') {
      return { active: true, text: null };
    }
    // Descriptive negative/idle phrases from IoT modules (e.g. "Tidak Terdeteksi" in Modul 10A PIR)
    if (/^(tidak|no\b|non-?aktif|mati\b|idle\b|standby\b|normal\b|aman\b)/i.test(lower)) {
      return { active: false, text: trimmed };
    }
    return { active: true, text: trimmed };
  }
  if (raw && typeof raw === 'object' && 'value' in (raw as Record<string, unknown>)) {
    return parseIndicatorValue((raw as Record<string, unknown>).value);
  }
  return { active: false, text: null };
};

const DEFAULT_SWITCHES: Record<number, boolean> = {
  1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false, 8: false,
};

const DEFAULT_INDICATORS: Record<number, IndicatorValue> = {
  1: { active: false, text: null },
  2: { active: false, text: null },
  3: { active: false, text: null },
  4: { active: false, text: null },
  5: { active: false, text: null },
  6: { active: false, text: null },
  7: { active: false, text: null },
  8: { active: false, text: null },
};

export const App: React.FC = () => {
  const [config, setConfig] = useState<FirebaseConfig>(loadSavedConfig());
  const [isConfigOpen, setIsConfigOpen] = useState<boolean>(false);
  const [isSourceCodeOpen, setIsSourceCodeOpen] = useState<boolean>(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string>(PRAKTIKUM_MODULES[0]?.id || 'modul-02');
  const [labelVersion, setLabelVersion] = useState<number>(0);
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'switches' | 'sensors' | 'logs'>('all');

  // Hardware telemetry states
  const [switches, setSwitches] = useState<Record<number, boolean>>(DEFAULT_SWITCHES);
  const [indicators, setIndicators] = useState<Record<number, IndicatorValue>>(DEFAULT_INDICATORS);
  const [gauges, setGauges] = useState<{ gauge1: number; gauge2: number }>({
    gauge1: 0,
    gauge2: 0
  });
  const [hlevels, setHlevels] = useState<{ hlevel1: number; hlevel2: number }>({
    hlevel1: 0,
    hlevel2: 0
  });

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'ok' | 'err' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lastTelemetrySummaryRef = useRef<string>('');
  const isInitialMount = useRef(true);

  const resetTelemetryState = useCallback(() => {
    setSwitches(DEFAULT_SWITCHES);
    setIndicators(DEFAULT_INDICATORS);
    setGauges({ gauge1: 0, gauge2: 0 });
    setHlevels({ hlevel1: 0, hlevel2: 0 });
    lastTelemetrySummaryRef.current = '';
  }, []);

  const showToast = useCallback((message: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ message, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const handleApplyPreset = useCallback((mod: PraktikumModule) => {
    applyModuleLabelPreset(mod);
    setLabelVersion((v) => v + 1);
    showToast(`Label dashboard disesuaikan untuk ${mod.modul} (${mod.title}).`, 'ok');
  }, [showToast]);

  // Helper to add activity log entry
  const addLog = useCallback((
    channel: string,
    direction: 'TX' | 'RX' | 'SYS',
    payload: string,
    statusType: 'ok' | 'warn' | 'err' = 'ok'
  ) => {
    const now = new Date();
    const timestamp = now.toTimeString().split(' ')[0] + '.' + String(now.getMilliseconds()).padStart(3, '0');
    const newEntry: ActivityLog = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp,
      channel,
      direction,
      payload,
      status: statusType
    };
    setLogs(prev => [...prev.slice(-99), newEntry]);
  }, []);

  // Connect / Reconnect to Firebase RTDB
  const connectToFirebase = useCallback(async (cfg: FirebaseConfig) => {
    resetTelemetryState();

    if (!cfg.databaseURL.trim() || !cfg.apiKey.trim()) {
      clearSavedConfig();
      firebaseService.cleanup();
      setStatus('disconnected');
      setErrorMessage(null);
      setLatencyMs(null);
      addLog('SISTEM', 'SYS', 'Firebase belum dikonfigurasi. Silakan isi URL dan Database Secret.');
      return;
    }

    setStatus('connecting');
    setErrorMessage(null);
    setLatencyMs(null);
    addLog('SISTEM', 'SYS', `Menghubungkan ke Firebase: ${cfg.databaseURL}...`);

    try {
      await firebaseService.init(cfg);

      // Otomatis buat node default di Firebase Console jika belum ada
      let hasTriedAutoInit = false;
      try {
        const initRes = await firebaseService.initializeSchema(false);
        hasTriedAutoInit = true;
        if (initRes.createdCount > 0) {
          addLog('DATABASE', 'TX', `Inisialisasi ${initRes.createdCount} node Firebase otomatis berhasil (switch 1-8, indicator 1-8, gauge 1-2, hlevel 1-2).`);
        }
      } catch (initErr) {
        console.warn('Auto initialize schema warning:', initErr);
      }

      const t0 = performance.now();
      let initialSyncMeasured = false;
      firebaseService.subscribeToRoot((data) => {
        if (!initialSyncMeasured) {
          initialSyncMeasured = true;
          const roundtrip = Math.round(performance.now() - t0);
          setLatencyMs(roundtrip > 0 ? roundtrip : 15);
        }
        setStatus('connected');
        setErrorMessage(null);

        if (!data || typeof data !== 'object') {
          if (!hasTriedAutoInit) {
            hasTriedAutoInit = true;
            addLog('DATABASE', 'RX', 'Berhasil terhubung. Menyiapkan node awal...', 'warn');
            firebaseService.initializeSchema(false).catch(console.error);
          }
          return;
        }

        const root = data as Record<string, unknown>;

        // Parse Switches (1..8)
        setSwitches(prev => {
          const nextSw = { ...prev };
          let changed = false;
          for (let i = 1; i <= 8; i++) {
            const raw = root[`switch${i}`];
            let val = false;
            if (typeof raw === 'boolean') val = raw;
            else if (typeof raw === 'number') val = raw === 1;
            else if (typeof raw === 'string') val = raw.toLowerCase() === 'true' || raw === '1' || raw.toLowerCase() === 'on';
            else if (raw && typeof raw === 'object' && 'value' in (raw as Record<string, unknown>)) {
              val = Boolean((raw as Record<string, unknown>).value);
            }

            if (nextSw[i] !== val) {
              nextSw[i] = val;
              changed = true;
            }
          }
          return changed ? nextSw : prev;
        });

        // Parse Indicators (1..8) - supports boolean, numeric (0/1), and string status (e.g. PIR / RFID)
        const parsedInds: Record<number, IndicatorValue> = {};
        for (let i = 1; i <= 8; i++) {
          parsedInds[i] = parseIndicatorValue(root[`indicator${i}`]);
        }

        setIndicators(prev => {
          const nextInd = { ...prev };
          let changed = false;
          for (let i = 1; i <= 8; i++) {
            const val = parsedInds[i];
            if (nextInd[i]?.active !== val.active || nextInd[i]?.text !== val.text) {
              nextInd[i] = val;
              changed = true;
            }
          }
          return changed ? nextInd : prev;
        });

        // Parse Gauges
        const parseNum = (val: unknown, fallback: number = 0): number => {
          if (typeof val === 'number') return val;
          if (typeof val === 'string') {
            const parsed = parseFloat(val);
            return isNaN(parsed) ? fallback : parsed;
          }
          if (val && typeof val === 'object' && 'value' in (val as Record<string, unknown>)) {
            return parseNum((val as Record<string, unknown>).value, fallback);
          }
          return fallback;
        };

        const g1 = parseNum(root['gauge1'], 0);
        const g2 = parseNum(root['gauge2'], 0);
        setGauges({ gauge1: g1, gauge2: g2 });

        // Parse HLevels
        const h1 = parseNum(root['hlevel1'], 0);
        const h2 = parseNum(root['hlevel2'], 0);
        setHlevels({ hlevel1: h1, hlevel2: h2 });

        const indSummary = [1, 2, 3, 4, 5, 6, 7, 8]
          .map(i => {
            const ind = parsedInds[i];
            if (ind.text) return `IN${i}="${ind.text}"`;
            if (ind.active) return `IN${i}=1`;
            return '';
          })
          .filter(Boolean)
          .join(', ');
        const telemetrySummary = `G1=${g1}, G2=${g2}, H1=${h1}, H2=${h2}${indSummary ? `, ${indSummary}` : ''}`;
        if (telemetrySummary !== lastTelemetrySummaryRef.current) {
          lastTelemetrySummaryRef.current = telemetrySummary;
          addLog('TELEMETRI', 'RX', `Data sinkron: ${telemetrySummary}`);
        }
      }, (error) => {
        setStatus('error');
        setErrorMessage(error.message || 'Gagal membaca Realtime Database');
        addLog('DATABASE', 'SYS', `Gagal sync: ${error.message}`, 'err');
      });

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatus('error');
      setErrorMessage(msg);
      addLog('DATABASE', 'SYS', `Gagal inisialisasi: ${msg}`, 'err');
    }
  }, [addLog, resetTelemetryState]);

  // Initial connect on mount
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      if (!config.databaseURL || !config.apiKey) {
        setIsConfigOpen(true);
      } else {
        connectToFirebase(config);
      }
    }
  }, [config, connectToFirebase]);

  // Handle Switch Toggle
  const handleToggleSwitch = async (channel: number, newState: boolean) => {
    if (!isConfigured || status !== 'connected') {
      showToast('Hubungkan Firebase terlebih dahulu sebelum mengontrol sakelar.', 'err');
      return;
    }

    const tStart = performance.now();
    setSwitches(prev => ({ ...prev, [channel]: newState }));

    try {
      await firebaseService.setNodeValue(`switch${channel}`, newState);
      const elapsed = Math.round(performance.now() - tStart);
      setLatencyMs(elapsed > 0 ? elapsed : 1);
      addLog(`Sakelar ${channel}`, 'TX', `switch${channel} := ${newState ? 'TRUE (ON)' : 'FALSE (OFF)'} [${elapsed}ms]`);
    } catch (err: unknown) {
      setSwitches(prev => ({ ...prev, [channel]: !newState }));
      const msg = err instanceof Error ? err.message : String(err);
      addLog(`Sakelar ${channel}`, 'TX', `Gagal mengubah switch${channel}: ${msg}`, 'err');
      showToast(`Gagal mengubah switch${channel}: ${msg}`, 'err');
    }
  };

  // Handle Batch All ON / OFF
  const handleBatchToggle = async (newState: boolean) => {
    if (!isConfigured || status !== 'connected') {
      showToast('Hubungkan Firebase terlebih dahulu sebelum mengontrol sakelar.', 'err');
      return;
    }

    const promises = [1, 2, 3, 4, 5, 6, 7, 8].map(ch =>
      firebaseService.setNodeValue(`switch${ch}`, newState)
    );
    try {
      await Promise.all(promises);
      setSwitches({
        1: newState, 2: newState, 3: newState, 4: newState,
        5: newState, 6: newState, 7: newState, 8: newState
      });
      addLog('AKTUATOR', 'TX', `SEMUA SAKELAR := ${newState ? 'NYALA (TRUE)' : 'MATI (FALSE)'}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      addLog('AKTUATOR', 'TX', `Gagal eksekusi serentak: ${msg}`, 'err');
      showToast(`Gagal eksekusi serentak: ${msg}`, 'err');
    }
  };

  const handleSaveConfig = (newConfig: FirebaseConfig) => {
    saveConfig(newConfig);
    setConfig(newConfig);
    connectToFirebase(newConfig);
  };

  const isConfigured = Boolean(config.databaseURL.trim() && config.apiKey.trim());
  const isSwitchLocked = !isConfigured || status !== 'connected';

  return (
    <div className="min-h-screen bg-grid-light text-slate-900 flex flex-col font-sans pb-20 lg:pb-0">
      {/* Sticky Workbench Header */}
      <Header
        status={status}
        config={config}
        latencyMs={latencyMs}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenConfig={() => setIsConfigOpen(true)}
        onReconnect={() => connectToFirebase(config)}
      />

      {/* Main Canvas */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Banner Akun Firebase Belum Diisi */}
        {!isConfigured && (
          <section
            aria-label="Panduan konfigurasi awal"
            className="p-4 sm:px-5 bg-amber-50/90 border border-amber-200 rounded-2xl text-slate-800 text-xs space-y-3 shadow-card ui-fade-in"
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-bold text-slate-900 text-sm">
                    Firebase Belum Dikonfigurasi
                  </p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    Hubungkan dashboard ini ke Firebase Realtime Database agar sakelar dan sensor NodeMCU/ESP8266 sinkron.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsConfigOpen(true)}
                className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-control shrink-0 transition-colors cursor-pointer focus-ring"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Isi Akun Firebase</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2.5 border-t border-amber-200/80 text-xs">
              <div className="flex items-baseline gap-2 bg-white/80 px-3 py-2 rounded-xl border border-amber-200/70">
                <span className="font-mono font-bold text-amber-700 shrink-0">01</span>
                <span className="text-slate-700">
                  <strong className="text-slate-900">Atur Firebase:</strong> Isi URL, Secret & User ID
                </span>
              </div>
              <div className="flex items-baseline gap-2 bg-white/80 px-3 py-2 rounded-xl border border-amber-200/70">
                <span className="font-mono font-bold text-amber-700 shrink-0">02</span>
                <span className="text-slate-700">
                  <strong className="text-slate-900">Unduh Modul:</strong> Pilih modul & upload via Arduino IDE
                </span>
              </div>
              <div className="flex items-baseline gap-2 bg-white/80 px-3 py-2 rounded-xl border border-amber-200/70">
                <span className="font-mono font-bold text-amber-700 shrink-0">03</span>
                <span className="text-slate-700">
                  <strong className="text-slate-900">Pantau Realtime:</strong> Kontrol sakelar & baca sensor
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Quick Module Source Code Download Bar */}
        <ModuleDownloadBar
          selectedModuleId={selectedModuleId}
          onSelectModuleId={setSelectedModuleId}
          onOpenModal={() => setIsSourceCodeOpen(true)}
          onApplyPreset={handleApplyPreset}
          currentConfig={config}
        />

        {/* Error Notification Banner */}
        {status === 'error' && (
          <div
            role="alert"
            className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-card ui-fade-in"
          >
            <div className="flex items-start sm:items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-bold mr-1.5">Koneksi Bermasalah:</span>
                <span>{errorMessage || 'Tidak dapat terhubung ke Firebase RTDB. Periksa koneksi internet atau izin database.'}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => connectToFirebase(config)}
              className="h-8 px-3.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center justify-center gap-1.5 shadow-control shrink-0 cursor-pointer focus-ring"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Coba Lagi</span>
            </button>
          </div>
        )}

        {/* Section: Switch Panel */}
        {(activeTab === 'all' || activeTab === 'switches') && (
          <SwitchPanel
            switches={switches}
            disabled={isSwitchLocked}
            labelVersion={labelVersion}
            onToggleSwitch={handleToggleSwitch}
            onBatchToggle={handleBatchToggle}
          />
        )}

        {/* Section: Sensors & Gauges */}
        {(activeTab === 'all' || activeTab === 'sensors') && (
          <div className="space-y-5">
            <IndicatorPanel
              indicators={indicators}
              labelVersion={labelVersion}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <GaugePanel
                gauge1={gauges.gauge1}
                gauge2={gauges.gauge2}
                labelVersion={labelVersion}
              />
              <HLevelPanel
                hlevel1={hlevels.hlevel1}
                hlevel2={hlevels.hlevel2}
                labelVersion={labelVersion}
              />
            </div>
          </div>
        )}

        {/* Section: Telemetry Log */}
        {(activeTab === 'all' || activeTab === 'logs') && (
          <TerminalLog
            logs={logs}
            onClear={() => setLogs([])}
          />
        )}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200/80 bg-white/90 py-4 px-4 sm:px-6 text-xs text-slate-500 mt-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1.5 text-center sm:text-left">
          <span className="font-bold text-slate-800">IoT-KIT Dashboard Praktikum</span>
          <span className="text-slate-500">ESP32 / ESP8266</span>
        </div>
      </footer>

      {/* Floating Mobile Bottom Navigation Bar */}
      <BottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenConfig={() => setIsConfigOpen(true)}
        isConfigured={isConfigured}
      />

      {/* Configuration Modal */}
      <ConfigModal
        isOpen={isConfigOpen}
        currentConfig={config}
        onClose={() => setIsConfigOpen(false)}
        onSave={handleSaveConfig}
      />

      {/* Source Code Praktikum Modal */}
      <SourceCodeModal
        isOpen={isSourceCodeOpen}
        onClose={() => setIsSourceCodeOpen(false)}
        currentConfig={config}
        selectedModuleId={selectedModuleId}
        onSelectModuleId={setSelectedModuleId}
        onApplyPreset={handleApplyPreset}
      />

      {/* Non-blocking Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-24 lg:bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 sm:max-w-sm px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2.5 ui-fade-in ${
            toast.type === 'err'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {toast.type === 'err' ? (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-md hover:bg-black/5 cursor-pointer focus-ring"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
