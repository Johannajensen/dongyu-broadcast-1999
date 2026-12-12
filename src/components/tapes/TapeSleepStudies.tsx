import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../utils/audioEngine';
import { useBureau } from '../../context/BureauContext';

interface TapeSleepStudiesProps {
  isPaused: boolean;
  externalAnswerSignal: { round: number; isAnomaly: boolean } | null;
  noiseLevel: number;
  onForceNoiseReset: () => void;
  onVuSpike: (spiking: boolean) => void;
}

const QUESTIONS = [
  '请判断受试者当前情绪是否平稳？',
  '该面孔是否属于人类正常解剖结构？',
  '检测到监看员视线偏移。你认识这张脸吗？',
];

export const TapeSleepStudies: React.FC<TapeSleepStudiesProps> = ({
  isPaused,
  externalAnswerSignal,
  noiseLevel,
  onForceNoiseReset,
  onVuSpike,
}) => {
  const { markDiscovery, triggerSubliminalFlash, triggerSystemAlert } = useBureau();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceImgRef = useRef<HTMLImageElement | null>(null);

  const [roundIdx, setRoundIdx] = useState(0); // 0, 1, 2
  const [complete, setComplete] = useState(false);
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [blackoutClick, setBlackoutClick] = useState(false);
  const [noiseBlockedWarn, setNoiseBlockedWarn] = useState(false);
  const [timerPct, setTimerPct] = useState(100);
  const [imgLoaded, setImgLoaded] = useState(false);

  // Preload 1991 archival ID photo
  useEffect(() => {
    const img = new Image();
    img.src = 'images/ch17-subject-0714.jpg';
    img.onload = () => {
      sourceImgRef.current = img;
      setImgLoaded(true);
    };
  }, []);

  // Silent countdown bar per round (advances automatically if user hesitates too long)
  useEffect(() => {
    if (isPaused || complete || blackoutClick) return;
    const t = window.setInterval(() => {
      setTimerPct((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1.2;
      });
    }, 180);
    return () => clearInterval(t);
  }, [isPaused, complete, blackoutClick]);

  // Round 3 VU meter slams into red zone + infrasound dread even in apparent silence
  useEffect(() => {
    const activeRound3 = !complete && roundIdx === 2 && !blackoutClick && !isPaused;
    onVuSpike(activeRound3);
    soundEngine.setInfrasoundDread(activeRound3);
    return () => {
      onVuSpike(false);
      soundEngine.setInfrasoundDread(false);
    };
  }, [roundIdx, complete, blackoutClick, isPaused, onVuSpike]);

  // Reverse override: if user cranks up NOISE knob (>= 4.5) to hide the face, pull it back to 0!
  useEffect(() => {
    if (complete || noiseLevel < 4.5) return;
    const warnTimer = window.setTimeout(() => {
      setNoiseBlockedWarn(true);
      soundEngine.playClick(980);
      onForceNoiseReset();
      window.setTimeout(() => setNoiseBlockedWarn(false), 2600);
    }, 1500);
    return () => clearTimeout(warnTimer);
  }, [noiseLevel, complete, onForceNoiseReset]);

  // Draw & liquefy real portrait photo on HTML5 Canvas
  useEffect(() => {
    if (!imgLoaded || !sourceImgRef.current || complete || blackoutClick) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = (canvas.width = 210);
    const h = (canvas.height = 175);

    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const oCtx = offscreen.getContext('2d');
    if (!oCtx) return;

    let animId = 0;

    const renderFrame = () => {
      oCtx.clearRect(0, 0, w, h);
      oCtx.save();

      // Round 3 zooms closer toward camera
      if (roundIdx === 2) {
        oCtx.translate(w / 2, h / 2);
        oCtx.scale(1.24, 1.24);
        oCtx.translate(-w / 2, -h / 2);
      }

      oCtx.filter =
        roundIdx === 0
          ? 'grayscale(1) contrast(1.15) blur(1.0px)'
          : roundIdx === 1
          ? 'grayscale(1) contrast(1.38) blur(0.6px)'
          : 'grayscale(1) contrast(1.65) brightness(0.92)';

      oCtx.drawImage(sourceImgRef.current!, 0, 0, w, h);
      oCtx.restore();

      const src = oCtx.getImageData(0, 0, w, h);
      const dst = ctx.createImageData(w, h);
      const sData = src.data;
      const dData = dst.data;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let sx = x;
          let sy = y;

          // Round 2 & 3 subtle pixel liquefaction: widen eye spacing & pull mouth corners upward
          if (roundIdx >= 1) {
            // Eye region warp (around y=66, x=84..126)
            const dyEye = y - 66;
            if (Math.abs(dyEye) < 22) {
              const factor = Math.cos((dyEye / 22) * (Math.PI / 2));
              const dxCenter = x - w / 2;
              if (Math.abs(dxCenter) < 48) {
                sx = x - Math.sign(dxCenter) * factor * (roundIdx === 2 ? 4.5 : 3.2);
              }
            }
            // Mouth corner eerie upward curl (around y=108)
            const dyMouth = y - 108;
            const dxMouth = Math.abs(x - w / 2);
            if (Math.abs(dyMouth) < 15 && dxMouth > 8 && dxMouth < 26) {
              sy = y + Math.cos((dyMouth / 15) * (Math.PI / 2)) * 3.2;
            }
          }

          const ix = Math.min(w - 1, Math.max(0, Math.round(sx)));
          const iy = Math.min(h - 1, Math.max(0, Math.round(sy)));
          const si = (iy * w + ix) * 4;
          const di = (y * w + x) * 4;

          // Subtle grain
          const grain = (Math.random() - 0.5) * 18;
          let lum = Math.min(255, Math.max(0, sData[si] + grain));

          // Round 3: Replace both eye regions with pure swirling pitch-black static voids!
          if (roundIdx === 2) {
            const leftEyeDist = Math.hypot((x - 84) * 0.9, (y - 68) * 1.15);
            const rightEyeDist = Math.hypot((x - 126) * 0.9, (y - 68) * 1.15);
            if (leftEyeDist < 12 || rightEyeDist < 12) {
              lum = Math.random() > 0.85 ? 160 : 4;
            }
          }

          // Cold hospital green-tinted monochrome output
          dData[di] = lum * 0.88;
          dData[di + 1] = lum;
          dData[di + 2] = lum * 0.92;
          dData[di + 3] = 255;
        }
      }

      ctx.putImageData(dst, 0, 0);

      if (roundIdx === 2 && !isPaused) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();
    return () => cancelAnimationFrame(animId);
  }, [imgLoaded, roundIdx, complete, blackoutClick, isPaused]);

  const submitJudgment = (isAnomaly: boolean) => {
    if (isPaused || complete || blackoutClick) return;
    const nextFlagged = flaggedCount + (isAnomaly ? 1 : 0);
    setFlaggedCount(nextFlagged);
    setTimerPct(100);

    if (roundIdx === 0) {
      soundEngine.playStaticBurst(0.14);
      setRoundIdx(1);
    } else if (roundIdx === 1) {
      // 1 full second blackout + mechanical click before Round 3!
      setBlackoutClick(true);
      soundEngine.playClick(980);
      window.setTimeout(() => {
        soundEngine.playClick(950);
        setBlackoutClick(false);
        setRoundIdx(2);
      }, 1000);
    } else {
      setComplete(true);
      markDiscovery('sleepFacesFlagged', nextFlagged);
      markDiscovery('sleepTestDone', true);
      triggerSubliminalFlash('他是林致远');
      window.setTimeout(() => {
        triggerSystemAlert({
          title: 'DY-MONITOR.EXE — 认知测试异常告警',
          message:
            '第 3 轮校准样本（SUBJECT #0714）已被确认存在不可逆畸变。系统检测到您的浏览窗口附近有信号溢出，请立刻前往「心理核查」提交自检。',
          confirmLabel: '我没有回头',
          altLabel: '忽略告警',
        });
      }, 280);
    }
  };

  useEffect(() => {
    if (externalAnswerSignal && !complete && !blackoutClick) {
      submitJudgment(externalAnswerSignal.isAnomaly);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAnswerSignal]);

  const restartTest = () => {
    soundEngine.playClick(740);
    setRoundIdx(0);
    setFlaggedCount(0);
    setTimerPct(100);
    setComplete(false);
  };

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-mono-tech bg-[#08100d] text-[#d7e6de] pt-3.5 pb-8 px-4 flex flex-col justify-between">
      {/* Calibration Corner Crosshairs */}
      <span className="absolute top-2.5 left-2.5 text-white/35 text-xs pointer-events-none">+</span>
      <span className="absolute bottom-7 left-2.5 text-white/35 text-xs pointer-events-none">+</span>

      {/* Top Clinical Header */}
      <div className="pr-24 flex justify-between items-center text-[10px] border-b border-emerald-400/20 pb-1">
        <span className="text-emerald-300 font-bold">SUBJECT #0714 // 认知校准测试</span>
        <span className="text-white/60">第 {complete ? 3 : roundIdx + 1}/3 轮</span>
      </div>

      {/* 1s Pure Blackout Interlude before Round 3 */}
      {blackoutClick ? (
        <div className="absolute inset-0 bg-black z-30 flex items-center justify-center">
          <span className="text-[10px] text-white/25 tracking-widest">[CALIBRATING...]</span>
        </div>
      ) : complete ? (
        <div className="my-auto p-4 bg-[#170307] border border-red-500 text-center space-y-2 animate-alert-flash">
          <div className="text-xs sm:text-sm font-black text-[#ff4d6d]">
            SUBJECT #0714 即为昨夜失联值班员林致远。请勿再看门口。
          </div>
          <p className="text-[11px] text-white/85 leading-relaxed">
            您的校准记录（标记 {flaggedCount} 处异常）已同步写入「心理核查」终端。
          </p>
          <button
            onClick={restartTest}
            className="px-3 py-1 bg-white/10 hover:bg-white/20 border border-white/25 text-[10px] cursor-pointer"
          >
            重新加载校准带
          </button>
        </div>
      ) : (
        <div className="my-auto flex flex-col items-center text-center space-y-2">
          {/* High-Contrast Processed Real Portrait Photo Canvas */}
          <div className="relative p-1 bg-black border border-white/25 shadow-xl">
            <canvas ref={canvasRef} className="w-[210px] h-[175px] block bg-black" />
            <div className="absolute top-1.5 left-2 text-[8px] text-white/60">REC 1991</div>
            {roundIdx === 2 && (
              <div className="absolute bottom-1.5 right-2 text-[9px] text-red-400 font-bold animate-pulse">
                VU OVERLOAD
              </div>
            )}
          </div>

          {/* Silent Countdown Bar */}
          <div className="w-[218px] h-1 bg-black border border-white/15 overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                roundIdx === 2 ? 'bg-red-500' : 'bg-emerald-400/75'
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>

          {/* Mechanical Question Subtitle */}
          <div
            className={`text-xs font-bold leading-snug max-w-sm ${
              roundIdx === 2 ? 'text-red-400 tracking-wide' : 'text-[#e5efe9]'
            }`}
          >
            {QUESTIONS[roundIdx]}
          </div>

          {/* Minimalist 1990s Instructional Choices */}
          <div className="flex gap-3 pt-0.5">
            <button
              onClick={() => submitJudgment(false)}
              className="px-4 py-1 bg-white/10 hover:bg-white/20 border border-white/30 text-[11px] cursor-pointer"
            >
              [正常]
            </button>
            <button
              onClick={() => submitJudgment(true)}
              className="px-4 py-1 bg-red-950/75 hover:bg-red-900 border border-red-500/60 text-red-200 text-[11px] cursor-pointer"
            >
              [异常]
            </button>
          </div>
        </div>
      )}

      {/* Noise-Override Rejection Warning */}
      {noiseBlockedWarn && (
        <div className="absolute inset-0 z-30 bg-black/80 flex items-center justify-center pointer-events-none">
          <div className="px-4 py-2 bg-red-950 border-2 border-red-500 text-red-200 text-xs font-bold tracking-widest">
            校准期间禁止遮蔽目标
          </div>
        </div>
      )}

      <div className="pr-16 flex justify-between text-[9px] text-white/45 border-t border-white/10 pt-1">
        <span>档案：SUBJECT #0714</span>
        <span>禁止调高 NOISE 遮蔽面部</span>
      </div>
    </div>
  );
};

export default TapeSleepStudies;
