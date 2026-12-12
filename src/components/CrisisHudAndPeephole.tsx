import React, { useState } from 'react';
import {
  DoorClosed,
  Eye,
  Lock,
  LightbulbOff,
  ChevronDown,
  ChevronUp,
  AlertOctagon,
  RotateCcw,
} from 'lucide-react';
import { useBureau } from '../context/BureauContext';
import { soundEngine } from '../utils/audioEngine';

export const CrisisHudAndPeephole: React.FC = () => {
  const {
    discoveries,
    teletypeFeed,
    peepholeOpen,
    setPeepholeOpen,
    secureDoorAndLights,
    triggerBreachEnding,
    rewindFromBadEnding,
  } = useBureau();

  const [showAllTeletype, setShowAllTeletype] = useState(false);

  const latestMsg = teletypeFeed[0];
  const doorUnderThreat = !discoveries.towerShutdown && discoveries.doorThreatStage >= 2;

  return (
    <>
      {/* Full-Screen Breach Bad Ending */}
      {discoveries.badEnding && (
        <div className="fixed inset-0 z-[120] bg-black text-red-500 flex flex-col items-center justify-center p-6 font-mono-tech text-center">
          <div className="crt-scanlines fixed inset-0 pointer-events-none opacity-80" />
          <div className="relative z-10 max-w-lg space-y-5 border-2 border-red-700 bg-[#0d0103] p-7 shadow-[0_0_80px_rgba(220,38,38,0.5)]">
            <div className="flex items-center justify-center gap-2 text-xs tracking-widest text-red-400 animate-pulse">
              <AlertOctagon className="w-5 h-5" />
              <span>SYNCHRONIZATION 100% // 值班室防线已被突破</span>
            </div>

            <div className="mx-auto w-60 border-2 border-red-800 overflow-hidden bg-black">
              <img
                src="images/ch17-hallway.jpg"
                alt="突破防线"
                className="w-full h-44 object-cover contrast-150 brightness-90 scale-125"
              />
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-wider">
              你刚才真的把门打开了。
            </h2>
            <p className="text-xs sm:text-sm text-red-200/85 leading-relaxed">
              站在走廊里的从来不是林致远。现在 7 号发射塔已完成全县 100% 同步覆盖，千家万户拔掉插头的电视机已经同时亮起。
            </p>

            <button
              onClick={rewindFromBadEnding}
              className="px-5 py-2.5 bg-red-700 hover:bg-red-600 text-white text-xs font-bold border border-yellow-300 inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>磁带倒带：回溯至 02:43 门锁闭合前</span>
            </button>
          </div>
        </div>
      )}

      {/* Integrated Rack Bottom Telemetry Strip matching reference mockup */}
      <div
        className={`border-t text-[11px] font-mono-tech transition-colors ${
          discoveries.towerShutdown
            ? 'bg-[#091c14] border-emerald-800/60 text-emerald-200'
            : doorUnderThreat
            ? 'bg-[#2a070b] border-red-600 text-red-100'
            : 'bg-[#0e1215] border-[#2c343c] text-slate-300'
        }`}
      >
        <div className="px-4 py-2 flex flex-wrap items-center justify-between gap-3">
          {/* Sync Rate + Latest Teletype + Lin Status */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0 flex-1">
            <span>
              {discoveries.towerShutdown
                ? '全县信号同步度：0% (已切断)'
                : `全县信号同步度：${discoveries.syncProgress}%`}
            </span>
            <span className="text-slate-600">|</span>
            {latestMsg && (
              <span className="truncate text-slate-200 max-w-xl" title={latestMsg.text}>
                电传 {latestMsg.time} {latestMsg.text}
              </span>
            )}
            {teletypeFeed.length > 1 && (
              <button
                onClick={() => setShowAllTeletype((s) => !s)}
                className="text-amber-300 hover:underline inline-flex items-center gap-0.5 cursor-pointer shrink-0"
              >
                <span>记录({teletypeFeed.length})</span>
                {showAllTeletype ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
            <span className="text-slate-600 hidden sm:inline">|</span>
            <span className="hidden sm:inline">
              值班员：林致远{' '}
              <span className={discoveries.towerShutdown ? 'text-emerald-400' : 'text-red-400 font-bold'}>
                [{discoveries.towerShutdown ? '已交接' : '异常中断'}]
              </span>
            </span>
          </div>

          {/* Right: Hardware Peephole Door Button */}
          <button
            onClick={() => {
              soundEngine.playClick(720);
              if (!discoveries.towerShutdown && discoveries.doorThreatStage >= 1) {
                soundEngine.playHorrorStinger(false);
              }
              setPeepholeOpen(true);
            }}
            className={`px-2.5 py-1 border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shrink-0 ${
              doorUnderThreat
                ? 'bg-red-700 text-white border-yellow-300 animate-pulse'
                : 'hardware-btn text-slate-200'
            }`}
          >
            <DoorClosed className="w-3.5 h-3.5" />
            <span>
              {discoveries.towerShutdown
                ? '防盗门：安全'
                : doorUnderThreat
                ? '！门外敲门 · 查看猫眼'
                : discoveries.doorLocked && discoveries.hallLightsOff
                ? '防盗门：已反锁熄灯'
                : '门口猫眼'}
            </span>
          </button>
        </div>

        {/* Expanded Teletype Log History */}
        {showAllTeletype && (
          <div className="px-4 pb-3 pt-1.5 border-t border-white/10 space-y-1 text-[11px] bg-black/40">
            {teletypeFeed.map((item) => (
              <div key={item.id} className="flex gap-2">
                <span className="text-amber-300 shrink-0">[{item.time} · {item.sender}]</span>
                <span className="text-slate-200">{item.text}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Peephole & Security Door Crisis Modal with Real Generated Fisheye Photo */}
      {peepholeOpen && (
        <div className="fixed inset-0 z-[95] bg-black/80 flex items-center justify-center p-4 font-mono-tech">
          <div className="w-full max-w-lg rack-chassis border-2 border-[#3f4854] text-slate-100 shadow-2xl overflow-hidden">
            <div className="bg-[#181d22] px-4 py-2.5 border-b border-[#2e363f] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-red-400">
                <Eye className="w-4 h-4" />
                <span>值班室防盗门 · 光学猫眼实时窥视</span>
              </div>
              <button
                onClick={() => setPeepholeOpen(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                [退回座位]
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-col items-center">
                {discoveries.towerShutdown ? (
                  <div className="w-64 h-64 rounded-full bg-[#090d12] border-4 border-[#2b333c] flex items-center justify-center text-xs text-emerald-400 text-center px-6">
                    走廊空无一人 · 应急灯已恢复正常
                  </div>
                ) : (
                  <div className="relative w-64 h-64 rounded-full overflow-hidden border-4 border-[#2b333c] shadow-[0_0_30px_rgba(0,0,0,0.9)] bg-black">
                    <img
                      src="images/peephole-corridor.jpg"
                      alt="门口猫眼视角"
                      className={`w-full h-full object-cover transition-all duration-500 ${
                        discoveries.hallLightsOff
                          ? 'brightness-[0.28] contrast-150'
                          : 'brightness-90 contrast-115'
                      }`}
                    />
                    <div className="crt-scanlines absolute inset-0 pointer-events-none opacity-45" />
                  </div>
                )}
                <div className="text-[11px] text-slate-300 mt-3 text-center leading-relaxed">
                  {discoveries.towerShutdown
                    ? '主载波已切断，走廊阴影已消散。'
                    : discoveries.doorThreatStage >= 2
                    ? '门外站着一个身形过分细长的人影。它在用“林致远”的声音问你为什么不开门。'
                    : discoveries.doorLocked && discoveries.hallLightsOff
                    ? '你已反锁门栓并熄灭大厅灯光，门口的呼吸声正在远离。'
                    : '走廊昏暗寂静。请不要轻易打开防盗门。'}
                </div>
              </div>

              {!discoveries.towerShutdown && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <button
                    onClick={() => secureDoorAndLights('lock')}
                    disabled={discoveries.doorLocked}
                    className="hardware-btn py-2.5 px-3 text-sky-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{discoveries.doorLocked ? '门栓已反锁' : '反锁双重门栓'}</span>
                  </button>

                  <button
                    onClick={() => secureDoorAndLights('lights')}
                    disabled={discoveries.hallLightsOff}
                    className="hardware-btn py-2.5 px-3 text-amber-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <LightbulbOff className="w-3.5 h-3.5" />
                    <span>{discoveries.hallLightsOff ? '走廊已熄灯' : '切断走廊灯光'}</span>
                  </button>

                  <button
                    onClick={triggerBreachEnding}
                    className="py-2.5 px-3 bg-gradient-to-b from-[#991b1b] to-[#5c1010] border border-red-500/60 text-red-100 font-bold cursor-pointer"
                  >
                    相信求救·开门
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CrisisHudAndPeephole;
