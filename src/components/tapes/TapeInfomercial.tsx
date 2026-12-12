import React, { useEffect, useState } from 'react';
import { soundEngine } from '../../utils/audioEngine';
import { useBureau } from '../../context/BureauContext';

interface TapeInfomercialProps {
  isPaused: boolean;
  tracking: number;
}

type Phase = 'offer' | 'wait' | 'more' | 'double' | 'corrupted' | 'order';

export const TapeInfomercial: React.FC<TapeInfomercialProps> = ({ isPaused, tracking }) => {
  const { markDiscovery } = useBureau();
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (isPaused) return;
    const interval = window.setInterval(() => {
      setElapsedMs((prev) => (prev + 200) % 24000);
    }, 200);
    return () => clearInterval(interval);
  }, [isPaused]);

  const phase: Phase =
    elapsedMs < 3200
      ? 'offer'
      : elapsedMs < 5400
      ? 'wait'
      : elapsedMs < 8600
      ? 'more'
      : elapsedMs < 11800
      ? 'double'
      : elapsedMs < 18800
      ? 'corrupted'
      : 'order';

  const trackingReveal = tracking >= 7.5;
  const isAnomalous = phase === 'corrupted' || trackingReveal;

  useEffect(() => {
    if (trackingReveal) {
      markDiscovery('unlockedTrackingSecret', true);
    }
  }, [trackingReveal, markDiscovery]);

  useEffect(() => {
    if (phase === 'corrupted' && !isPaused) {
      soundEngine.playStaticBurst(0.28);
    }
  }, [phase, isPaused]);

  const phoneDisplay = isAnomalous ? '1800-0244 (别回头)' : '1800-4966';

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-sans bg-black text-[#f5ecd2]">
      {/* Authentic 1994 VHS Kitchen Knives Photograph */}
      <img
        src="images/ch04-knives.jpg"
        alt="1994 金匠精钢厨刀"
        className={`absolute inset-0 w-full h-full object-cover transition-all duration-500 ${
          isAnomalous
            ? 'brightness-55 contrast-150 saturate-50'
            : 'brightness-90 contrast-110 saturate-90'
        }`}
      />

      {/* Dark edge vignette + subtle crimson intrusion wash during anomaly */}
      <div
        className={`absolute inset-0 transition-colors duration-500 ${
          isAnomalous
            ? 'bg-gradient-to-r from-[#2e0208]/90 via-[#180104]/55 to-black/75'
            : 'bg-gradient-to-r from-black/80 via-black/35 to-black/35'
        }`}
      />

      {phase !== 'order' ? (
        <div className="relative z-10 w-full h-full pt-4 pb-8 px-5 flex flex-col justify-between">
          {/* Top-left Kicker (leaves top-right clear for PLAY ▶ SP OSD) */}
          <div className="pr-24 space-y-1.5">
            {isAnomalous ? (
              <div className="inline-block font-mono-tech text-[11px] font-bold text-[#ff4d6d] bg-black/80 px-2 py-0.5 border border-[#ff4d6d]/60 animate-pulse">
                {trackingReveal
                  ? '[TAPE SUB-LAYER // H-SYNC COMPENSATED]'
                  : '[CARRIER INTRUSION DETECTED]'}
              </div>
            ) : (
              <div className="text-base sm:text-xl font-black tracking-wide text-[#f6db7a] drop-shadow-[2px_2px_0_#000]">
                ★ 1994 金匠牌高碳钢厨刀三件套
              </div>
            )}

            {/* Classic Left Brand Stack matching reference screenshot */}
            <div className="pt-2 space-y-0.5">
              <div className="text-2xl sm:text-3xl font-black text-[#f3d164] tracking-wider drop-shadow-[2px_2px_0_#000]">
                {isAnomalous ? '别看反光' : '金匠精钢'}
              </div>
              <div className="font-mono-tech text-xs sm:text-sm font-bold tracking-[0.18em] text-[#e2e8f0] drop-shadow-[1px_1px_0_#000]">
                {isAnomalous ? 'IT IS IN THE KITCHEN' : 'STAINLESS'}
              </div>
              <div className="font-mono-tech text-xs sm:text-sm font-bold tracking-[0.18em] text-[#e2e8f0] drop-shadow-[1px_1px_0_#000]">
                {isAnomalous ? '02:44 // 1994' : '1994'}
              </div>
            </div>
          </div>

          {/* Lower-left Pricing & Phone Stack matching reference screenshot */}
          <div className="pr-16 space-y-1">
            <div className="text-sm sm:text-lg font-extrabold text-[#f7e7b4] drop-shadow-[2px_2px_0_#000]">
              {isAnomalous
                ? '不要应答门外敲门声 · 试拨内线'
                : phase === 'offer'
                ? '原装进口高碳精钢锻造！'
                : phase === 'wait'
                ? '且慢！再送五把'
                : phase === 'more'
                ? '加赠五把牛排刀不加价！'
                : '现在拨打立即双倍发货！'}
            </div>

            <div className="text-xl sm:text-2xl font-black tracking-wide drop-shadow-[2px_2px_0_#000]">
              {isAnomalous ? (
                <span className="text-[#ff3b5c] font-mono-tech">代价：你的门锁钥匙</span>
              ) : (
                <span>
                  惊爆价仅需 <span className="text-[#ffe066] text-2xl sm:text-3xl">¥198</span> 元
                </span>
              )}
            </div>

            <div className="text-sm sm:text-lg font-black tracking-wide drop-shadow-[2px_2px_0_#000] font-mono-tech">
              <span className="text-[#f5ecd2]">
                {isAnomalous ? '异常内线：' : '全国订购热线：'}
              </span>
              <span className={isAnomalous ? 'text-[#ff3b5c]' : 'text-[#ffe066]'}>
                {phoneDisplay}
              </span>
            </div>

            {trackingReveal && (
              <div className="inline-block text-[10px] font-mono-tech bg-black/80 text-amber-300 px-2 py-0.5 border border-amber-400/50 tracking-widest">
                SUB-CODE // SHIFT = +3 · EXT 1800-0244
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="relative z-10 w-full h-full pt-6 pb-8 px-6 bg-black/85 flex flex-col justify-between text-center">
          <div className="pr-20 flex justify-between text-[10px] font-mono-tech text-slate-300 border-b border-white/20 pb-1">
            <span>货到付款</span>
            <span>邮政汇款</span>
            <span>全市配送</span>
          </div>
          <div className="my-auto space-y-2">
            <div className="text-sm text-[#ffe066] font-bold">金匠精钢厨刀组 · 1994 秋季特供</div>
            <div className="text-2xl font-black text-white font-mono-tech">1800-4966</div>
            <div className="text-xs text-slate-300 font-mono-tech">
              邮政信箱：东屿县邮局 16 号信箱（如遇凌晨重播请立即关闭电视）
            </div>
          </div>
          <div className="text-[10px] font-mono-tech text-slate-400">
            东屿有线四台深夜垫播带 · 存档号 TAPE #01-A
          </div>
        </div>
      )}
    </div>
  );
};

export default TapeInfomercial;
