import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastProps {
  message: string | null;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', onClose }) => {
  if (!message) return null;

  const bgStyles =
    type === 'success'
      ? 'bg-slate-900 text-white border-slate-800'
      : type === 'error'
      ? 'bg-rose-900 text-white border-rose-800'
      : 'bg-indigo-900 text-white border-indigo-800';

  const icon =
    type === 'success' ? (
      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
    ) : type === 'error' ? (
      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
    ) : (
      <Info className="w-4 h-4 text-indigo-400 shrink-0" />
    );

  return (
    <div className="fixed bottom-5 right-5 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border ${bgStyles} text-xs sm:text-sm font-medium`}>
        {icon}
        <span>{message}</span>
        <button
          onClick={onClose}
          className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-2"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
