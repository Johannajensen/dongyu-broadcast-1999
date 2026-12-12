import React from 'react';
import { Volume2, VolumeX, Lock, Unlock } from 'lucide-react';
import { useBureau, type PortalTab } from '../context/BureauContext';

const NAV_ITEMS: { id: PortalTab; label: string }[] = [
  { id: 'home', label: '局站首页' },
  { id: 'monitor', label: '信号监看台' },
  { id: 'cipher', label: '电文破译台' },
  { id: 'vault', label: '公开磁带案卷库' },
  { id: 'safety', label: '心理核查' },
  { id: 'staff', label: '内部 OA' },
];

export const BureauHeader: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    isAudioEnabled,
    toggleAudio,
    discoveries,
    contaminationLevel,
    awayNotice,
    homeStage,
  } = useBureau();

  return (
    <header className="w-full relative z-40 select-none">
      {/* Top Industrial Brushed Steel Header Bar */}
      <div className="bg-gradient-to-b from-[#20272d] to-[#14181c] border-b border-[#343f49] shadow-lg">
        <div className="max-w-[1360px] mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Official Emblem + DY-07 Title */}
          <div
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <svg viewBox="0 0 64 64" className="w-9 h-9 shrink-0" aria-hidden="true">
              <circle cx="32" cy="32" r="29" fill="#0d1318" stroke="#8aa0b5" strokeWidth="2" />
              <circle cx="32" cy="32" r="24" fill="none" stroke="#475569" strokeWidth="1" strokeDasharray="3 2" />
              <path
                d="M32 13 L24 49 M32 13 L40 49 M26.5 38 H37.5 M28.5 28 H35.5"
                stroke="#e2e8f0"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <circle
                cx="32"
                cy="13"
                r="3.2"
                fill={discoveries.towerShutdown ? '#22c55e' : '#ef4444'}
              />
              <path
                d="M21 19 A12 12 0 0 1 21 8 M43 19 A12 12 0 0 0 43 8"
                fill="none"
                stroke="#60a5fa"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-bold tracking-wider text-slate-100">
                  东屿无线电监测与民防广播局 · 信号核查终端 (1999-11)
                </span>
                <span className="text-[10px] font-mono-tech px-1.5 py-0.5 bg-black/60 text-amber-300 border border-amber-500/40">
                  DY-07
                </span>
              </div>
              <div className="text-[10px] font-mono-tech text-slate-400 tracking-wider">
                DONGYU BROADCAST &amp; TELEMETRY MONITORING WORKSTATION
              </div>
            </div>
          </div>

          {/* Right: Recessed Rectangular Steel Navigation Keys + Audio Switch */}
          <div className="flex flex-wrap items-center gap-1.5">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-all flex items-center gap-1.5 ${
                    active
                      ? 'hardware-btn-active text-amber-200 font-bold'
                      : 'hardware-btn text-slate-300 hover:text-white'
                  }`}
                >
                  {item.id === 'staff' && (
                    discoveries.oaUnlocked ? (
                      <Unlock className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Lock className="w-3 h-3 text-slate-400" />
                    )
                  )}
                  <span>{item.label}{active ? ' (当前)' : ''}</span>
                </button>
              );
            })}

            <button
              onClick={toggleAudio}
              className={`px-2.5 py-1.5 text-xs font-mono-tech font-bold cursor-pointer flex items-center gap-1.5 border ${
                isAudioEnabled
                  ? 'bg-[#123320] text-[#4ade80] border-[#22c55e]/60'
                  : 'hardware-btn text-slate-300'
              }`}
              title="开启后可收听显像管啸叫、旋钮机械音、门外敲门声与摩斯脉冲"
            >
              {isAudioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{isAudioEnabled ? '声效 ON' : '声效 OFF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Top Ticker Bar transitions from calm 1999 routine notice (stage 0) to dark crimson anomaly (stage 1+/2) */}
      <div
        className={`border-b py-1 text-[11px] font-mono-tech overflow-hidden transition-colors duration-700 ${
          discoveries.towerShutdown
            ? 'bg-[#092116] border-[#1b5e3c] text-emerald-300'
            : homeStage === 0
            ? 'bg-[#101c2a] border-[#253a52] text-slate-300'
            : 'bg-[#2a0b0e] border-[#661922] text-[#f5b4b4]'
        }`}
      >
        <div className="max-w-[1360px] mx-auto px-3 sm:px-5 flex items-center gap-2.5">
          <span
            className={`shrink-0 px-1.5 py-0.5 text-[10px] font-bold transition-colors duration-700 ${
              discoveries.towerShutdown
                ? 'bg-emerald-700 text-white'
                : homeStage === 0
                ? 'bg-[#1e3a5f] text-sky-100'
                : 'bg-[#8f1d24] text-white'
            }`}
          >
            {homeStage === 0 && !discoveries.towerShutdown ? '【公告】' : '【通告】'}
          </span>
          <div className="overflow-hidden flex-1">
            <div className="animate-marquee gap-12">
              {discoveries.towerShutdown ? (
                <>
                  <span>7号发射塔地下机房主载波已物理切断 · 全县有线电视信号已恢复正常 · 值班室危机解除</span>
                  <span>· 值班通知：白班陈海生、夜班应急小组联合封存地下防空洞入口 · 东屿广播局 1999-11</span>
                  <span>7号发射塔地下机房主载波已物理切断 · 全县有线电视信号已恢复正常 · 值班室危机解除</span>
                </>
              ) : homeStage === 0 ? (
                <>
                  <span>东屿无线电监测与民防广播局公众信息平台夜间例行运行中 · 台站授时基准误差 {'<'} 0.02 ms</span>
                  <span>· 全县调频广播与有线中继网络（1999-11-12）夜间监测正常 · 白/夜班交接顺利完成</span>
                  <span>东屿无线电监测与民防广播局公众信息平台夜间例行运行中 · 台站授时基准误差 {'<'} 0.02 ms</span>
                </>
              ) : (
                <>
                  {awayNotice && <span className="text-amber-300 font-bold">{awayNotice}</span>}
                  <span>
                    {contaminationLevel >= 3
                      ? '02:44 // B 走廊门禁传感持续过载 · 严禁解除磁力门栓 · 等待总控断闸指令'
                      : homeStage === 1
                      ? '外围监测区出现轻度信号漂移 · 02:44:02 夜间巡检通信链路波动记录'
                      : '7号发射塔未分配载波突发自振 · 02:44:08 水平同步相位异常记录 | 夜间紧急值守'}
                  </span>
                  <span>· 安全提示：夜间非工作时段如闻及走廊异常叩击声，严禁擅自开启值班室防盗门</span>
                  <span>
                    {contaminationLevel >= 3
                      ? '02:44 // B 走廊门禁传感持续过载 · 严禁解除磁力门栓 · 等待总控断闸指令'
                      : '7号发射塔未分配载波突发自振 · 02:44:08 水平同步相位异常记录 | 夜间紧急值守'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default BureauHeader;
