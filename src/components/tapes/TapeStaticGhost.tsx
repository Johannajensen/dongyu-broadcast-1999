import React, { useEffect, useRef, useState } from 'react';
import { HIDDEN_FREQUENCIES } from '../../data/bureauData';
import { soundEngine } from '../../utils/audioEngine';
import { useBureau } from '../../context/BureauContext';

interface TapeStaticGhostProps {
  isPaused: boolean;
  frequency: number;
  onFrequencyChange: (val: number) => void;
}

const MIN_FREQ = 88.0;
const MAX_FREQ = 160.0;

export const TapeStaticGhost: React.FC<TapeStaticGhostProps> = ({
  isPaused,
  frequency,
  onFrequencyChange,
}) => {
  const { addTunedFreq } = useBureau();
  const scopeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [ecgFlatlined, setEcgFlatlined] = useState(false);
  const flatlineTriggeredRef = useRef<string>('');

  // Determine closest hidden station and lock state
  let matchedStation = null as (typeof HIDDEN_FREQUENCIES)[number] | null;
  let signalStrength = 0;

  for (const station of HIDDEN_FREQUENCIES) {
    const diff = Math.abs(frequency - station.freq);
    if (diff < 6.0) {
      const s = Math.max(0, 1 - diff / 6.0);
      if (s > signalStrength) {
        signalStrength = s;
        if (diff <= station.tolerance) {
          matchedStation = station;
        }
      }
    }
  }

  const isNearLock = signalStrength >= 0.72;
  const isMorseStation = matchedStation?.callsign === 'DY-BEACON-4';
  const isEcgStation =
    matchedStation?.callsign === 'ECG-1084' || matchedStation?.callsign === 'TOWER-07-ECG';

  // Record unlocked hidden frequency
  useEffect(() => {
    if (matchedStation) {
      addTunedFreq(matchedStation.freq);
    }
  }, [matchedStation, addTunedFreq]);

  // Cut white noise to dead silence when locked on a hidden station + handle ECG flatline event
  useEffect(() => {
    if (isPaused) {
      soundEngine.setRadioNoiseSuppression(false);
      soundEngine.stopCarrierTone();
      return;
    }

    if (matchedStation) {
      soundEngine.setRadioNoiseSuppression(true);
    } else {
      soundEngine.setRadioNoiseSuppression(false);
    }

    const nearStation = HIDDEN_FREQUENCIES.reduce((best, cur) =>
      Math.abs(cur.freq - frequency) < Math.abs(best.freq - frequency) ? cur : best
    );

    if (isEcgStation && matchedStation) {
      soundEngine.stopCarrierTone();
      if (flatlineTriggeredRef.current !== matchedStation.callsign) {
        flatlineTriggeredRef.current = matchedStation.callsign;
        setEcgFlatlined(false);
        if (matchedStation.callsign === 'ECG-1084') {
          soundEngine.speakGhostPhrase('零……七……一……四……门外有人');
        }
        const timer = window.setTimeout(() => {
          setEcgFlatlined(true);
          soundEngine.playFlatlineTone(2.0);
        }, 3200);
        return () => clearTimeout(timer);
      }
    } else {
      flatlineTriggeredRef.current = '';
      setEcgFlatlined(false);
      soundEngine.setCarrierTone(signalStrength, nearStation.audioBaseFreq, matchedStation?.callsign || '');
    }

    return () => {
      soundEngine.setRadioNoiseSuppression(false);
      soundEngine.stopCarrierTone();
    };
  }, [frequency, signalStrength, isPaused, matchedStation, isEcgStation]);

  // CRT Phosphor Oscilloscope Canvas with real trail persistence
  useEffect(() => {
    const canvas = scopeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let tick = 0;
    const w = (canvas.width = 360);
    const h = (canvas.height = 148);

    const draw = () => {
      // Phosphor persistence trail fade instead of hard clear
      ctx.fillStyle = 'rgba(2, 7, 4, 0.34)';
      ctx.fillRect(0, 0, w, h);

      // Subtle oscilloscope grid
      ctx.strokeStyle = 'rgba(56, 255, 122, 0.14)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= w; gx += 36) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy <= h; gy += 37) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Waveform color: green for normal/Morse, amber/red for ECG anomaly
      const waveColor = isEcgStation ? (ecgFlatlined ? '#ef4444' : '#f59e0b') : '#38ff7a';
      ctx.strokeStyle = waveColor;
      ctx.shadowColor = waveColor;
      ctx.shadowBlur = 7;
      ctx.lineWidth = 1.9;
      ctx.beginPath();

      for (let x = 0; x < w; x++) {
        let y = h / 2;

        if (isMorseStation) {
          // Crisp rigid Morse square-wave pulse train
          const phase = ((x + tick * 4) % 90) / 90;
          const isHigh = phase < 0.24 || (phase > 0.34 && phase < 0.72);
          y = isHigh ? h / 2 - 36 : h / 2 + 24;
        } else if (isEcgStation) {
          if (ecgFlatlined) {
            // Flatlined medical monitor trace!
            y = h / 2 + (Math.random() - 0.5) * 1.2;
          } else {
            // Human P-QRS-T Electrocardiogram heartbeat spike
            const p = ((x - tick * 3) % 120 + 120) % 120;
            let spike = 0;
            if (p > 22 && p < 30) spike = -7 * Math.sin(((p - 22) / 8) * Math.PI);
            else if (p >= 38 && p < 42) spike = 10;
            else if (p >= 42 && p < 48) spike = -46;
            else if (p >= 48 && p < 54) spike = 18;
            else if (p > 66 && p < 82) spike = -10 * Math.sin(((p - 66) / 16) * Math.PI);
            y = h / 2 + spike;
          }
        } else {
          // Chaotic static noise + emerging carrier harmonic as SNR improves
          const harmonic = Math.sin(x * 0.08 + tick * 0.25) * (signalStrength * 22);
          const jagged = (Math.random() - 0.5) * (1 - signalStrength * 0.7) * 48;
          y = h / 2 + harmonic + jagged;
        }

        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.stroke();
      ctx.shadowBlur = 0;

      if (!isPaused) tick++;
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, [isPaused, isMorseStation, isEcgStation, ecgFlatlined, signalStrength]);

  const snrDb = matchedStation ? (34.2 + signalStrength * 8).toFixed(1) : (signalStrength * 14.5).toFixed(1);
  const pointerPct = ((frequency - MIN_FREQ) / (MAX_FREQ - MIN_FREQ)) * 100;

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-mono-tech bg-[#020503] text-[#38ff7a] pt-3.5 pb-8 px-4 flex flex-col justify-between">
      {/* Top Hardware Oscilloscope Header */}
      <div className="pr-24 flex justify-between items-center text-[10px] border-b border-emerald-500/25 pb-1">
        <div className="flex items-center gap-2">
          <span className="font-bold">OSC-VHF SPECTRUM ANALYZER</span>
          <span
            className={`px-1.5 py-0.5 text-[9px] font-bold border ${
              matchedStation
                ? 'bg-emerald-500 text-black border-emerald-300'
                : isNearLock
                ? 'bg-emerald-950 text-emerald-300 border-emerald-400 animate-pulse'
                : 'bg-black text-emerald-700 border-emerald-900'
            }`}
          >
            LOCK {matchedStation ? '●' : isNearLock ? '◐' : '○'}
          </span>
        </div>
        <span className="text-amber-300">SNR: {snrDb} dB</span>
      </div>

      {/* Upper Section: CRT Phosphor Waveform Screen */}
      <div className="my-auto space-y-2">
        <div className="relative border border-emerald-500/35 bg-[#020704] overflow-hidden">
          <canvas ref={scopeCanvasRef} className="w-full h-36 block" />
          <div className="absolute top-1.5 left-2 text-[9px] text-emerald-400/80">
            {isMorseStation
              ? 'WAVEFORM: SQUARE MORSE PULSE (DEAD CARRIER)'
              : isEcgStation
              ? ecgFlatlined
                ? 'WAVEFORM: FLATLINE // HEARTBEAT LOST'
                : 'WAVEFORM: ANOMALOUS ECG BIOMETRIC'
              : 'WAVEFORM: WIDEBAND STATIC NOISE'}
          </div>
        </div>

        {/* Decoded / Captured Signal Display */}
        {matchedStation ? (
          <div
            className={`p-2.5 border text-center space-y-1 ${
              isEcgStation
                ? 'bg-[#1a0507] border-red-500 text-red-200'
                : 'bg-[#04140a] border-emerald-400 text-emerald-200'
            }`}
          >
            <div className="text-[11px] font-bold tracking-wider">
              [{matchedStation.callsign}] {matchedStation.title}
            </div>
            <div className="text-xs sm:text-sm font-black tracking-widest text-white">
              {matchedStation.message}
            </div>
            <div className="text-[9px] text-amber-300">{matchedStation.coordinates}</div>
          </div>
        ) : (
          <div className="p-2 border border-emerald-900/60 bg-black/60 text-center text-[10px] text-emerald-500/80">
            {isNearLock
              ? 'NEAR CARRIER // FINE TUNE ±0.10 MHz STEP TO LOCK'
              : 'SCANNING 88.0–160.0 MHz · WIDEBAND STATIC NOISE'}
          </div>
        )}
      </div>

      {/* Lower Section: Analog Frequency Dial Scale (88.0 - 160.0 MHz) + Red Vernier Needle */}
      <div className="mr-14 bg-[#070b08] border border-emerald-500/30 p-2 space-y-1.5">
        <div className="flex justify-between items-center text-[10px]">
          <span className="text-emerald-400/75">88.0 MHz</span>
          <span className="text-sm font-bold text-amber-300 tracking-wider">
            {frequency.toFixed(2)} MHz
          </span>
          <span className="text-emerald-400/75">160.0 MHz</span>
        </div>

        {/* Analog Scale Ruler + Red Cursor Line */}
        <div className="relative h-6 bg-black border border-emerald-900/70 flex items-end px-1 overflow-hidden">
          <div className="w-full flex justify-between items-end pb-0.5 pointer-events-none">
            {Array.from({ length: 19 }).map((_, idx) => (
              <div
                key={idx}
                className={`w-[1px] ${idx % 3 === 0 ? 'h-3.5 bg-emerald-400/70' : 'h-2 bg-emerald-700/60'}`}
              />
            ))}
          </div>
          {/* Red Tuning Needle */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-500 shadow-[0_0_8px_#ef4444] pointer-events-none transition-all duration-75"
            style={{ left: `${pointerPct}%` }}
          />
        </div>

        <input
          type="range"
          min={MIN_FREQ}
          max={MAX_FREQ}
          step="0.1"
          value={frequency}
          onChange={(e) => onFrequencyChange(Number(e.target.value))}
          className="w-full h-1.5 accent-red-500 cursor-pointer"
        />
      </div>
    </div>
  );
};

export default TapeStaticGhost;
