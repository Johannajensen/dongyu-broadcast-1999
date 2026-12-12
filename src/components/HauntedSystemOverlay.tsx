import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useBureau } from '../context/BureauContext';

export const HauntedSystemOverlay: React.FC = () => {
  const { activeAlert, dismissSystemAlert, subliminalFlashText } = useBureau();

  return (
    <>
      {/* 115ms Subliminal Single-Frame Analog Flash */}
      {subliminalFlashText && (
        <div
          className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center pointer-events-none select-none"
          aria-hidden="true"
        >
          <svg viewBox="0 0 180 180" className="w-40 h-40 mb-4 opacity-90">
            <ellipse cx="90" cy="90" rx="52" ry="70" fill="#0d0d0f" stroke="#ef4444" strokeWidth="1.5" />
            <circle cx="68" cy="76" r="11" fill="#000" stroke="#fff" strokeWidth="1.2" />
            <circle cx="112" cy="76" r="11" fill="#000" stroke="#fff" strokeWidth="1.2" />
            <circle cx="68" cy="76" r="2.2" fill="#fff" />
            <circle cx="112" cy="76" r="2.2" fill="#fff" />
            <path d="M62 126 Q90 144 118 126" fill="none" stroke="#ef4444" strokeWidth="3" />
          </svg>
          <div className="font-mono-tech text-2xl sm:text-4xl font-black tracking-[0.25em] text-[#ff2a55]">
            {subliminalFlashText}
          </div>
        </div>
      )}

      {/* Authentic 1998 Win98 / IE5 Haunted System Error Dialog */}
      {activeAlert && (
        <div className="fixed inset-0 z-[90] bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#c0c0c0] text-black border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] shadow-[6px_6px_0_rgba(0,0,0,0.65)] select-none">
            {/* Classic Blue Win98 Title Bar */}
            <div className="bg-gradient-to-r from-[#000080] to-[#1084d0] text-white px-2 py-1 flex items-center justify-between font-bold text-xs">
              <span>{activeAlert.title}</span>
              <button
                onClick={dismissSystemAlert}
                className="w-4 h-4 bg-[#c0c0c0] text-black border border-t-white border-l-white border-r-[#404040] border-b-[#404040] flex items-center justify-center cursor-pointer"
                aria-label="关闭弹窗"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            <div className="p-4 flex items-start gap-3.5 text-xs leading-relaxed">
              <div className="w-9 h-9 rounded-full bg-yellow-400 border-2 border-black flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-black" />
              </div>
              <p className="font-sans">{activeAlert.message}</p>
            </div>

            <div className="px-4 pb-4 flex justify-end gap-2.5 text-xs">
              <button
                onClick={dismissSystemAlert}
                className="px-4 py-1 bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] font-bold active:translate-y-[1px] cursor-pointer"
              >
                {activeAlert.confirmLabel}
              </button>
              <button
                onClick={dismissSystemAlert}
                className="px-4 py-1 bg-[#c0c0c0] border-2 border-t-white border-l-white border-r-[#404040] border-b-[#404040] active:translate-y-[1px] cursor-pointer"
              >
                {activeAlert.altLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default HauntedSystemOverlay;
