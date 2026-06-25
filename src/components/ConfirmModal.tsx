import React from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  confirmColor?: "red" | "teal" | "emerald";
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = "Delete",
  cancelText = "Cancel",
  isLoading = false,
  onConfirm,
  onCancel,
  confirmColor = "red",
}) => {
  if (!isOpen) return null;

  const btnColors = {
    red: "bg-red-600 hover:bg-red-500 text-white focus:ring-red-500",
    teal: "bg-teal-500 hover:bg-teal-400 text-slate-950 focus:ring-teal-500",
    emerald: "bg-emerald-500 hover:bg-emerald-400 text-slate-950 focus:ring-emerald-500",
  };

  const selectedBtnColor = btnColors[confirmColor];

  return (
    <div id="confirm-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-x-hidden overflow-y-auto outline-none">
      {/* Dark backdrop blur */}
      <div 
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs transition-opacity duration-300" 
        onClick={isLoading ? undefined : onCancel}
      />

      {/* Modal Container */}
      <div 
        id="confirm-modal-content"
        className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-xl shadow-xl transform transition-all duration-300 overflow-hidden z-10"
      >
        <div className="p-6">
          <div className="flex items-start gap-3">
            <div className="p-2.5 bg-red-950/40 border border-red-900/40 text-red-400 rounded-lg flex-shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1.5 flex-1 select-none">
              <h3 className="text-base font-bold text-white tracking-tight">
                {title}
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {message}
              </p>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons Footer */}
        <div className="bg-slate-950/45 border-t border-slate-800/60 px-6 py-4 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={onCancel}
            className="px-3.5 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-700 disabled:opacity-55"
          >
            {cancelText}
          </button>
          
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-55 ${selectedBtnColor}`}
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Processing...
              </>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
