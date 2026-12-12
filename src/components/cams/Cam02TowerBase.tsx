import React, { useEffect } from 'react';
import { useBureau } from '../../context/BureauContext';

interface Cam02TowerBaseProps {
  isPaused: boolean;
  tracking: number;
}

export const Cam02TowerBase: React.FC<Cam02TowerBaseProps> = ({ isPaused, tracking }) => {
  const { discoveries, markDiscovery } = useBureau();

  const isPhaseCompensated = tracking >= 7.5 || (isPaused && tracking >= 6.5);

  useEffect(() => {
    if (isPhaseCompensated) {
      markDiscovery('cam02Deciphered', true);
    }
  }, [isPhaseCompensated, markDiscovery]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-mono-tech bg-black text-slate-200">
      <img
        src="images/cam02-tower-base.jpg"
        alt="CAM-02 7号发射塔基座与配电箱"
        className={`w-full h-full object-cover transition-all duration-300 ${
          isPhaseCompensated || discoveries.towerShutdown
            ? 'contrast-125 brightness-95 saturate-0'
            : 'contrast-150 brightness-75 saturate-0 blur-[1.6px]'
        }`}
      />

      {/* Strong 134.40 MHz Electromagnetic Interference Snow Strips unless compensated */}
      {!isPhaseCompensated && !discoveries.towerShutdown && (
        <div
          className="absolute inset-0 pointer-events-none opacity-85"
          style={{
            background:
              'repeating-linear-gradient(0deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 2px, transparent 2px, transparent 9px, rgba(0,0,0,0.65) 9px, rgba(0,0,0,0.65) 14px)',
          }}
        />
      )}

      {/* Concrete Wall Chalk Graffiti & Transformer Stencil Plate in physical scene */}
      <div
        className="absolute right-[8%] bottom-[26%] p-2 bg-black/55 border border-white/25 -rotate-2 transition-all duration-300"
        style={{
          opacity: isPhaseCompensated || discoveries.towerShutdown ? 0.95 : 0.18,
          filter: isPhaseCompensated || discoveries.towerShutdown ? 'none' : 'blur(4.5px)',
        }}
      >
        <div className="text-[10px] text-amber-300 font-bold tracking-wider">
          [塔身检修铭牌 · 墙面涂鸦]
        </div>
        <div className="text-xs font-black text-white mt-0.5">电文偏移：SHIFT = +3</div>
        <div className="text-[10px] text-red-400 font-bold">别信工号 0714 · 内线 1800-0244</div>
      </div>
    </div>
  );
};

export default Cam02TowerBase;
