import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../utils/audioEngine';

interface RotaryKnobProps {
  label: string;
  sublabel: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  displayFormat?: (val: number) => string;
  accentColor?: string;
  onChange: (val: number) => void;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  sublabel,
  value,
  min = 0,
  max = 10,
  step = 0.5,
  displayFormat,
  accentColor = '#f59e0b',
  onChange,
}) => {
  const dragStartY = useRef<number | null>(null);
  const dragStartVal = useRef<number>(value);

  const ratio = (value - min) / (max - min);
  const angleDeg = -135 + ratio * 270;

  const clampAndStep = (raw: number) => {
    const stepped = Math.round(raw / step) * step;
    return Math.min(max, Math.max(min, Number(stepped.toFixed(2))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    dragStartY.current = e.clientY;
    dragStartVal.current = value;

    const onMove = (ev: MouseEvent) => {
      if (dragStartY.current === null) return;
      const dy = dragStartY.current - ev.clientY;
      const delta = (dy / 90) * (max - min);
      const next = clampAndStep(dragStartVal.current + delta);
      if (next !== value) {
        onChange(next);
      }
    };

    const onUp = () => {
      dragStartY.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    const next = clampAndStep(value + dir * step);
    if (next !== value) {
      soundEngine.playClick(740);
      onChange(next);
    }
  };

  const nudge = (dir: -1 | 1) => {
    const next = clampAndStep(value + dir * step);
    if (next !== value) {
      soundEngine.playClick(740);
      onChange(next);
    }
  };

  const formatted = displayFormat ? displayFormat(value) : value.toFixed(1);

  return (
    <div className="flex flex-col items-center select-none font-mono-tech">
      <div className="text-[11px] font-bold text-slate-200 leading-none">{label}</div>
      <div className="text-[8px] text-slate-400 tracking-wider mt-0.5 mb-1.5">{sublabel}</div>

      {/* Rotary Dial Assembly */}
      <div
        onMouseDown={handleMouseDown}
        onWheel={handleWheel}
        title="上下拖动或滚轮调节旋钮，也可点击下方 +/- 微调"
        className="relative w-14 h-14 flex items-center justify-center cursor-ns-resize group"
      >
        {/* Radial Tick Marks */}
        <svg viewBox="0 0 64 64" className="absolute inset-0 w-full h-full pointer-events-none">
          {Array.from({ length: 11 }).map((_, idx) => {
            const deg = (-135 + idx * 27) * (Math.PI / 180) - Math.PI / 2;
            const r1 = 25;
            const r2 = idx === 5 ? 30 : 28.5;
            const x1 = 32 + Math.cos(deg) * r1;
            const y1 = 32 + Math.sin(deg) * r1;
            const x2 = 32 + Math.cos(deg) * r2;
            const y2 = 32 + Math.sin(deg) * r2;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={idx / 10 <= ratio ? accentColor : '#525c66'}
                strokeWidth={idx === 5 ? '1.6' : '1.1'}
              />
            );
          })}
        </svg>

        {/* Knurled Metallic Cap */}
        <div
          className="w-10 h-10 rounded-full border border-[#4a545e] shadow-[0_4px_10px_rgba(0,0,0,0.85),inset_0_1px_2px_rgba(255,255,255,0.2)] flex items-center justify-center transition-transform duration-75"
          style={{
            background: 'radial-gradient(circle at 32% 30%, #3d454e, #1a1f24 72%, #0e1114 100%)',
            transform: `rotate(${angleDeg}deg)`,
          }}
        >
          <div
            className="w-0.5 h-3.5 rounded-full -translate-y-2.5"
            style={{ backgroundColor: accentColor, boxShadow: `0 0 4px ${accentColor}` }}
          />
        </div>
      </div>

      {/* Numeric Readout + Tactile Fine Stepper */}
      <div className="flex items-center gap-1 mt-1">
        <button
          type="button"
          onClick={() => nudge(-1)}
          className="w-4 h-4 hardware-btn text-[10px] leading-none flex items-center justify-center text-slate-300 cursor-pointer"
        >
          -
        </button>
        <span className="text-[10px] font-bold text-slate-200 w-9 text-center">{formatted}</span>
        <button
          type="button"
          onClick={() => nudge(1)}
          className="w-4 h-4 hardware-btn text-[10px] leading-none flex items-center justify-center text-slate-300 cursor-pointer"
        >
          +
        </button>
      </div>
    </div>
  );
};

interface AnalogVuMeterProps {
  isPowerOn: boolean;
  isPaused: boolean;
  activityLevel: number; // 0..1
}

export const AnalogVuMeter: React.FC<AnalogVuMeterProps> = ({
  isPowerOn,
  isPaused,
  activityLevel,
}) => {
  const [needleDeg, setNeedleDeg] = useState(-38);

  useEffect(() => {
    if (!isPowerOn) {
      setNeedleDeg(-42);
      return;
    }
    const timer = window.setInterval(() => {
      const base = isPaused ? -32 : -28 + activityLevel * 52;
      const jitter = isPaused ? (Math.random() - 0.5) * 2 : (Math.random() - 0.5) * 16;
      setNeedleDeg(Math.min(42, Math.max(-42, base + jitter)));
    }, 110);
    return () => clearInterval(timer);
  }, [isPowerOn, isPaused, activityLevel]);

  return (
    <div className="w-28 h-16 p-1 rack-recessed rounded-xs select-none">
      <div
        className={`w-full h-full rounded-[2px] relative overflow-hidden border border-black transition-all duration-300 ${
          isPowerOn
            ? 'bg-[radial-gradient(ellipse_at_50%_95%,#fde6b0_0%,#d4a459_72%,#7c5422_100%)] shadow-[inset_0_0_12px_rgba(0,0,0,0.65)]'
            : 'bg-[#1a1815]'
        }`}
      >
        <svg viewBox="0 0 100 58" className="w-full h-full">
          {/* Scale Arc */}
          <path
            d="M 14 44 A 42 42 0 0 1 68 18"
            fill="none"
            stroke={isPowerOn ? '#1f160c' : '#3a352f'}
            strokeWidth="1.5"
          />
          <path
            d="M 68 18 A 42 42 0 0 1 86 44"
            fill="none"
            stroke={isPowerOn ? '#b91c1c' : '#4a2020'}
            strokeWidth="2.4"
          />

          {/* Scale Numbers */}
          <text x="15" y="34" fontSize="6" fill={isPowerOn ? '#1f160c' : '#444'} fontWeight="bold">
            -20
          </text>
          <text x="35" y="21" fontSize="6" fill={isPowerOn ? '#1f160c' : '#444'} fontWeight="bold">
            -7
          </text>
          <text x="58" y="18" fontSize="6" fill={isPowerOn ? '#1f160c' : '#444'} fontWeight="bold">
            0
          </text>
          <text x="76" y="29" fontSize="6" fill={isPowerOn ? '#991b1b' : '#444'} fontWeight="bold">
            +3
          </text>
          <text x="50" y="38" textAnchor="middle" fontSize="8" fill={isPowerOn ? '#1f160c' : '#444'} fontWeight="bold">
            VU
          </text>

          {/* Live Pivoting Needle */}
          <g transform={`translate(50, 56) rotate(${needleDeg})`}>
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="-43"
              stroke={isPowerOn ? '#111' : '#333'}
              strokeWidth="1.3"
            />
          </g>
          <circle cx="50" cy="54" r="5" fill="#18181b" />
        </svg>
      </div>
    </div>
  );
};
