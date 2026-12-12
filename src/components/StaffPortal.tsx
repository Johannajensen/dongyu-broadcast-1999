import React, { useState } from 'react';
import { Lock, Unlock, PowerOff, Power, Tv, FileWarning, HelpCircle, ShieldCheck, KeyRound } from 'lucide-react';
import { useBureau } from '../context/BureauContext';
import { soundEngine } from '../utils/audioEngine';

export const StaffPortal: React.FC = () => {
  const {
    discoveries,
    markDiscovery,
    jumpToMonitor,
    toggleTowerShutdown,
    setActiveTab,
  } = useBureau();

  const [staffId, setStaffId] = useState('');
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [showStickyHint, setShowStickyHint] = useState(false);
  const [safetyCoverOpen, setSafetyCoverOpen] = useState(false);
  const [breakerCodeInput, setBreakerCodeInput] = useState('');
  const [breakerVerified, setBreakerVerified] = useState(false);
  const [breakerError, setBreakerError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (staffId.trim() === '0714' && passcode.trim() === '4493') {
      soundEngine.playDecodeSuccess();
      markDiscovery('oaUnlocked', true);
      setErrorMsg('');
    } else {
      soundEngine.playClick(300);
      setErrorMsg('ERR_AUTH // 工号或动态口令校验未通过。');
    }
  };

  const handleVerifyBreaker = () => {
    if (breakerCodeInput.trim() === '7309') {
      soundEngine.playDecodeSuccess();
      setBreakerVerified(true);
      setBreakerError('');
    } else {
      soundEngine.playClick(280);
      setBreakerError('ERR_KEY // 四位物理断路器机械口令校验失败。');
    }
  };

  return (
    <div className="space-y-3">
      {!discoveries.oaUnlocked ? (
        <div className="rack-module max-w-xl mx-auto p-6 space-y-5">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="w-10 h-10 vfd-screen flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-mono-tech text-amber-400 font-bold">
                INTRANET GATEWAY // DONGYU-OA v1.4
              </div>
              <h2 className="text-lg font-bold text-slate-100">
                东屿无线电监测局 · 内部办公与发射塔控制网
              </h2>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <label className="block space-y-1.5">
              <span className="font-bold text-slate-200 block">夜班值守工程师工号：</span>
              <input
                type="text"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                placeholder="4位工程师编码"
                className="w-full px-3 py-2 vfd-screen font-mono-tech outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-bold text-slate-200 block">夜间动态校验口令：</span>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="4位校验数字"
                className="w-full px-3 py-2 vfd-screen font-mono-tech outline-none"
              />
            </label>

            {errorMsg && (
              <div className="p-2.5 bg-red-950/35 border border-red-600/50 text-red-400 font-bold text-[11px]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-gradient-to-b from-[#991b1b] to-[#631111] text-white font-bold border border-red-400/40 cursor-pointer"
            >
              验证身份并进入内网控制台
            </button>
          </form>

          <div className="pt-2 border-t border-white/10 text-xs flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowStickyHint((s) => !s)}
              className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-200 underline cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>键盘底座压着的交接便签（半页撕痕）</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cipher')}
              className="text-[11px] text-amber-300 font-bold underline cursor-pointer"
            >
              译电终端 →
            </button>
          </div>

          {showStickyHint && (
            <div className="p-3 bg-[#fef9c3] text-[#713f12] border border-[#eab308] font-mono-tech text-[11px] space-y-1">
              <div>致远：</div>
              <div>1. 账号按走廊白板排班表的夜班四位编码填写；</div>
              <div>2. 口令照旧是每小时 134.40 窄带里拍发的那串四位短长码，先转译再登入。——陈</div>
            </div>
          )}
        </div>
      ) : (
        <div className="rack-recessed border border-[#2a4536] p-5 sm:p-6 font-mono-tech space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2a4536] pb-4">
            <div className="flex items-center gap-2.5">
              <Unlock className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-xs text-emerald-400 font-bold">
                  AUTH OK // 欢迎进入 7 号塔台控制网（登录凭证：0714）
                </div>
                <div className="text-[11px] text-slate-400">
                  注意：系统检测到 0714 工牌昨日 23:10 后未发生物理门禁刷卡记录
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setActiveTab('cipher')}
                className="hardware-btn px-3 py-2 text-amber-300 text-xs font-bold cursor-pointer"
              >
                前往暗房洗印监控废片
              </button>
              <button
                onClick={() => jumpToMonitor('cam-04')}
                className="px-3.5 py-2 bg-[#123320] hover:bg-[#17422a] text-emerald-300 border border-emerald-500/50 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Tv className="w-4 h-4" />
                <span>调看实时监控 CAM-04 地下机房</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-amber-300 font-bold">
              <FileWarning className="w-4 h-4" />
              <span>防空洞机房最终交接档案（1999-11-11 至 11-12）</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 bg-black/55 border border-[#2a4536] space-y-1.5">
                <div className="text-emerald-400 font-bold">11-11 22:50（林致远本人最后记录）</div>
                <p className="text-slate-300 leading-relaxed">
                  我顺着馈线走进防空洞了。1991 年那台旧军用发信机还在嗡嗡响，但它的断路器锁死在四位机械密码盒里，我用照相机拍了墙角那张写着密码的废片。
                </p>
              </div>
              <div className="p-3.5 bg-black/55 border border-[#2a4536] space-y-1.5">
                <div className="text-red-400 font-bold">11-11 23:12（音频中断前 4 秒）</div>
                <p className="text-slate-300 leading-relaxed">
                  身后铁门自己合上了。黑影拿走了我的工牌和刚才抢拍下的底片……胶片严重欠曝，暗部得靠洗印设备补光才能看清边角字迹……
                </p>
              </div>
              <div className="p-3.5 bg-black/55 border border-[#2a4536] space-y-1.5">
                <div className="text-amber-300 font-bold">11-12 02:41（内线异动记录）</div>
                <p className="text-slate-300 leading-relaxed">
                  警告：02:41 起所有通过内部电传呼救并要求开启值班室防盗门的“0714”信号均系地下越权注入。保持反锁并执行物理断闸。
                </p>
              </div>
            </div>
          </div>

          <div className="p-5 bg-[#120709] border-2 border-[#7f1d1d] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-red-400">
                  7 号发射塔地下旧机房 · 主载波物理切断开关
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  RELAY STATE：
                  {discoveries.towerShutdown
                    ? 'OFFLINE（主载波已彻底切断 · 机房静默）'
                    : `ONLINE（同步率 ${discoveries.syncProgress}% · 紧急发射中）`}
                </div>
              </div>

              <button
                onClick={() => {
                  soundEngine.playClick(880);
                  setSafetyCoverOpen((o) => !o);
                }}
                className="hardware-btn px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
              >
                {safetyCoverOpen ? '合上防误触透明罩' : '掀开防误触保护罩'}
              </button>
            </div>

            {safetyCoverOpen ? (
              <div className="space-y-4 pt-3 border-t border-white/10">
                {!breakerVerified && !discoveries.towerShutdown ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-amber-300">
                      <KeyRound className="w-4 h-4" />
                      <span>输入 B2 机房物理断路器机械互锁口令（4 位数字）：</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        value={breakerCodeInput}
                        onChange={(e) => setBreakerCodeInput(e.target.value)}
                        placeholder="4位断路器密钥"
                        className="vfd-screen px-3 py-2 text-sm w-40 outline-none"
                      />
                      <button
                        onClick={handleVerifyBreaker}
                        className="px-4 py-2 bg-red-800 hover:bg-red-700 text-white text-xs font-bold border border-red-400 cursor-pointer"
                      >
                        校验并解锁总闸
                      </button>
                      <button
                        onClick={() => setActiveTab('cipher')}
                        className="hardware-btn px-3 py-2 text-xs text-slate-200 cursor-pointer"
                      >
                        暗房洗印终端 →
                      </button>
                    </div>
                    {breakerError && <div className="text-xs text-red-400">{breakerError}</div>}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="text-xs text-emerald-300">
                      {discoveries.towerShutdown ? (
                        <div className="flex items-center gap-2 font-bold">
                          <ShieldCheck className="w-5 h-5" />
                          <span>B2-RELAY OFFLINE // 地下发信机电源已物理切断。外围与走廊监控异常信号消散。</span>
                        </div>
                      ) : (
                        'INTERLOCK UNLOCKED // 机械互锁已解除，允许切断主供电。'
                      )}
                    </div>

                    <button
                      onClick={toggleTowerShutdown}
                      className={`px-5 py-3 font-bold text-xs border-2 flex items-center gap-2 cursor-pointer transition-all ${
                        discoveries.towerShutdown
                          ? 'bg-emerald-950 border-emerald-500 text-emerald-300 hover:bg-emerald-900'
                          : 'bg-red-700 hover:bg-red-600 border-yellow-300 text-white shadow-[0_0_24px_rgba(239,68,68,0.65)]'
                      }`}
                    >
                      {discoveries.towerShutdown ? (
                        <>
                          <Power className="w-4 h-4" />
                          <span>重新合闸（调试复原）</span>
                        </>
                      ) : (
                        <>
                          <PowerOff className="w-4 h-4" />
                          <span>拉下总闸：物理切断 7 号塔载波</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-slate-500 italic">
                [保护罩处于锁定闭合状态，请先点击右侧“掀开防误触保护罩”]
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StaffPortal;
