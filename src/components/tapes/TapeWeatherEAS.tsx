import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../utils/audioEngine';
import { useBureau } from '../../context/BureauContext';

interface TapeWeatherEASProps {
  isPaused: boolean;
  holdingLock: boolean;
  colorDrift: number;
  onGlitchStateChange?: (inGlitch: boolean) => void;
}

type WeatherPhase = 'weather_normal' | 'weather_anomaly' | 'eas_alert' | 'hijack';

export const TapeWeatherEAS: React.FC<TapeWeatherEASProps> = ({
  isPaused,
  holdingLock,
  colorDrift,
  onGlitchStateChange,
}) => {
  const { markDiscovery } = useBureau();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  // Advance tape timeline only when NOT paused
  useEffect(() => {
    if (isPaused) return;
    const interval = window.setInterval(() => {
      setElapsedMs((prev) => (prev + 150) % 24000);
    }, 150);
    return () => clearInterval(interval);
  }, [isPaused]);

  // Every 12s cycle (at 10.6s..12.0s and 22.6s..24.0s), trigger the 00:01:14 partial corruption window
  const cyclePos = elapsedMs % 12000;
  const inCorruptWindow = cyclePos >= 10600;
  const approachingCorrupt = cyclePos >= 9200 && cyclePos < 10600;

  useEffect(() => {
    onGlitchStateChange?.(inCorruptWindow);
  }, [inCorruptWindow, onGlitchStateChange]);

  const phase: WeatherPhase =
    elapsedMs < 6000
      ? 'weather_normal'
      : elapsedMs < 13000
      ? 'weather_anomaly'
      : elapsedMs < 18000
      ? 'eas_alert'
      : 'hijack';

  useEffect(() => {
    if (phase === 'eas_alert' && !isPaused) {
      soundEngine.startEasTone();
    } else {
      soundEngine.stopEasTone();
    }
    return () => soundEngine.stopEasTone();
  }, [phase, isPaused]);

  // Play tear static burst when entering the 00:01:14 glitch frame
  useEffect(() => {
    if (inCorruptWindow && !isPaused) {
      soundEngine.playStaticBurst(0.18);
    }
  }, [inCorruptWindow, isPaused]);

  // Mark weather secret discovered if user froze on glitch frame OR held anti-jam lock during hijack
  const showPausedRedlinePlot = isPaused && inCorruptWindow;
  const isChromaClean = colorDrift <= 1.5;

  useEffect(() => {
    if ((phase === 'hijack' && holdingLock) || (showPausedRedlinePlot && isChromaClean)) {
      markDiscovery('resistedWeatherHijack', true);
    }
  }, [phase, holdingLock, showPausedRedlinePlot, isChromaClean, markDiscovery]);

  // Draw 1990s Low-Res Pixelated County Contour Map + Doppler Clouds + Stationary Pupil Echo
  useEffect(() => {
    if (phase !== 'weather_normal' && phase !== 'weather_anomaly') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let angle = 0;
    let cloudDrift = 0;
    const w = (canvas.width = 240);
    const h = (canvas.height = 152);

    const draw = () => {
      // Deep indigo local TV weather background
      ctx.fillStyle = '#040e47';
      ctx.fillRect(0, 0, w, h);

      // Lat/Lon coarse grid
      ctx.strokeStyle = 'rgba(120, 175, 255, 0.18)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Isobar dashed curves
      ctx.strokeStyle = 'rgba(200, 225, 255, 0.28)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(95, 78, 86, 54, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(110, 74, 54, 36, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Coarse pixelated Dongyu County coastline & mountain contour
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, 128);
      ctx.lineTo(38, 92);
      ctx.lineTo(54, 62);
      ctx.lineTo(94, 34);
      ctx.lineTo(148, 28);
      ctx.lineTo(188, 52);
      ctx.lineTo(212, 92);
      ctx.lineTo(192, 134);
      ctx.lineTo(132, 140);
      ctx.lineTo(74, 132);
      ctx.closePath();
      ctx.stroke();

      // Sub-district border lines
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(54, 62);
      ctx.lineTo(132, 86);
      ctx.lineTo(188, 52);
      ctx.moveTo(132, 86);
      ctx.lineTo(132, 140);
      ctx.stroke();

      // Pixelated drifting green/yellow Doppler cloud blocks
      const block = 5;
      for (let bx = 24; bx < 210; bx += block) {
        for (let by = 28; by < 132; by += block) {
          const nx = Math.sin((bx - cloudDrift) * 0.045) * Math.cos(by * 0.06);
          if (nx > 0.42) {
            ctx.fillStyle = nx > 0.72 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(34, 197, 94, 0.48)';
            ctx.fillRect(bx, by, block - 1, block - 1);
          }
        }
      }

      // Stationary Pupil-like Dark Crimson Echo fixed over Tower 7 / Back Mountain!
      const tx = 152;
      const ty = 64;
      const sweepHit = Math.abs(((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - 5.9) < 0.55;
      const pulseR = sweepHit ? 1.15 : 1;

      // Pixelated concentric eye echo
      for (let px = -20; px <= 20; px += 4) {
        for (let py = -16; py <= 16; py += 4) {
          const dist = Math.sqrt((px * px) / 1.3 + py * py);
          if (dist < 17 * pulseR) {
            if (dist < 4.5) {
              ctx.fillStyle = '#050002'; // Pitch-black pupil center!
            } else if (dist < 9.5) {
              ctx.fillStyle = sweepHit ? 'rgba(239, 68, 68, 0.95)' : 'rgba(185, 28, 28, 0.85)';
            } else {
              ctx.fillStyle = 'rgba(127, 29, 29, 0.75)';
            }
            ctx.fillRect(tx + px, ty + py, 3, 3);
          }
        }
      }

      // Tower 7 label
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 9px monospace';
      ctx.fillText('7号塔·后山', tx - 24, ty + 24);

      // Rotating radar sweep line centered on town station
      const cx = 115;
      const cy = 78;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(95, 0);
      ctx.stroke();
      ctx.restore();

      if (!isPaused) {
        angle += 0.04;
        cloudDrift += 0.35;
      }
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animId);
  }, [phase, isPaused]);

  const isAnomalyWeather = phase === 'weather_anomaly';

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-mono-tech bg-[#030938] text-white">
      {/* Phase 1 & 2: 1999 Local Weather & Pixelated Radar */}
      {(phase === 'weather_normal' || phase === 'weather_anomaly') && (
        <div className="w-full h-full pt-3.5 pb-8 px-4 flex flex-col justify-between">
          {/* Top-left Station Bug (clears top-right PLAY OSD) */}
          <div className="pr-24 flex items-center justify-between border-b border-white/25 pb-1.5">
            <div className="flex items-center gap-2">
              <span className="px-1.5 py-0.5 bg-[#ffe600] text-[#030938] font-black text-[10px]">
                东屿气象台
              </span>
              <span className="text-xs font-bold tracking-wide text-slate-100">
                1999-11-14 晚间气象
              </span>
            </div>
            <span className="text-[10px] text-amber-300">
              {approachingCorrupt ? '磁带读数接近 00:01:14…' : inCorruptWindow ? '00:01:14 [帧损毁]' : '多普勒 07'}
            </span>
          </div>

          <div className="flex items-center justify-center gap-3.5 my-auto">
            <canvas ref={canvasRef} className="border-2 border-sky-300/35 shadow-lg" />
            <div className="text-[11px] space-y-2 text-left min-w-[115px]">
              <div className="bg-black/35 p-1.5 border border-white/15">
                <div className="text-white/60 text-[9px]">实时气温 / 风向</div>
                <div className="text-[#ffe600] font-bold">6°C · 偏北风 3 级</div>
              </div>
              <div className="bg-black/35 p-1.5 border border-white/15">
                <div className="text-white/60 text-[9px]">后山能见度</div>
                <div className={isAnomalyWeather ? 'text-red-400 font-bold animate-pulse' : 'text-emerald-300 font-bold'}>
                  {isAnomalyWeather ? '0 米 (非自然回波)' : '良好 (> 8 km)'}
                </div>
              </div>
              <div className="bg-black/35 p-1.5 border border-white/15">
                <div className="text-white/60 text-[9px]">明日日出时间</div>
                <div className={isAnomalyWeather ? 'text-red-400 font-bold' : 'text-white font-bold'}>
                  {isAnomalyWeather ? '[已取消]' : '06:28 AM'}
                </div>
              </div>
            </div>
          </div>

          {/* Classic Blue-Background Yellow Bold Weather Ticker */}
          <div className="mr-14 bg-[#071568] border-y border-sky-300/40 px-2.5 py-1 text-[11px] font-bold text-[#ffe600] font-serif-doc truncate">
            {isAnomalyWeather
              ? '预警：后山区域能见度 0 米。明日日出时间：[已取消]。切勿在 02:44 后抬头观测天象……'
              : '预报：东屿县今夜阴有轻雾，偏北风 3 级，最低气温 6℃。请市民夜间注意防寒保暖……'}
          </div>
        </div>
      )}

      {/* Phase 3: Civil Defense EAS Alert */}
      {phase === 'eas_alert' && (
        <div className="w-full h-full bg-[#8f141b] pt-4 pb-8 px-5 flex flex-col justify-between animate-alert-flash">
          <div className="mr-24 bg-black p-1.5 text-center font-black tracking-widest text-xs text-[#fde047] border border-[#fde047]">
            国家民防应急广播系统（EAS // CH-09）
          </div>

          <div className="my-auto bg-black/90 p-3.5 border border-white text-center space-y-2">
            <div className="text-xs sm:text-sm font-black text-[#fde047] leading-relaxed">
              请立即关闭所有室外灯光，拉严窗帘。
              <br />
              切勿抬头观察夜空！
              <br />
              <span className="text-red-400">后山高密度暗红回波正在注视地面。</span>
            </div>
            <p className="text-[11px] text-white/85 leading-snug">
              如听到门外有熟人喊您的名字，请保持静默，勿开防盗门。
            </p>
          </div>

          <div className="mr-14 bg-[#fde047] text-black text-[10px] font-bold text-center py-0.5">
            东屿县民防应急广播响应频段 // 非授权请勿外泄
          </div>
        </div>
      )}

      {/* Phase 4: Hijacked vs Anti-Jam Lock */}
      {phase === 'hijack' && (
        <div className="w-full h-full pt-4 pb-8 px-5 flex flex-col justify-center items-center text-center bg-black">
          {holdingLock ? (
            <div className="w-full p-4 bg-[#071911] border-2 border-[#38ff7a] space-y-2">
              <div className="text-xs font-bold text-[#38ff7a] tracking-wider">
                [GAIN LOCK ENGAGED · 已隔离外来伪造覆盖]
              </div>
              <div className="text-sm font-bold text-white leading-relaxed">
                刚播发的“户外邀请”系地下伪造覆写信号。
                <br />
                脉冲定位源：7 号塔台地下防空洞 134.40 / 144.40 MHz
              </div>
              <div className="text-[10px] text-[#fde047]">
                CORRIDOR LOCK PROTOCOL ACTIVE // DO NOT UNLATCH DOOR
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-white/90 shadow-[0_0_28px_#fff] flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-black" />
              </div>
              <div className="text-sm font-bold tracking-widest leading-relaxed">
                刚才只是雷达误报，没有危险。
                <br />
                <span className="text-[#38ff7a]">我们已经在后山路灯下等您了。</span>
                <br />
                推开窗看看天上吧，今晚没有云。
              </div>
              <div className="text-[10px] text-red-400/80 border border-red-500/40 bg-red-950/30 px-2.5 py-1 inline-block">
                SIGNAL HIJACK // RF OVERRIDE ACTIVE
              </div>
            </div>
          )}
        </div>
      )}

      {/* 00:01:14 Partial Tape Corruption Tear Overlay + Paused Red-Line Secret Plot */}
      {inCorruptWindow && !isPaused && (
        <div className="absolute inset-0 z-20 pointer-events-none bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.65)_0_3px,rgba(220,38,38,0.45)_3px_7px,transparent_7px_16px)] mix-blend-screen animate-pulse flex items-center justify-center">
          <div className="bg-black/85 px-3 py-1 border border-red-500 text-xs font-bold text-red-400">
            00:01:14 // TAPE CREASE · SYNC TEAR
          </div>
        </div>
      )}

      {/* Paused Secret Redline Blueprint revealed cleanly when CHROMA is lowered! */}
      {showPausedRedlinePlot && (
        <div className="absolute inset-0 z-30 bg-[#0b0608]/95 pt-4 pb-8 px-5 flex flex-col justify-between border-2 border-red-600/80">
          <div className="pr-24 flex justify-between text-[10px] text-red-400 border-b border-red-500/40 pb-1">
            <span>STILL 00:01:14 // ARCHIVAL REDLINE LAYER</span>
            <span>{isChromaClean ? 'CHROMA: CLEAN' : 'CHROMA BLEED // OVERLOAD'}</span>
          </div>

          <div
            className="my-auto p-4 border border-red-500/70 bg-black/70 space-y-2 transition-all duration-200"
            style={{
              filter: isChromaClean ? 'none' : 'blur(2.5px) contrast(1.8)',
              textShadow: isChromaClean ? 'none' : '5px 0 #ff00ff, -5px 0 #00ffff',
            }}
          >
            <div className="text-xs font-bold text-red-400 tracking-wider">
              【工程红线底图 // 7 号塔台地下防空洞 -18.4M】
            </div>
            <div className="grid grid-cols-2 gap-3 text-[11px] text-red-200">
              <div className="border border-red-700/50 p-2">
                <div>地下井深：-18.4 米</div>
                <div>主载波：134.40 MHz</div>
                <div>遥测心跳：144.40 MHz</div>
              </div>
              <div className="border border-red-700/50 p-2">
                <div>值班工号：0714 (林)</div>
                <div>电文偏移：SHIFT = +3</div>
                <div>备注：勿从外部开门</div>
              </div>
            </div>
            {!isChromaClean && (
              <div className="text-[10px] text-amber-300 font-bold">
                * CHROMA INTERFERENCE — 彩色副载波串扰遮蔽
              </div>
            )}
          </div>

          <div className="mr-16 text-[10px] text-emerald-400">
            {isChromaClean ? '✓ CHROMA FILTER CLEAN // COORDINATES EXTRACTED' : 'AWAITING CHROMA ATTENUATION'}
          </div>
        </div>
      )}
    </div>
  );
};

export default TapeWeatherEAS;
