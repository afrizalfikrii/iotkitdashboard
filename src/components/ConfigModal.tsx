import React, { useState, useEffect } from 'react';
import { FirebaseConfig } from '../types';
import { formatDatabaseUrl, extractProjectId } from '../lib/firebase';
import { X, Check, RotateCcw, Info, Key, Globe, User, BookOpen } from 'lucide-react';

interface ConfigModalProps {
  isOpen: boolean;
  currentConfig: FirebaseConfig;
  onClose: () => void;
  onSave: (config: FirebaseConfig) => void;
}

export const ConfigModal: React.FC<ConfigModalProps> = ({
  isOpen,
  currentConfig,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<FirebaseConfig>(currentConfig);
  const [showGuide, setShowGuide] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setForm(currentConfig);
    setValidationError(null);
  }, [currentConfig, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (key: keyof FirebaseConfig, val: string) => {
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (key === 'databaseURL') {
        next.projectId = extractProjectId(val);
      }
      return next;
    });
  };

  const handleResetAndDelete = () => {
    const blank: FirebaseConfig = {
      apiKey: '',
      databaseURL: '',
      projectId: '',
      devicePrefix: '',
    };
    setForm(blank);
    onSave(blank);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = formatDatabaseUrl(form.databaseURL);
    const cleanKey = form.apiKey.trim();

    if (!cleanUrl && !cleanKey) {
      const blank: FirebaseConfig = {
        apiKey: '',
        databaseURL: '',
        projectId: '',
        devicePrefix: form.devicePrefix.trim().replace(/^\/+|\/+$/g, ''),
      };
      onSave(blank);
      onClose();
      return;
    }

    if (!cleanUrl) {
      setValidationError('Harap masukkan Firebase Database URL Anda.');
      return;
    }

    if (!cleanKey) {
      setValidationError('Harap masukkan Database Secret / Key Firebase Anda.');
      return;
    }

    setValidationError(null);

    const formatted: FirebaseConfig = {
      ...form,
      databaseURL: cleanUrl,
      apiKey: cleanKey,
      projectId: form.projectId.trim() || extractProjectId(cleanUrl),
      devicePrefix: form.devicePrefix.trim().replace(/^\/+|\/+$/g, ''),
    };
    onSave(formatted);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="config-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-800 ui-modal-enter"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200/80 bg-slate-50/80 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="config-modal-title" className="text-sm sm:text-base font-bold text-slate-900">
                Pengaturan Akun Firebase
              </h2>
              <p className="text-xs text-slate-500 truncate">
                Masukkan URL Database dan Database Secret proyek Firebase Anda
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors shrink-0 cursor-pointer focus-ring"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto flex-1">
          {/* Info Box */}
          <div className="px-5 sm:px-6 py-3 bg-blue-50/70 border-b border-blue-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-blue-900 font-medium">
              <Info className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Tersimpan lokal di browser ini</span>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(!showGuide)}
              aria-expanded={showGuide}
              className="text-blue-700 font-bold hover:underline shrink-0 text-xs inline-flex items-center gap-1 cursor-pointer rounded focus-ring"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{showGuide ? 'Tutup Panduan' : 'Panduan Secret Key'}</span>
            </button>
          </div>

          {/* Step by step guide if toggled */}
          {showGuide && (
            <div className="px-5 sm:px-6 py-3.5 bg-amber-50 border-b border-amber-200 text-amber-950 text-xs space-y-2 ui-fade-in">
              <p className="font-bold flex items-center gap-1.5 text-amber-900">
                <Key className="w-3.5 h-3.5 text-amber-700" />
                <span>Cara mengambil URL & Database Secret di Firebase Console:</span>
              </p>
              <ol className="list-decimal pl-4 space-y-1.5 text-xs text-amber-900 leading-relaxed">
                <li>
                  <strong>Database URL:</strong> Masuk ke Firebase Console &gt; menu <em>Realtime Database</em> &gt; salin URL di bagian atas tabel (contoh: <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px] break-all">https://proyek-anda-default-rtdb.firebaseio.com</code>).
                </li>
                <li>
                  <strong>Database Secret:</strong> Buka <em>Project Settings</em> (ikon gerigi) &gt; tab <strong>Service accounts</strong> &gt; menu <strong>Database secrets</strong> &gt; klik <strong>Show</strong> lalu salin Secret key.
                </li>
                <li>
                  <strong>User ID:</strong> Samakan persis dengan variabel Arduino ESP: <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[11px]">String user = "user_anda";</code>.
                </li>
              </ol>
            </div>
          )}

          {/* Form */}
          <form id="firebase-config-form" onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 text-xs">
            <div>
              <label htmlFor="cfg-database-url" className="flex items-center gap-1.5 text-slate-800 font-bold mb-1.5">
                <Globe className="w-3.5 h-3.5 text-blue-600" />
                <span>Firebase Database URL Anda</span>
              </label>
              <input
                id="cfg-database-url"
                type="text"
                value={form.databaseURL}
                onChange={(e) => handleChange('databaseURL', e.target.value)}
                placeholder="https://proyek-anda-default-rtdb.firebaseio.com"
                className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3.5 text-slate-900 focus:bg-white focus-ring transition-colors font-mono text-xs"
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-1 mb-1.5">
                <label htmlFor="cfg-api-key" className="flex items-center gap-1.5 text-slate-800 font-bold">
                  <Key className="w-3.5 h-3.5 text-blue-600" />
                  <span>Database Secret / Key Anda</span>
                </label>
                <span className="text-[11px] text-slate-500">
                  Service accounts &gt; Database secrets
                </span>
              </div>
              <input
                id="cfg-api-key"
                type="text"
                value={form.apiKey}
                onChange={(e) => handleChange('apiKey', e.target.value)}
                placeholder="Tempel Database Secret atau Web API Key di sini..."
                className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3.5 text-slate-900 focus:bg-white focus-ring transition-colors font-mono text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="cfg-device-prefix" className="flex items-center gap-1.5 text-slate-800 font-bold mb-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span>User ID (String user di ESP)</span>
                </label>
                <input
                  id="cfg-device-prefix"
                  type="text"
                  value={form.devicePrefix}
                  onChange={(e) => handleChange('devicePrefix', e.target.value)}
                  placeholder="Misal: budi123 atau kelompok_1"
                  className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3.5 text-slate-900 focus:bg-white focus-ring transition-colors text-xs font-mono font-semibold"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Sesuai baris: <code className="font-mono">String user = "...";</code>
                </span>
              </div>

              <div>
                <label htmlFor="cfg-project-id" className="text-slate-800 font-bold mb-1.5 block">
                  Project ID (Otomatis)
                </label>
                <input
                  id="cfg-project-id"
                  type="text"
                  value={form.projectId}
                  onChange={(e) => handleChange('projectId', e.target.value)}
                  placeholder="Terisi otomatis dari URL"
                  className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3.5 text-slate-900 focus:bg-white focus-ring transition-colors text-xs font-mono"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">
                  Bisa dikosongkan (terisi otomatis)
                </span>
              </div>
            </div>

            {validationError && (
              <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                {validationError}
              </div>
            )}
          </form>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleResetAndDelete}
            className="h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-white border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-700 transition-colors text-xs font-semibold cursor-pointer focus-ring"
            title="Hapus konfigurasi dari penyimpanan lokal browser"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Hapus / Kosongkan</span>
          </button>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition-colors text-xs font-semibold cursor-pointer focus-ring"
            >
              Batal
            </button>
            <button
              type="submit"
              form="firebase-config-form"
              className="h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-control cursor-pointer focus-ring"
            >
              <Check className="w-4 h-4" />
              <span>Simpan & Hubungkan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
