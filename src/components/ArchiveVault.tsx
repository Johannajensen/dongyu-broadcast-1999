import React, { useState, useCallback, useEffect } from 'react';
import {
  Disc,
  Play,
  Pause,
  FileText,
  Eye,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import { ARCHIVE_TAPES, type TapeRecord } from '../data/bureauData';
import { useBureau } from '../context/BureauContext';
import { soundEngine } from '../utils/audioEngine';
import CrtSvgFilter from './CrtSvgFilter';
import { RotaryKnob, AnalogVuMeter } from './HardwareControls';
import TapeInfomercial from './tapes/TapeInfomercial';
import TapeWeatherEAS from './tapes/TapeWeatherEAS';
import TapeSleepStudies from './tapes/TapeSleepStudies';

export const ArchiveVault: React.FC = () => {
  const {
    discoveries,
    currentVaultTape,
    setCurrentVaultTape,
    markDiscovery,
    triggerSubliminalFlash,
    triggerSystemAlert,
  } = useBureau();

  const [isPaused, setIsPaused] = useState(false);
  const [tracking, setTracking] = useState(5.0);
  const [noiseLevel, setNoiseLevel] = useState(3.5);
  const [colorDrift, setColorDrift] = useState(2.0);
  const [tapeTimeSec, setTapeTimeSec] = useState(405);

  // Per-tape auxiliary interaction state inside the Archive VCR Player
  const [dialInput, setDialInput] = useState('');
  const [phoneResult, setPhoneResult] = useState<string | null>(null);
  const [holdingLock, setHoldingLock] = useState(false);
  const [ch09InGlitch, setCh09InGlitch] = useState(false);
  const [sleepSignal, setSleepSignal] = useState<{ round: number; isAnomaly: boolean } | null>(null);
  const [sleepClickCounter, setSleepClickCounter] = useState(0);
  const [vuSpike, setVuSpike] = useState(false);
  const [isSwitchingTape, setIsSwitchingTape] = useState(false);

  const selectVaultTape = (tapeId: TapeRecord['id']) => {
    if (tapeId === currentVaultTape) return;
    soundEngine.playRelaySwitch();
    setIsSwitchingTape(true);
    setIsPaused(false);
    setCurrentVaultTape(tapeId);
    window.setTimeout(() => setIsSwitchingTape(false), 520);
  };

  useEffect(() => {
    soundEngine.setCrtActive(true);
    return () => {
      soundEngine.setCrtActive(false);
      soundEngine.stopEasTone();
      soundEngine.setInfrasoundDread(false);
    };
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const t = window.setInterval(() => setTapeTimeSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isPaused]);

  const handleForceNoiseReset = useCallback(() => {
    const stepDown = window.setInterval(() => {
      setNoiseLevel((prev) => {
        if (prev <= 0.5) {
          clearInterval(stepDown);
          return 0.0;
        }
        return Number((prev - 0.5).toFixed(1));
      });
    }, 140);
  }, []);

  const selectedTape: TapeRecord =
    ARCHIVE_TAPES.find((t) => t.id === currentVaultTape) || ARCHIVE_TAPES[0];

  const isSecretUnlocked = (key: TapeRecord['unlockKey']) => {
    switch (key) {
      case 'tracking':
        return discoveries.unlockedTrackingSecret || discoveries.dialedSecretPhone;
      case 'weather':
        return discoveries.resistedWeatherHijack;
      case 'sleep':
        return discoveries.sleepTestDone;
      default:
        return false;
    }
  };

  const activeRevealed = isSecretUnlocked(selectedTape.unlockKey);

  const pressDigit = (digit: string) => {
    soundEngine.playDtmf(digit);
    setDialInput((prev) => (prev.length < 10 ? prev + digit : prev));
  };

  const executeDial = () => {
    const cleaned = dialInput.replace(/\D/g, '');
    if (cleaned === '18000244' || cleaned === '0244') {
      const firstTime = !discoveries.dialedSecretPhone;
      soundEngine.playEerieToneSequence(true);
      markDiscovery('dialedSecretPhone', true);
      setPhoneResult('【接通异常回响】听筒传出潮湿防空洞回声：“别关掉电视，偏移密钥 +3……”');
      if (firstTime) {
        triggerSubliminalFlash('别回头');
        window.setTimeout(() => {
          triggerSystemAlert({
            title: 'AUDIO-HOST.DLL — 非法内线回拨警告',
            message: '检测到档案室向未分配内线 1800-0244 发起回拨，对方已记录当前时间（02:44）。',
            confirmLabel: '挂断监听',
            altLabel: '我听见了',
          });
        }, 320);
      }
    } else if (cleaned === '18004966' || cleaned === '4966') {
      soundEngine.playEerieToneSequence(false);
      markDiscovery('dialedNormalPhone', true);
      setPhoneResult('【标准录音】“1994 金匠厨刀热线已注销。”');
    } else {
      soundEngine.playEerieToneSequence(false);
      setPhoneResult('【忙音 · 无法接通】该号段未接入局内公开交换机。');
    }
  };

  const formatTimecode = (total: number) => {
    const m = Math.floor(total / 60).toString().padStart(2, '0');
    const s = (total % 60).toString().padStart(2, '0');
    return `00:${m}:${s}`;
  };

  const vuActivity = vuSpike
    ? 1.0
    : currentVaultTape === 'ch-09'
    ? 0.78
    : tracking >= 7.5
    ? 0.72
    : 0.42;

  return (
    <div className="space-y-3">
      <CrtSvgFilter tracking={tracking} colorDrift={colorDrift} noiseLevel={noiseLevel} />

      {/* Vault Header */}
      <div className="rack-module p-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono-tech text-amber-400 font-bold">
            东屿局磁带档案馆 · 历史涉事 VHS 录像带专用复放室（1991—1997）
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-100 mt-0.5">
            公开磁带案卷库与档案室台式放像机
          </h2>
        </div>
        <div className="text-xs text-slate-400 max-w-md">
          1991–1997 年收缴涉事磁带原件专架。调入台式放像机即可按原始制式复放。
        </div>
      </div>

      {/* Archival Catalog Selector Table (3 Historical Tapes) */}
      <div className="rack-module overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="font-mono-tech text-[11px] bg-[#13171b] text-slate-300 border-b border-[#2c343c]">
              <th className="py-2.5 px-3">档案编号</th>
              <th className="py-2.5 px-3">原播频道</th>
              <th className="py-2.5 px-3">历史磁带名称</th>
              <th className="py-2.5 px-3">录制年份</th>
              <th className="py-2.5 px-3">状态等级</th>
              <th className="py-2.5 px-3">核查进度</th>
              <th className="py-2.5 px-3 text-right">装带状态</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#252c33]">
            {ARCHIVE_TAPES.map((tape) => {
              const isSelected = tape.id === currentVaultTape;
              const revealed = isSecretUnlocked(tape.unlockKey);

              return (
                <tr
                  key={tape.id}
                  onClick={() => selectVaultTape(tape.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#212830]' : 'hover:bg-[#191f25]'
                  }`}
                >
                  <td className="py-3 px-3 font-mono-tech font-bold text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <Disc className={`w-3.5 h-3.5 ${isSelected ? 'text-red-400 animate-spin' : 'text-slate-400'}`} style={{ animationDuration: '5s' }} />
                      {tape.code}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono-tech font-bold text-amber-300">{tape.channel}</td>
                  <td className="py-3 px-3 font-bold text-slate-100">{tape.title}</td>
                  <td className="py-3 px-3 font-mono-tech text-slate-400">{tape.year}</td>
                  <td className="py-3 px-3">
                    <span className="px-1.5 py-0.5 text-[10px] font-mono-tech border bg-red-950/35 text-red-400 border-red-600/40 font-bold">
                      {tape.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono-tech text-[11px]">
                    {revealed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        暗线已揭密
                      </span>
                    ) : (
                      <span className="text-slate-500">[涂黑待查]</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tech text-[11px]">
                    {isSelected ? (
                      <span className="px-2 py-0.5 bg-red-800 text-white font-bold">● 放像机播放中</span>
                    ) : (
                      <span className="text-slate-400">点击装带</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Main Archive Playback Desk: Left Desktop VCR Monitor (7 cols) + Right Dossier & Aux Controls (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Archive VCR Playback Monitor */}
        <div className="lg:col-span-7 rack-module p-3 sm:p-4 flex flex-col justify-between gap-3">
          <div className="rack-recessed p-2.5 sm:p-3.5 rounded-xs">
            <div className="flex justify-between items-center text-[10px] font-mono-tech text-slate-400 pb-1.5 mb-2 border-b border-white/10">
              <span className="font-bold tracking-widest text-slate-200">
                ARCHIVE VCR DECK // {selectedTape.code} ({selectedTape.year})
              </span>
              <span className="text-[9px] text-amber-300">历史涉事录像带回放</span>
            </div>

            <div className="relative w-full aspect-[4/3] bg-black rounded-lg overflow-hidden border-2 border-[#080a0c] shadow-inner crt-tube-clip">
              {/* Blurred / chromatic-shifted analog video layer only */}
              <div
                className={`absolute inset-0 will-change-transform ${isSwitchingTape ? 'animate-crt-vroll' : ''}`}
                style={{
                  filter: `url(#dy-vhs-filter) blur(${Math.max(0, (noiseLevel - 3) * 0.45 + (colorDrift - 2) * 0.16).toFixed(2)}px) saturate(${(1.1 + colorDrift * 0.08).toFixed(2)}) contrast(${(1 + noiseLevel * 0.04).toFixed(2)})`,
                }}
              >
                {currentVaultTape === 'ch-04' && (
                  <TapeInfomercial isPaused={isPaused} tracking={tracking} />
                )}
                {currentVaultTape === 'ch-09' && (
                  <TapeWeatherEAS
                    isPaused={isPaused}
                    holdingLock={holdingLock}
                    colorDrift={colorDrift}
                    onGlitchStateChange={setCh09InGlitch}
                  />
                )}
                {currentVaultTape === 'ch-17' && (
                  <TapeSleepStudies
                    isPaused={isPaused}
                    externalAnswerSignal={sleepSignal}
                    noiseLevel={noiseLevel}
                    onForceNoiseReset={handleForceNoiseReset}
                    onVuSpike={setVuSpike}
                  />
                )}
              </div>

              {isSwitchingTape && (
                <div className="vhs-grain absolute inset-0 z-15 pointer-events-none bg-black/45 opacity-95" />
              )}

              {/* Crisp hardware-injected VCR OSD character layer (unaffected by tape blur/chroma) */}
              <div className="absolute top-3.5 right-4 z-20 pointer-events-none vcr-osd text-right leading-tight">
                <div className="text-xs sm:text-sm font-bold">{isPaused ? 'PAUSE ⏸' : 'PLAY ▶'}</div>
                <div className="text-[11px] font-bold">SP</div>
                <div className="text-xs sm:text-sm font-bold">
                  {currentVaultTape === 'ch-09' && ch09InGlitch ? '00:01:14' : formatTimecode(tapeTimeSec)}
                </div>
              </div>
              <div className="absolute bottom-7 right-4 z-20 pointer-events-none vcr-osd text-xs sm:text-sm font-bold">
                {selectedTape.channel}
              </div>

              {isPaused && !(currentVaultTape === 'ch-09' && ch09InGlitch) && (
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-7 z-20 pointer-events-none bg-white/25 border-y border-white/50 flex items-center justify-center font-mono-tech text-[10px] tracking-widest text-white">
                  [磁头静帧锁定 // STILL FRAME]
                </div>
              )}

              <div className="vhs-grain absolute inset-0 z-10 pointer-events-none" style={{ opacity: 0.08 + noiseLevel * 0.03 }} />
              <div className="vhs-chroma absolute inset-0 z-10 pointer-events-none" style={{ opacity: 0.06 + colorDrift * 0.025 }} />
              <div className="vhs-tracking-bar absolute inset-x-0 h-4 z-10 pointer-events-none" style={{ opacity: Math.abs(tracking - 5) > 1.2 ? 0.95 : 0.16 }} />
              <div className="vhs-head-noise absolute inset-x-0 bottom-0 h-6 z-10 pointer-events-none" />
              <div className="crt-scanlines absolute inset-0 z-20 pointer-events-none" />
              <div className="crt-glass-reflection absolute inset-0 z-20 pointer-events-none" />
            </div>
          </div>

          {/* Lower VCR Controls */}
          <div className="rack-recessed p-3 rounded-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <RotaryKnob
                label="循迹"
                sublabel="TRACKING"
                value={tracking}
                min={0}
                max={10}
                step={0.5}
                accentColor={tracking >= 7.5 ? '#ef4444' : '#f59e0b'}
                displayFormat={(v) => `+${v.toFixed(1)}`}
                onChange={setTracking}
              />
              <RotaryKnob
                label="噪点"
                sublabel="NOISE"
                value={noiseLevel}
                min={0}
                max={10}
                step={0.5}
                accentColor="#94a3b8"
                onChange={setNoiseLevel}
              />
              <RotaryKnob
                label="色偏"
                sublabel="CHROMA"
                value={colorDrift}
                min={0}
                max={10}
                step={0.5}
                accentColor={currentVaultTape === 'ch-09' && colorDrift <= 1.5 ? '#22c55e' : '#38bdf8'}
                onChange={setColorDrift}
              />
            </div>

            <div className="flex items-center gap-3 font-mono-tech">
              <div className="flex flex-col items-center gap-1">
                <span className="text-[9px] text-slate-400">静帧 PAUSE</span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick(640);
                    setIsPaused((p) => !p);
                  }}
                  className={`w-10 h-11 hardware-btn rounded-xs flex items-center justify-center cursor-pointer ${
                    isPaused ? 'border-amber-400 text-amber-300' : 'text-slate-200'
                  }`}
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              </div>
              <AnalogVuMeter isPowerOn={true} isPaused={isPaused} activityLevel={vuActivity} />
            </div>
          </div>
        </div>

        {/* Right: Tape Dossier + Per-Tape Verification Instrument */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          {/* Auxiliary Instrument for Current Tape */}
          <section className="rack-module p-3.5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold text-slate-100">
                磁带随带检定器 · <span className="text-amber-300">{selectedTape.channel}</span>
              </span>
            </div>

            {currentVaultTape === 'ch-04' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-12 gap-2.5 items-stretch">
                  <div className="col-span-5 rack-recessed p-1.5 grid grid-cols-3 gap-1 font-mono-tech">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => pressDigit(d)}
                        className="hardware-btn py-1.5 text-xs font-bold text-slate-200 rounded-xs cursor-pointer"
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                  <div className="col-span-7 flex flex-col justify-between gap-2">
                    <div className="vfd-screen p-2 font-mono-tech">
                      <div className="text-[9px] text-amber-500/80">输入内线号：</div>
                      <div className="flex items-center gap-1 text-sm font-bold">
                        <span>[</span>
                        <input
                          type="text"
                          value={dialInput}
                          onChange={(e) => setDialInput(e.target.value)}
                          placeholder="        "
                          className="w-full bg-transparent text-amber-300 outline-none text-center"
                        />
                        <span>]</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button type="button" onClick={executeDial} className="hardware-btn py-1.5 text-xs font-bold text-slate-100 cursor-pointer">
                        发起试拨
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDialInput('');
                          setPhoneResult(null);
                        }}
                        className="hardware-btn py-1.5 text-xs text-slate-300 cursor-pointer"
                      >
                        挂断
                      </button>
                    </div>
                  </div>
                </div>
                {phoneResult && (
                  <div className="p-2 rack-recessed text-[11px] font-mono-tech text-red-300">
                    {phoneResult}
                  </div>
                )}
              </div>
            )}

            {currentVaultTape === 'ch-09' && (
              <div className="space-y-2.5">
                <div className="vfd-screen p-2.5 font-mono-tech text-xs flex justify-between">
                  <span className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>损毁帧 / 民防</span>
                  </span>
                  <span className={discoveries.resistedWeatherHijack ? 'text-emerald-400' : ''}>
                    {discoveries.resistedWeatherHijack ? '已截获红线坐标' : ch09InGlitch ? '！00:01:14 窗口' : '常规播报'}
                  </span>
                </div>
                <button
                  type="button"
                  onMouseDown={() => {
                    soundEngine.playClick(950);
                    setHoldingLock(true);
                  }}
                  onMouseUp={() => setHoldingLock(false)}
                  onMouseLeave={() => setHoldingLock(false)}
                  className={`w-full py-3 border font-mono-tech font-bold text-xs cursor-pointer ${
                    holdingLock
                      ? 'bg-[#123320] text-emerald-300 border-emerald-500'
                      : 'bg-gradient-to-b from-[#991b1b] to-[#5c1010] text-white border-[#ef4444]/60'
                  }`}
                >
                  {holdingLock ? '● 增益锁定中（保持按住）' : '按住不放：民防抗干扰增益锁定'}
                </button>
              </div>
            )}

            {currentVaultTape === 'ch-17' && (
              <div className="space-y-2.5">
                <div className="vfd-screen p-2.5 font-mono-tech text-xs flex justify-between">
                  <span>校准记录：</span>
                  <span>{discoveries.sleepTestDone ? `已完成（${discoveries.sleepFacesFlagged} 处异常）` : '等待三轮判定'}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = sleepClickCounter + 1;
                      setSleepClickCounter(next);
                      setSleepSignal({ round: next, isAnomaly: false });
                    }}
                    className="hardware-btn py-2.5 text-xs font-bold text-slate-100 cursor-pointer"
                  >
                    [正常]
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = sleepClickCounter + 1;
                      setSleepClickCounter(next);
                      setSleepSignal({ round: next, isAnomaly: true });
                    }}
                    className="py-2.5 text-xs font-bold bg-gradient-to-b from-[#991b1b] to-[#5c1010] border border-[#ef4444]/60 text-white cursor-pointer"
                  >
                    [异常]
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Dossier Details & Redacted Reveal */}
          <section className="rack-module p-4 flex-1 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-100 border-b border-white/10 pb-2">
              <FileText className="w-4 h-4 text-amber-400" />
              <span>馆藏卷宗 // {selectedTape.code}</span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedTape.summary}</p>

            <div className={`p-3 border space-y-1.5 ${activeRevealed ? 'bg-emerald-950/25 border-emerald-600/50' : 'rack-recessed'}`}>
              <div className="flex items-center justify-between text-xs font-mono-tech">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-amber-400" />
                  <span>深层核查附注</span>
                </span>
                <span className={activeRevealed ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                  {activeRevealed ? '【已显影】' : '【已涂黑】'}
                </span>
              </div>
              {activeRevealed ? (
                <p className="text-xs text-slate-200 leading-relaxed">{selectedTape.redactedSecret}</p>
              ) : (
                <div className="space-y-1.5">
                  <div className="bg-black text-black select-none px-2 py-0.5 text-xs">████████████████████████████████████</div>
                  <div className="text-[10px] font-mono-tech text-slate-400">{selectedTape.unlockHint}</div>
                </div>
              )}
            </div>

            <div className="rack-recessed p-3 font-mono-tech space-y-1.5 text-[11px]">
              <div className="text-amber-300 font-bold">时间码转录日志</div>
              {selectedTape.logs.map((line, idx) => (
                <div key={idx} className="flex items-start gap-2 text-slate-300">
                  <span className="text-red-400 font-bold">›</span>
                  <span>{line}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

export default ArchiveVault;
