import React, { useEffect, useState } from 'react';
import { useBureau } from '../../context/BureauContext';

interface Cam03CorridorProps {
  isPaused: boolean;
  onVuLevel: (level: number) => void;
}

export const Cam03Corridor: React.FC<Cam03CorridorProps> = ({ isPaused, onVuLevel }) => {
  const { discoveries } = useBureau();
  const [flickerOff, setFlickerOff] = useState(false);
  const [handleAngle, setHandleAngle] = useState(0);

  const isThreatActive = !discoveries.towerShutdown && discoveries.doorThreatStage >= 2;

  useEffect(() => {
    if (isPaused || discoveries.towerShutdown) return;
    const t = window.setInterval(() => {
      if (Math.random() > 0.82) {
        setFlickerOff(true);
        window.setTimeout(() => setFlickerOff(false), 110);
      }
      if (isThreatActive) {
        setHandleAngle((prev) => (prev === 0 ? -24 : 0));
      } else {
        setHandleAngle(0);
      }
    }, 950);
    return () => clearInterval(t);
  }, [isPaused, discoveries.towerShutdown, isThreatActive]);

  useEffect(() => {
    if (isPaused || discoveries.towerShutdown) {
      onVuLevel(0.08);
      return;
    }
    if (isThreatActive) {
      onVuLevel(0.92);
    } else if (discoveries.cam01Observations >= 2) {
      onVuLevel(0.45);
    } else {
      onVuLevel(0.18);
    }
    return () => onVuLevel(0.18);
  }, [isPaused, discoveries.towerShutdown, isThreatActive, discoveries.cam01Observations, onVuLevel]);

  const showWetBootprints =
    !discoveries.towerShutdown && (discoveries.cam01Observations >= 2 || isThreatActive);

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-mono-tech bg-black text-[#d4f5df]">
      <img
        src="images/ch17-hallway.jpg"
        alt="CAM-03 值班室 B 走廊"
        className={`w-full h-full object-cover transition-all duration-150 ${discoveries.hallLightsOff || flickerOff
            ? 'brightness-[0.25] contrast-150'
            : isThreatActive
              ? 'brightness-75 contrast-150 scale-[1.06]'
              : 'brightness-85 contrast-125'
          }`}
      />

      {/* Sickly Green Night Vision Wash */}
      <div className="absolute inset-0 bg-emerald-950/55 mix-blend-multiply pointer-events-none" />

      {/* Mechanical Door Lever Handle slowly twisting during breach threat (zero label text) */}
      {!discoveries.towerShutdown && (
        <div className="absolute left-[43.5%] top-[53%] pointer-events-none">
          <div
            className="w-5 h-1.5 bg-slate-300/80 shadow-[0_0_6px_rgba(255,255,255,0.45)] origin-left transition-transform duration-300"
            style={{ transform: `rotate(${handleAngle}deg)` }}
          />
        </div>
      )}

      {/* Subtle wet muddy boot tracks on floor tiles outside doorway threshold — purely visual discovery */}
      {showWetBootprints && (
        <div className="absolute left-[36%] bottom-[13%] w-28 h-24 pointer-events-none opacity-75 mix-blend-multiply">
          <svg viewBox="0 0 110 95" className="w-full h-full blur-[0.8px]">
            <g fill="#010904" opacity="0.82" transform="rotate(-14 35 65)">
              <ellipse cx="32" cy="54" rx="7.5" ry="13" />
              <ellipse cx="34" cy="73" rx="6" ry="7" />
            </g>
            <g fill="#010904" opacity="0.72" transform="rotate(-10 66 50)">
              <ellipse cx="64" cy="40" rx="7.5" ry="13" />
              <ellipse cx="66" cy="59" rx="6" ry="7" />
            </g>
            <g fill="#010904" opacity="0.58" transform="rotate(-8 48 25)">
              <ellipse cx="48" cy="20" rx="6.5" ry="11" />
              <ellipse cx="49" cy="36" rx="5" ry="5.5" />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
};

export default Cam03Corridor;
