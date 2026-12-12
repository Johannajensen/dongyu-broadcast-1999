import React, { useEffect, useState, useCallback } from 'react';
import {
  Pause,
  Play,
  ChevronUp,
  ChevronDown,
  Lock,
  Radio,
  RotateCcw,
  Sun,
  DoorClosed,
  LightbulbOff,
  Eye,
  Zap,
} from 'lucide-react';
import { LIVE_CHANNELS, type LiveChannelId } from '../data/bureauData';
import { useBureau } from '../context/BureauContext';
import { soundEngine } from '../utils/audioEngine';
import CrtSvgFilter from './CrtSvgFilter';
import { RotaryKnob, AnalogVuMeter } from './HardwareControls';
import Cam01MountainRoad from './cams/Cam01MountainRoad';
import Cam02TowerBase from './cams/Cam02TowerBase';
import Cam03Corridor from './cams/Cam03Corridor';
import Cam04Bunker from './cams/Cam04Bunker';
import TapeStaticGhost from './tapes/TapeStaticGhost';

export const CrtMonitorConsole: React.FC = () => {
  const {
    currentChannel,
    setCurrentChannel,
    discoveries,
    setActiveTab,
    setPeepholeOpen,
    secureDoorAndLights,
  } = useBureau();

  const [isPowerOn, setIsPowerOn] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [tracking, setTracking] = useState(5.0);
  const [noiseLevel, setNoiseLevel] = useState(3.0);
  const [colorDrift, setColorDrift] = useState(1.5);
  const [liveSeconds, setLiveSeconds] = useState(2 * 3600 + 44 * 60 + 5); // 02:44:05 LIVE

  // Heavy coaxial relay switching transition (0.6s sync loss + vertical roll)
  const [relayPhase, setRelayPhase] = useState<'idle' | 'blackout' | 'vroll'>('idle');

  // Channel-specific hardware states
  const [cam01Spotlight, setCam01Spotlight] = useState(false);
  const [cam03VuLevel, setCam03VuLevel] = useState(0.15);
  const [spontaneousVuSpike, setSpontaneousVuSpike] = useState(false);
  const [scannerFreq, setScannerFreq] = useState(96.0);

  useEffect(() => {
    soundEngine.setCrtActive(isPowerOn);
    return () => {
      soundEngine.setCrtActive(false);
      soundEngine.stopCarrierTone();
      soundEngine.setRadioNoiseSuppression(false);
    };
  }, [isPowerOn]);

  useEffect(() => {
    if (!isPowerOn || isPaused) return;
    const t = window.setInterval(() => {
      setLiveSeconds((s) => (s + 1) % 86400);
    }, 1000);
    return () => clearInterval(t);
  }, [isPowerOn, isPaused]);

  // Subtle hardware "disobeying" / self-drift during acute anomaly states:
  // NOISE slowly creeps up on its own, and VU meter occasionally slams red in dead silence
  useEffect(() => {
    if (!isPowerOn || isPaused || discoveries.towerShutdown) return;
    const isVolatile =
      (currentChannel === 'cam-01' && discoveries.cam01Observations >= 4) ||
      (currentChannel === 'cam-03' && discoveries.doorThreatStage >= 2);

    if (!isVolatile) {
      setSpontaneousVuSpike(false);
      return;
    }

    const creepTimer = window.setInterval(() => {
      setNoiseLevel((prev) => (prev < 7.5 ? Number((prev + 0.5).toFixed(1)) : prev));
    }, 3400);

    const vuTimer = window.setInterval(() => {
      setSpontaneousVuSpike(true);
      window.setTimeout(() => setSpontaneousVuSpike(false), 1250);
    }, 5200);

    return () => {
      clearInterval(creepTimer);
      clearInterval(vuTimer);
      setSpontaneousVuSpike(false);
    };
  }, [
    isPowerOn,
    isPaused,
    discoveries.towerShutdown,
    currentChannel,
    discoveries.cam01Observations,
    discoveries.doorThreatStage,
  ]);

  const switchChannelWithRelay = useCallback(
    (target: LiveChannelId) => {
      if (target === currentChannel) return;
      soundEngine.playRelaySwitch();
      setRelayPhase('blackout');
      setCurrentChannel(target);
      window.setTimeout(() => setRelayPhase('vroll'), 190);
      window.setTimeout(() => setRelayPhase('idle'), 740);
    },
    [currentChannel, setCurrentChannel]
  );

  const formatLiveClock = (total: number) => {
    const h = Math.floor(total / 3600).toString().padStart(2, '0');
    const m = Math.floor((total % 3600) / 60).toString().padStart(2, '0');
    const s = (total % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  const availableChannels: LiveChannelId[] = discoveries.oaUnlocked
    ? ['cam-01', 'cam-02', 'cam-03', 'cam-04', 'sig-00']
    : ['cam-01', 'cam-02', 'cam-03', 'sig-00'];

  const cycleChannel = (dir: 1 | -1) => {
    const idx = availableChannels.indexOf(currentChannel);
    const nextIdx = (idx + dir + availableChannels.length) % availableChannels.length;
    switchChannelWithRelay(availableChannels[nextIdx]);
  };

  const togglePower = () => {
    const next = !isPowerOn;
    soundEngine.playPowerToggle(next);
    setIsPowerOn(next);
  };

  const togglePause = () => {
    soundEngine.playClick(640);
    setIsPaused((p) => !p);
  };

  const fineTuneOffset = tracking - 5.0;
  const handleKnob1Change = (val: number) => {
    if (currentChannel === 'sig-00') {
      const diff = Number(((val - tracking) * 0.2).toFixed(2));
      setScannerFreq((f) => Math.min(160, Math.max(88, Number((f + diff).toFixed(2)))));
    }
    setTracking(val);
  };

  const activeMeta = LIVE_CHANNELS.find((c) => c.id === currentChannel) || LIVE_CHANNELS[0];

  const obs = discoveries.towerShutdown ? 0 : discoveries.cam01Observations;
  const cam02Compensated = tracking >= 7.5 || (isPaused && tracking >= 6.5);
  const cam03Threat = !discoveries.towerShutdown && discoveries.doorThreatStage >= 2;
  const cam03Secured = discoveries.doorLocked && discoveries.hallLightsOff;

  // Cold hardware-only OSD strings (rendered cleanly ABOVE video blur/chromatic dispersion)
  const getTopLeftOsd = (): { title: string; status: string; alert?: boolean } | null => {
    if (currentChannel === 'sig-00') return null; // SIG-00 draws its own internal scope header
    if (currentChannel === 'cam-01') {
      if (discoveries.towerShutdown) {
        return { title: 'CAM-01 // 后山 7 号入口', status: 'SIGNAL OK // CLEAR' };
      }
      if (obs === 2) {
        return { title: 'CAM-01 // 后山 7 号入口', status: 'MOTION DET // ZONE-B [GATE]', alert: true };
      }
      if (obs === 3) {
        return { title: 'CAM-01 // 后山 7 号入口', status: 'PTZ ERR: +11° [MOTOR LOCKED]', alert: true };
      }
      if (obs >= 4) {
        return {
          title: 'CAM-01 // 后山 7 号入口',
          status: 'PTZ ERR: +11° // PROXIMITY ALM',
          alert: true,
        };
      }
      return { title: 'CAM-01 // 后山 7 号入口', status: 'AGC: AUTO · LOW VISIBILITY' };
    }
    if (currentChannel === 'cam-02') {
      return {
        title: 'CAM-02 // 7 号塔基配电区',
        status: discoveries.towerShutdown
          ? 'RF EMI: 0.00 mT // SYNC OK'
          : cam02Compensated
          ? 'H-PHASE LOCKED // SYNC OK'
          : 'HV EMI DETECTED // PHASE LOSS',
        alert: !discoveries.towerShutdown && !cam02Compensated,
      };
    }
    if (currentChannel === 'cam-03') {
      return {
        title: 'CAM-03 // 值班室 B 走廊',
        status: discoveries.towerShutdown
          ? 'IR-780NM // NOMINAL'
          : cam03Threat
          ? 'MIC CH-B OVERLOAD (+12 dB)'
          : cam03Secured
          ? 'BOLT: ENGAGED // LIGHTS: OFF'
          : 'IR-780NM · MIC-B: ACTIVE',
        alert: cam03Threat,
      };
    }
    if (currentChannel === 'cam-04') {
      return {
        title: 'CAM-04 // B2 地下防空洞机房',
        status: discoveries.towerShutdown ? 'RELAY OFFLINE // ZERO CARRIER' : '134.40 MHz TX: ACTIVE',
        alert: !discoveries.towerShutdown,
      };
    }
    return null;
  };

  const getBottomLeftOsd = (): string | null => {
    if (currentChannel === 'sig-00') return null;
    if (currentChannel === 'cam-01') {
      return `FLOODLAMP: ${cam01Spotlight ? 'ON (1000W)' : 'OFF'} · MIC: MUTE`;
    }
    if (currentChannel === 'cam-02') {
      return '1999-11-12 · AUX-02 · MIC: MUTE';
    }
    if (currentChannel === 'cam-03') {
      return `IR-NIGHTVISION · MIC-B: LIVE${cam03Threat ? ' [CLIPPING]' : ''}`;
    }
    if (currentChannel === 'cam-04') {
      return 'SUB-LEVEL -18M · 13.8°C · RH 92%';
    }
    return null;
  };

  const topLeftOsd = getTopLeftOsd();
  const bottomLeftOsd = getBottomLeftOsd();

  const vuActivity = spontaneousVuSpike
    ? 0.96
    : currentChannel === 'cam-03'
    ? cam03VuLevel
    : currentChannel === 'sig-00'
    ? 0.56
    : 0.08;

  // Separate video dispersion/blur intensity controlled by NOISE & CHROMA knobs
  const videoBlurPx =
    currentChannel === 'sig-00'
      ? 0
      : Math.max(0, (noiseLevel - 2.5) * 0.45 + (colorDrift - 1.5) * 0.14);

  return (
    <div className="space-y-3">
      <CrtSvgFilter
        tracking={
          currentChannel === 'sig-00'
            ? 5.0
            : currentChannel === 'cam-02' && cam02Compensated
            ? 5.0
            : tracking
        }
        colorDrift={currentChannel === 'sig-00' ? Math.min(1.5, colorDrift) : colorDrift}
        noiseLevel={currentChannel === 'sig-00' ? Math.min(2.5, noiseLevel) : noiseLevel}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* LEFT BAY (7 Cols): Live CCTV Trinitron Monitor + Lower Analog Control Strip */}
        <div className="lg:col-span-7 rack-module p-3 sm:p-4 flex flex-col justify-between gap-3">
          <div className="rack-recessed p-2.5 sm:p-3.5 rounded-xs">
            <div className="flex justify-between items-center text-[10px] font-mono-tech text-slate-400 pb-1.5 mb-2 border-b border-white/10">
              <span className="font-bold tracking-widest text-slate-200">
                DY-TRINITRON VM1490 · 实时闭路监控终端
              </span>
              <span className="text-[9px] text-emerald-400 font-bold">● LIVE CCTV MATRIX</span>
            </div>

            <div className="relative w-full aspect-[4/3] bg-black rounded-lg overflow-hidden border-2 border-[#080a0c] shadow-[inset_0_0_24px_rgba(0,0,0,0.95)] crt-tube-clip">
              {isPowerOn ? (
                <div className="relative w-full h-full animate-crt-on">
                  {/* LAYER 1: Analog Video Signal (suffers from NOISE blur, CHROMA split, and TRACKING tear) */}
                  <div
                    className={`absolute inset-0 will-change-transform ${
                      relayPhase === 'vroll' ? 'animate-crt-vroll' : ''
                    }`}
                    style={{
                      filter: `url(#dy-vhs-filter) blur(${videoBlurPx.toFixed(2)}px) saturate(${(
                        1.05 +
                        colorDrift * 0.08
                      ).toFixed(2)}) contrast(${(1 + noiseLevel * 0.035).toFixed(2)})`,
                    }}
                  >
                    {currentChannel === 'cam-01' && (
                      <Cam01MountainRoad isPaused={isPaused} spotlightOn={cam01Spotlight} />
                    )}
                    {currentChannel === 'cam-02' && (
                      <Cam02TowerBase isPaused={isPaused} tracking={tracking} />
                    )}
                    {currentChannel === 'cam-03' && (
                      <Cam03Corridor isPaused={isPaused} onVuLevel={setCam03VuLevel} />
                    )}
                    {currentChannel === 'cam-04' && <Cam04Bunker isPaused={isPaused} />}
                    {currentChannel === 'sig-00' && (
                      <TapeStaticGhost
                        isPaused={isPaused}
                        frequency={scannerFreq}
                        onFrequencyChange={(val) => setScannerFreq(val)}
                      />
                    )}
                  </div>

                  {/* Momentary Relay-Switch Blackout / Snow Intermission */}
                  {relayPhase === 'blackout' && (
                    <div className="absolute inset-0 z-15 bg-[#040608] flex items-center justify-center">
                      <div className="vhs-grain absolute inset-0 opacity-95" />
                      <div className="vhs-tracking-bar absolute inset-x-0 top-1/3 h-6 opacity-95" />
                      <span className="relative z-10 font-mono-tech text-[10px] tracking-[0.25em] text-slate-300 bg-black/80 px-2.5 py-1">
                        CH-RELAY // SYNC...
                      </span>
                    </div>
                  )}

                  {/* Noise & Chroma Optical Grain Overlays */}
                  <div
                    className="vhs-grain absolute inset-0 z-10 pointer-events-none"
                    style={{ opacity: 0.07 + noiseLevel * 0.035 }}
                  />
                  <div
                    className="vhs-chroma absolute inset-0 z-10 pointer-events-none"
                    style={{ opacity: 0.05 + colorDrift * 0.03 }}
                  />
                  <div
                    className="vhs-tracking-bar absolute inset-x-0 h-4 z-10 pointer-events-none"
                    style={{
                      opacity: currentChannel === 'cam-02' && !cam02Compensated ? 0.9 : 0.16,
                    }}
                  />
                  <div className="vhs-head-noise absolute inset-x-0 bottom-0 h-6 z-10 pointer-events-none" />

                  {/* LAYER 2: Crisp Monitor Character-Generator OSD (stays sharp independent of video blur/chroma!) */}
                  {topLeftOsd && (
                    <div className="absolute top-3.5 left-4 z-20 pointer-events-none vcr-osd space-y-0.5 text-[10px] leading-tight">
                      <div className="font-bold text-[#38ff7a]">{topLeftOsd.title}</div>
                      <div className={topLeftOsd.alert ? 'text-red-400 font-bold' : 'text-slate-200/90'}>
                        {topLeftOsd.status}
                      </div>
                    </div>
                  )}

                  {bottomLeftOsd && (
                    <div className="absolute bottom-7 left-4 z-20 pointer-events-none vcr-osd text-[10px] text-slate-200/90">
                      {bottomLeftOsd}
                    </div>
                  )}

                  <div className="absolute top-3.5 right-4 z-20 pointer-events-none vcr-osd text-right leading-tight">
                    <div className="text-xs sm:text-sm font-bold">
                      {isPaused ? 'FREEZE ⏸' : 'LIVE ●'}
                    </div>
                    <div className="text-[11px] font-bold">
                      {currentChannel === 'sig-00' ? 'RF-OSC' : 'CCTV'}
                    </div>
                    <div className="text-xs sm:text-sm font-bold">{formatLiveClock(liveSeconds)}</div>
                  </div>

                  <div className="absolute bottom-7 right-4 z-20 pointer-events-none vcr-osd text-xs sm:text-sm font-bold">
                    {activeMeta.channel}
                  </div>

                  {isPaused && (
                    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-7 z-20 pointer-events-none bg-white/20 border-y border-white/40 flex items-center justify-center font-mono-tech text-[10px] tracking-widest text-white">
                      [STILL CAPTURE // 画面定格]
                    </div>
                  )}

                  <div className="crt-scanlines absolute inset-0 z-20 pointer-events-none" />
                  <div className="crt-glass-reflection absolute inset-0 z-20 pointer-events-none" />
                </div>
              ) : (
                <div className="w-full h-full bg-[#030405] flex flex-col items-center justify-center font-mono-tech text-[11px] text-slate-600 gap-2">
                  <div className="w-2 h-2 rounded-full bg-slate-700" />
                  <span>MONITOR STANDBY // 显像管未通电</span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center text-[9px] font-mono-tech text-slate-500 pt-1.5 px-1">
              <span>{activeMeta.location}</span>
              <span>SERIAL #94-DY07</span>
            </div>
          </div>

          {/* Lower Analog Control Strip */}
          <div className="rack-recessed p-3 rounded-xs flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 sm:gap-5">
              <RotaryKnob
                label={currentChannel === 'sig-00' ? '微调' : '循迹'}
                sublabel={currentChannel === 'sig-00' ? 'FINE TUNE' : 'TRACKING'}
                value={tracking}
                min={0}
                max={10}
                step={0.5}
                accentColor={
                  currentChannel === 'sig-00'
                    ? '#38ff7a'
                    : tracking >= 7.5
                    ? '#ef4444'
                    : '#f59e0b'
                }
                displayFormat={(v) =>
                  currentChannel === 'sig-00'
                    ? `${fineTuneOffset >= 0 ? '+' : ''}${(fineTuneOffset * 0.2).toFixed(1)}`
                    : `+${v.toFixed(1)}`
                }
                onChange={handleKnob1Change}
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
                accentColor="#38bdf8"
                onChange={setColorDrift}
              />
            </div>

            <div className="flex items-center gap-3 font-mono-tech">
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-1 text-[9px] text-slate-400">
                  <span>POWER</span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPowerOn ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-slate-700'
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={togglePower}
                  className={`w-8 h-11 rounded-xs border flex flex-col items-center justify-between py-1 cursor-pointer transition-all ${
                    isPowerOn
                      ? 'bg-gradient-to-b from-[#dc2626] to-[#7f1d1d] border-[#f87171]/60 shadow-[0_0_12px_rgba(220,38,38,0.45)]'
                      : 'bg-gradient-to-b from-[#2a2e33] to-[#171a1d] border-[#454c54]'
                  }`}
                >
                  <span className="text-[8px] font-bold text-white/90">I</span>
                  <span className="w-4 h-[1px] bg-black/40" />
                  <span className="text-[8px] font-bold text-white/70">O</span>
                </button>
              </div>

              <div className="flex flex-col items-center gap-1">
                <span className="text-[9px] text-slate-400">静帧 PAUSE</span>
                <button
                  type="button"
                  disabled={!isPowerOn}
                  onClick={togglePause}
                  className={`w-10 h-11 hardware-btn rounded-xs flex items-center justify-center cursor-pointer disabled:opacity-40 ${
                    isPaused ? 'border-amber-400 text-amber-300' : 'text-slate-200'
                  }`}
                >
                  {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              </div>

              <div className="flex flex-col items-center gap-1">
                <span className="text-[9px] text-slate-400">CH +/-</span>
                <div className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => cycleChannel(1)}
                    className="w-7 h-5 hardware-btn flex items-center justify-center text-slate-200 cursor-pointer"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => cycleChannel(-1)}
                    className="w-7 h-5 hardware-btn flex items-center justify-center text-slate-200 cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <AnalogVuMeter
              isPowerOn={isPowerOn}
              isPaused={isPaused}
              activityLevel={vuActivity}
            />
          </div>
        </div>

        {/* RIGHT BAY (5 Cols): Live CCTV Matrix Selector + Per-Channel Hardware Panel */}
        <div className="lg:col-span-5 flex flex-col gap-3">
          <section className="rack-module p-3.5 space-y-2.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold tracking-wide text-slate-100">
                实时闭路监控矩阵{' '}
                <span className="text-[10px] font-mono-tech text-slate-400">(LIVE CCTV &amp; RF MATRIX)</span>
              </span>
            </div>

            <div className="space-y-1.5">
              {LIVE_CHANNELS.map((ch) => {
                const locked = ch.id === 'cam-04' && !discoveries.oaUnlocked;
                const isSelected = ch.id === currentChannel;
                const cam3Alert = ch.id === 'cam-03' && cam03Threat;

                return (
                  <button
                    key={ch.id}
                    type="button"
                    disabled={locked}
                    onClick={() => switchChannelWithRelay(ch.id)}
                    className={`w-full p-2.5 text-left transition-all flex items-center gap-3 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-[#222930] border border-[#52606e] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                        : 'rack-recessed hover:border-[#3e4853]'
                    }`}
                  >
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          cam3Alert
                            ? 'bg-red-500 shadow-[0_0_8px_#ef4444] animate-ping'
                            : isSelected
                            ? 'bg-red-500 shadow-[0_0_8px_#ef4444]'
                            : locked
                            ? 'bg-amber-500/60'
                            : 'bg-[#262b30]'
                        }`}
                      />
                      <span
                        className={`w-6 h-6 rounded-xs flex items-center justify-center border ${
                          isSelected
                            ? 'bg-[#363f48] border-[#6b7a8a]'
                            : 'bg-[#1a1f24] border-[#313840]'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-xs ${
                            isSelected ? 'bg-red-500' : 'bg-[#2e353d]'
                          }`}
                        />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-100 truncate flex items-center gap-1.5">
                        <span className="font-mono-tech text-amber-300">{ch.channel}</span>
                        <span className="truncate">{ch.title}</span>
                      </div>
                      <div className="text-[10px] font-mono-tech text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>{ch.signalType}</span>
                        <span>·</span>
                        {locked ? (
                          <span className="text-amber-400 inline-flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" /> OA LOCK
                          </span>
                        ) : cam3Alert ? (
                          <span className="text-red-400 font-bold animate-pulse">AUDIO OVERLOAD</span>
                        ) : isSelected ? (
                          <span className="text-emerald-400 font-bold">CH ACTIVE</span>
                        ) : (
                          <span className="truncate">{ch.subtitle}</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Bottom-Right Pure Physical Facility Control Unit (Zero Gamified Hints!) */}
          <section className="rack-module p-3.5 flex-1 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-bold text-slate-100">
                现场硬件控制单元 · <span className="text-amber-300">{activeMeta.channel}</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveTab('vault')}
                className="text-[10px] font-mono-tech text-slate-400 hover:text-amber-300 cursor-pointer"
              >
                VCR 案卷放像台 →
              </button>
            </div>

            {currentChannel === 'cam-01' && (
              <div className="space-y-3 my-auto">
                <div className="vfd-screen p-3 font-mono-tech text-xs flex justify-between">
                  <span>外围照明继电器 (GATE-LMP01)</span>
                  <span className={cam01Spotlight ? 'font-bold text-amber-300' : 'text-slate-400'}>
                    {cam01Spotlight ? 'ON // 1000W' : 'STANDBY // 0W'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed font-mono-tech">
                  CAM-01 PTZ SERVO: {obs >= 3 ? 'LOCKED (+11°)' : 'CENTER'} · REMOTE FLOODLIGHT CONTROL
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick(860);
                    setCam01Spotlight((s) => !s);
                  }}
                  className={`w-full py-3 border font-mono-tech font-bold text-xs flex items-center justify-center gap-2 cursor-pointer ${
                    cam01Spotlight
                      ? 'bg-[#332709] border-amber-400 text-amber-200'
                      : 'hardware-btn text-slate-200'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>{cam01Spotlight ? '断开铁门高光探照灯' : '开启铁门高光探照灯'}</span>
                </button>
              </div>
            )}

            {currentChannel === 'cam-02' && (
              <div className="space-y-3 my-auto">
                <div className="vfd-screen p-3 font-mono-tech text-xs flex justify-between">
                  <span className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4" />
                    <span>塔基环路同步电平</span>
                  </span>
                  <span className={cam02Compensated || discoveries.towerShutdown ? 'text-emerald-400 font-bold' : 'text-red-400'}>
                    {discoveries.towerShutdown
                      ? '0.00 mT · CLEAR'
                      : cam02Compensated
                      ? 'H-PHASE LOCKED'
                      : 'HV EMI / TEAR'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed font-mono-tech">
                  7 号塔配电箱谐波导致图像水平行同步异常。相位补偿刻度与实测记录见站内《工程维护简报》。
                </p>
              </div>
            )}

            {currentChannel === 'cam-03' && (
              <div className="space-y-2.5 my-auto font-mono-tech">
                <div className="vfd-screen p-2.5 text-xs flex justify-between">
                  <span className="flex items-center gap-1.5">
                    <DoorClosed className="w-4 h-4" />
                    <span>值班室 B 门禁继电器</span>
                  </span>
                  <span className={cam03Secured || discoveries.towerShutdown ? 'text-emerald-400' : 'text-red-400'}>
                    {discoveries.towerShutdown
                      ? 'CLEAR'
                      : cam03Secured
                      ? 'LOCKED / DARK'
                      : 'UNSECURED'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  CORRIDOR ACCESS RELAY · MIC-B2 PICKUP ONLINE
                </p>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    disabled={discoveries.doorLocked}
                    onClick={() => secureDoorAndLights('lock')}
                    className="hardware-btn py-2.5 px-2 text-sky-200 font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{discoveries.doorLocked ? '已反锁' : '反锁门栓'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={discoveries.hallLightsOff}
                    onClick={() => secureDoorAndLights('lights')}
                    className="hardware-btn py-2.5 px-2 text-amber-200 font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <LightbulbOff className="w-3.5 h-3.5" />
                    <span>{discoveries.hallLightsOff ? '已熄灯' : '关走廊灯'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeepholeOpen(true)}
                    className="py-2.5 px-2 bg-gradient-to-b from-[#991b1b] to-[#5c1010] border border-red-500/50 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>门口猫眼</span>
                  </button>
                </div>
              </div>
            )}

            {currentChannel === 'cam-04' && (
              <div className="space-y-3 my-auto font-mono-tech text-xs">
                <div className="vfd-screen p-3 flex justify-between">
                  <span>地下馈线回路 CAM-04</span>
                  <span className={discoveries.towerShutdown ? 'text-emerald-400' : 'text-red-400'}>
                    {discoveries.towerShutdown ? 'OFFLINE' : 'TX ONLINE'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  SUB-LEVEL B2 电源切断受内部 OA 物理互锁面板控制。
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('staff')}
                  className="w-full py-2.5 bg-gradient-to-b from-[#991b1b] to-[#5c1010] border border-[#ef4444]/60 text-white font-bold cursor-pointer"
                >
                  切至内部 OA 终端
                </button>
              </div>
            )}

            {currentChannel === 'sig-00' && (
              <div className="space-y-2.5 my-auto font-mono-tech">
                <div className="vfd-screen p-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs">
                    <Radio className="w-4 h-4" />
                    <span>VHF RECEIVER SYNTH</span>
                  </span>
                  <span className="text-xl font-bold tracking-widest">{scannerFreq.toFixed(2)} MHz</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(680);
                      setScannerFreq((f) => Math.max(88, Number((f - 0.5).toFixed(2))));
                    }}
                    className="hardware-btn py-2 text-slate-300 cursor-pointer"
                  >
                    -0.5
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(720);
                      setScannerFreq((f) => Math.max(88, Number((f - 0.1).toFixed(2))));
                    }}
                    className="hardware-btn py-2 text-slate-100 font-bold cursor-pointer"
                  >
                    -0.1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(740);
                      setScannerFreq((f) => Math.min(160, Number((f + 0.1).toFixed(2))));
                    }}
                    className="hardware-btn py-2 text-slate-100 font-bold cursor-pointer"
                  >
                    +0.1
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(780);
                      setScannerFreq((f) => Math.min(160, Number((f + 0.5).toFixed(2))));
                    }}
                    className="hardware-btn py-2 text-slate-300 cursor-pointer"
                  >
                    +0.5
                  </button>
                </div>

                <div className="rack-recessed p-2.5 text-[11px] space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span>CARRIER MEMORY ({discoveries.tunedFreqs.length}/3):</span>
                    <button
                      type="button"
                      onClick={() => setScannerFreq(96.0)}
                      className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> RST
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {discoveries.tunedFreqs.length === 0 ? (
                      <span className="text-slate-500">NO LOCKED CARRIERS</span>
                    ) : (
                      discoveries.tunedFreqs.map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setScannerFreq(f)}
                          className="px-2 py-0.5 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-pointer"
                        >
                          {f.toFixed(2)} MHz
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default CrtMonitorConsole;
