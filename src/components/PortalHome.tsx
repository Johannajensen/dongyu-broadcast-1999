import React, { useState, useEffect } from 'react';
import {
  FileText,
  Tv,
  MessageSquare,
  ChevronRight,
  Clock,
  Activity,
  Server,
  KeyRound,
} from 'lucide-react';
import { BUREAU_NOTICES, CITIZEN_MAILBOX, type BureauNotice } from '../data/bureauData';
import { useBureau } from '../context/BureauContext';

export const PortalHome: React.FC = () => {
  const {
    setActiveTab,
    jumpToMonitor,
    jumpToVaultTape,
    discoveries,
    contaminationLevel,
    markDiscovery,
    awayNotice,
    homeStage,
  } = useBureau();
  const [selectedNotice, setSelectedNotice] = useState<BureauNotice>(BUREAU_NOTICES[0]);
  const [stationClock, setStationClock] = useState('02:43:46');
  const [hoverDread, setHoverDread] = useState(false);

  useEffect(() => {
    let seconds = 2 * 3600 + 43 * 60 + 46;
    const timer = window.setInterval(() => {
      seconds = (seconds + 1) % 86400;
      const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
      const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
      const s = (seconds % 60).toString().padStart(2, '0');
      setStationClock(`${h}:${m}:${s}`);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-3">
      {/* Top Workstation Operational Overview Slab */}
      <section className="rack-module p-4 sm:p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-8 space-y-2.5">
            <div
              className={`inline-flex items-center gap-2 px-2 py-0.5 text-[10px] font-mono-tech text-white border transition-colors duration-700 ${
                homeStage === 0 || discoveries.towerShutdown
                  ? 'bg-[#1e3a5f] border-sky-400/30'
                  : 'bg-[#8f1d24] border-red-400/30'
              }`}
            >
              <span>东广政务终端 · 1999 年度在线值守信息门户</span>
            </div>
            <h2
              onMouseEnter={() => contaminationLevel >= 2 && setHoverDread(true)}
              onMouseLeave={() => setHoverDread(false)}
              className={`text-xl sm:text-2xl font-bold font-serif-doc leading-snug transition-colors ${
                hoverDread ? 'text-red-400' : 'text-slate-100'
              }`}
            >
              {hoverDread
                ? '不要把视线移开屏幕。门外的人在等你回头。'
                : '东屿地区无线电监测与民防广播局 · 公众信息与信号核查台'}
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              本系统归档东屿辖区无线电监测公文、7 号中继站外围闭路监视信号、历史档案录像带复放及电文分析工具。
              请按规范调阅各业务模块及夜间巡检文书。
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                onClick={() => jumpToMonitor('cam-01')}
                className="px-4 py-2 bg-gradient-to-b from-[#991b1b] to-[#631111] hover:from-[#b91c1c] text-white text-xs font-bold border border-red-400/50 flex items-center gap-1.5 cursor-pointer"
              >
                <Tv className="w-4 h-4" />
                <span>接入信号监看台</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => jumpToVaultTape('ch-04')}
                className="hardware-btn px-4 py-2 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <span>公开磁带案卷库</span>
              </button>
              <button
                onClick={() => setActiveTab('cipher')}
                className="hardware-btn px-4 py-2 text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>电文破译台</span>
              </button>
            </div>
          </div>

          {/* Right VFD Telemetry Readout Box (drifts calmly across Stage 0 -> Stage 2) */}
          <div className="lg:col-span-4 vfd-screen p-4 font-mono-tech text-xs space-y-2">
            <div className="flex items-center justify-between border-b border-amber-500/30 pb-2">
              <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                <Clock className="w-3.5 h-3.5" />
                <span>台站授时中心</span>
              </span>
              <span className="text-base font-bold tracking-widest text-amber-300">{stationClock}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-amber-500/70">主发射塔状态：</span>
              <span
                className={
                  discoveries.towerShutdown || homeStage === 0
                    ? 'text-emerald-400 font-bold'
                    : homeStage === 1
                    ? 'text-amber-300 font-bold'
                    : 'text-red-400 font-bold'
                }
              >
                {discoveries.towerShutdown
                  ? '物理断电离线'
                  : homeStage === 0
                  ? '例行监测在网'
                  : homeStage === 1
                  ? '窄带轻微漂移'
                  : '7号塔自启发射'}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-amber-500/70">电离层畸变指数：</span>
              <span>
                {discoveries.towerShutdown
                  ? '0.12 (正常)'
                  : homeStage === 0
                  ? '0.14 (正常)'
                  : homeStage === 1
                  ? '1.92 (波动)'
                  : '4.87 (重度异常)'}
              </span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-amber-500/70">实时闭路监控路数：</span>
              <span>{discoveries.oaUnlocked ? '5 路 (含 CAM-04 地下室)' : '4 路 (1 路 OA 加密)'}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main Split: Left Notices & Mailbox (8 cols) + Right Duty & Checklist (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-8 space-y-3">
          {/* Official Bulletin Board (Microfiche / Dark Lightbox Document Reader) */}
          <section className="rack-module overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/10 bg-[#14181c] flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-slate-100">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>政务公开栏 · 局发文件与值班通告缩微阅览器</span>
              </div>
              <span className="text-[10px] font-mono-tech text-slate-400">点击左侧文号调阅正文</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#2c343c] bg-[#111519]">
                {BUREAU_NOTICES.map((notice) => {
                  const isSelected = selectedNotice.id === notice.id;
                  return (
                    <button
                      key={notice.id}
                      onClick={() => setSelectedNotice(notice)}
                      className={`w-full text-left p-3.5 border-b border-[#252c33] last:border-b-0 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#212830] border-l-4 border-l-red-500'
                          : 'hover:bg-[#191f25]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono-tech mb-1">
                        <span className="text-slate-400">{notice.docNumber}</span>
                        <span
                          className={`px-1.5 py-0.5 text-[9px] font-bold ${
                            notice.urgency === '紧急防范'
                              ? 'bg-red-800 text-white'
                              : notice.urgency === '内部备忘'
                              ? 'bg-amber-700 text-white'
                              : 'bg-[#2a323b] text-slate-300'
                          }`}
                        >
                          {notice.urgency}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-100 leading-snug">{notice.title}</div>
                      <div className="text-[10px] font-mono-tech text-slate-500 mt-1">
                        {notice.department} · {notice.date}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Recessed Dark-Room Scanned Document Viewer */}
              <div className="md:col-span-7 p-4 bg-[#0b0e11]">
                <div className="p-4 sm:p-5 bg-[#12161b] border border-[#2c343c] text-slate-200 space-y-3">
                  <div className="text-center border-b-2 border-[#a82424] pb-2.5">
                    <div className="text-[#e05252] font-serif-doc font-bold text-sm sm:text-base tracking-[0.2em]">
                      东屿无线电监测与民防广播局文件
                    </div>
                    <div className="text-[10px] font-mono-tech text-slate-400 mt-1">
                      {selectedNotice.docNumber} · 签发日期：{selectedNotice.date}
                    </div>
                  </div>

                  <h3 className="font-serif-doc font-bold text-sm text-white leading-relaxed">
                    {selectedNotice.title}
                  </h3>

                  <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
                    {selectedNotice.body.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>

                  {/* Official Red Stamp SVG (Morphs into watching eye at Contamination >= 2) */}
                  <div className="pt-2 flex items-end justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[10px] font-mono-tech text-slate-500">
                        拟稿科室：{selectedNotice.department}
                      </div>
                      {discoveries.discoveredSealSecret && (
                        <div className="text-[11px] font-mono-tech text-red-400 font-bold bg-red-950/30 px-2 py-1 border border-red-600/40">
                          [印章背面手写字迹] “陈海生昨晚已经下班了。敲门的不是他。”
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => markDiscovery('discoveredSealSecret', true)}
                      title={contaminationLevel >= 2 ? '公章中间好像不太对劲……' : '东屿广播监测局公务专用章'}
                      className="cursor-pointer shrink-0 bg-transparent border-0 p-0"
                    >
                      <svg viewBox="0 0 110 110" className="w-16 h-16 opacity-90 -rotate-12 select-none" aria-hidden="true">
                        <circle cx="55" cy="55" r="46" fill="none" stroke="#dc2626" strokeWidth="3" />
                        <circle cx="55" cy="55" r="41" fill="none" stroke="#dc2626" strokeWidth="1" />
                        {contaminationLevel >= 2 ? (
                          <g>
                            <path
                              d="M32 55 Q55 37 78 55 Q55 73 32 55 Z"
                              fill="none"
                              stroke="#dc2626"
                              strokeWidth="2.4"
                            />
                            <circle cx="55" cy="55" r="6.5" fill="#dc2626" />
                            <circle cx="55" cy="55" r="2.2" fill="#0b0e11" />
                          </g>
                        ) : (
                          <polygon
                            points="55,34 60,48 75,48 63,57 67,71 55,62 43,71 47,57 35,48 50,48"
                            fill="#dc2626"
                          />
                        )}
                        <text x="55" y="24" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="bold">
                          东屿广播监测局
                        </text>
                        <text x="55" y="88" textAnchor="middle" fill="#dc2626" fontSize="8.5" fontWeight="bold">
                          {contaminationLevel >= 3 ? '看着你呢' : '公务专用章'}
                        </text>
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Citizen Mailbox Terminal */}
          <section className="rack-module overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/10 bg-[#14181c] flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-xs sm:text-sm text-slate-100">
                <MessageSquare className="w-4 h-4 text-red-400" />
                <span>局长信箱 · 近期市民异常热线记录</span>
              </div>
              <span className="text-[10px] font-mono-tech text-slate-500">热线：08:00—18:00</span>
            </div>

            <div className="divide-y divide-white/10">
              {CITIZEN_MAILBOX.map((item) => (
                <div key={item.id} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap justify-between gap-2 font-mono-tech text-[11px] text-amber-300">
                    <span>
                      {item.citizen}（{item.district}）
                    </span>
                    <span className="text-slate-500">{item.date}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">「{item.question}」</p>
                  <div className="p-2.5 rack-recessed border-l-2 border-l-red-600 text-[11px] text-slate-400 leading-relaxed">
                    {item.reply}
                    {!discoveries.towerShutdown && (homeStage >= 2 || contaminationLevel >= 1) && item.id === 'msg-1' && (
                      <div className="mt-1.5 italic text-red-400 font-mono-tech">
                        * [02:44 后台自动追加] 经核查，该居民门外确有脚步声停留记录。现在可能在你门外。
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 4 Columns: Duty Roster, Quick Jumpers, Investigation Checklist */}
        <aside className="lg:col-span-4 space-y-3">
          <section className="rack-module p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-100 border-b border-white/10 pb-2">
              <Activity className="w-4 h-4 text-amber-400" />
              <span>今日台站值班表</span>
            </div>
            <div className="space-y-2 text-xs font-mono-tech">
              <div className="rack-recessed p-3">
                <div className="flex justify-between">
                  <span className="font-bold text-slate-200">白班：陈海生（0308）</span>
                  <span className="text-emerald-400 font-bold">● 在岗</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1">08:00–20:00 · 公众档案室</div>
              </div>
              <div className="rack-recessed p-3">
                <div className="flex justify-between">
                  <span className="font-bold text-slate-200">夜班：林致远（0714）</span>
                  <span
                    className={
                      discoveries.towerShutdown || homeStage === 0
                        ? 'text-emerald-400 font-bold'
                        : discoveries.oaUnlocked || homeStage === 1
                        ? 'text-amber-400 font-bold'
                        : 'text-red-400 font-bold'
                    }
                  >
                    {discoveries.towerShutdown
                      ? '● 已交接下班'
                      : discoveries.oaUnlocked
                      ? '● 内网日志待核查'
                      : homeStage === 0
                      ? '● 在岗正常'
                      : homeStage === 1
                      ? '● 内线无应答'
                      : contaminationLevel >= 3
                      ? '● 正在看着你的屏幕'
                      : '● 失联（最后位置：后山）'}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1">20:00–08:00 · 7号塔遥测值守</div>
              </div>
              {awayNotice && (
                <div className="p-2.5 bg-red-950/30 border border-red-600/50 text-red-300 text-[10px] leading-relaxed">
                  {awayNotice}
                </div>
              )}
            </div>
          </section>

          <section className="rack-module p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-100 border-b border-white/10 pb-2">
              <Tv className="w-4 h-4 text-red-400" />
              <span>闭路监控与频谱通路直连</span>
            </div>
            {[
              { id: 'cam-01' as const, title: 'CAM-01 · 后山盘山路入口', desc: 'OUTER GATE // BW CCTV' },
              { id: 'cam-02' as const, title: 'CAM-02 · 7号塔基座配电箱', desc: 'HV TRANSFORMER // AUX-02' },
              { id: 'cam-03' as const, title: 'CAM-03 · 值班室 B 走廊', desc: 'CORRIDOR IR // 780NM' },
              { id: 'sig-00' as const, title: 'SIG-00 · VHF 射频频谱仪', desc: '88.0–160.0 MHz RECEIVER' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => jumpToMonitor(item.id)}
                className="w-full p-2.5 hardware-btn text-left flex justify-between items-center cursor-pointer"
              >
                <div>
                  <div className="text-xs font-bold text-slate-100">{item.title}</div>
                  <div className="text-[10px] font-mono-tech text-slate-400">{item.desc}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            ))}
          </section>

          <section className="rack-module p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-xs text-slate-100 border-b border-white/10 pb-2">
              <Server className="w-4 h-4 text-sky-400" />
              <span>7 号中继站机房遥测参数</span>
            </div>
            <ul className="space-y-1.5 text-[11px] font-mono-tech">
              <li className="flex justify-between">
                <span className="text-slate-400">主干网接口</span>
                <span className="text-slate-200">56,000 bps (DYNET-07)</span>
              </li>
              <li className="flex justify-between">
                <span className="text-slate-400">B2 防空洞温湿度</span>
                <span className="text-slate-200">13.8℃ / RH 91%</span>
              </li>
              <li className="flex justify-between">
                <span className="text-slate-400">门禁磁力锁状态</span>
                <span className={discoveries.doorLocked ? 'text-emerald-400 font-bold' : 'text-amber-300'}>
                  {discoveries.doorLocked ? 'CLOSED (LOCKED)' : 'STANDBY (AUTO)'}
                </span>
              </li>
              <li className="flex justify-between">
                <span className="text-slate-400">7 号塔激励功率</span>
                <span className={discoveries.towerShutdown ? 'text-slate-500' : homeStage >= 2 ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                  {discoveries.towerShutdown ? '0.0 kW [OFF]' : homeStage >= 2 ? '2.4 kW [OVERLOAD]' : '0.8 kW [NOMINAL]'}
                </span>
              </li>
              <li className="flex justify-between">
                <span className="text-slate-400">档案库公开原带</span>
                <span className="text-slate-200">CH-04 / CH-09 / CH-17</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
};

export default PortalHome;
