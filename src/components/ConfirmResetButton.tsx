import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface ConfirmResetButtonProps {
  onConfirm: () => void;
  title?: string;
}

export const ConfirmResetButton: React.FC<ConfirmResetButtonProps> = ({
  onConfirm,
  title = 'Reset nama bawaan',
}) => {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="inline-flex items-center gap-1" role="group" aria-label="Konfirmasi reset">
        <button
          type="button"
          onClick={() => {
            onConfirm();
            setConfirming(false);
          }}
          className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer focus-ring"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer focus-ring"
        >
          Batal
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      title={title}
      aria-label={title}
      className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer focus-ring"
    >
      <RotateCcw className="w-3.5 h-3.5" />
    </button>
  );
};
