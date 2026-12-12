import React, { useState, useRef } from 'react';
import { ShieldCheck, AlertOctagon, CheckCircle2, RotateCcw, Eye } from 'lucide-react';
import { useBureau } from '../context/BureauContext';
import { soundEngine } from '../utils/audioEngine';

export const SafetyAssessment: React.FC = () => {
  const { discoveries, markDiscovery, contaminationLevel, triggerSubliminalFlash } = useBureau();
  const [residentName, setResidentName] = useState('东屿市民');
  const [district, setDistrict] = useState('港湾片区');
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [answers, setAnswers] = useState<{ q1: string; q2: string; q3: string }>({
    q1: '',
    q2: '',
    q3: '',
  });
  const [denialHovered, setDenialHovered] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);

  const exposureScore =
    (answers.q1 === 'admit' ? 2 : 0) +
    (answers.q2 === 'admit' ? 2 : 0) +
    (answers.q3 === 'admit' ? 2 : 0) +
    (discoveries.dialedSecretPhone ? 2 : 0) +
    (discoveries.sleepFacesFlagged > 0 ? 1 : 0) +
    (discoveries.tunedFreqs.includes(108.44) ? 1 : 0);

  const resultLevel: 'clear' | 'mild' | 'resonant' =
    exposureScore >= 4 ? 'resonant' : exposureScore >= 2 ? 'mild' : 'clear';

  const startAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    soundEngine.playClick(800);
    setStep(1);
  };

  const chooseOption = (qKey: 'q1' | 'q2' | 'q3', value: 'deny' | 'admit') => {
    soundEngine.playClick(value === 'admit' ? 520 : 780);
    setDenialHovered(false);
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);

    setAnswers((prev) => ({ ...prev, [qKey]: value }));

    if (step === 2 && value === 'admit' && !discoveries.towerShutdown) {
      triggerSubliminalFlash('不要撒谎');
    }

    if (step < 3) {
      setStep((s) => (s + 1) as 1 | 2 | 3);
    } else {
      const finalLevel: 'clear' | 'mild' | 'resonant' =
        exposureScore + (value === 'admit' ? 2 : 0) >= 4
          ? 'resonant'
          : exposureScore + (value === 'admit' ? 2 : 0) >= 2
          ? 'mild'
          : 'clear';
      markDiscovery('assessmentType', finalLevel);
      setStep(4);
    }
  };

  const handleDenialMouseEnter = () => {
    if (contaminationLevel >= 1 && !discoveries.towerShutdown) {
      hoverTimerRef.current = window.setTimeout(() => {
        setDenialHovered(true);
      }, 650);
    }
  };

  const handleDenialMouseLeave = () => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    setDenialHovered(false);
  };

  const question2Text = discoveries.dialedSecretPhone
    ? `我们查到您刚才在监看台回拨了不存在的「1800-0244」内线。拨通之后，房间背后有没有传来跟耳机里一样的呼吸声？`
    : discoveries.tabLookAwayCount > 0
    ? `您刚才至少 ${discoveries.tabLookAwayCount} 次切出了本页面。在您移开视线的那几秒里，有没有觉得屏幕反光里多了一个站在门框边的轮廓？`
    : `看着现在这行字的时候，您能确定身后门缝底下没有多出一双静止不动的影子吗？`;

  const question3Text = discoveries.tunedFreqs.includes(134.4)
    ? `您已经在频谱仪听到了 134.4 MHz 的校时信号。如果凌晨 02:44 有人隔着防盗门用林致远的声音喊“${residentName}”，您会开门吗？`
    : `如果凌晨两点的电视突然自己亮起并开始叫您的名字“${residentName}”，您会把插头拔掉，还是继续看下去？`;

  return (
    <div className="space-y-3">
      <div className="rack-module p-4">
        <div className="text-[11px] font-mono-tech text-amber-400 font-bold">
          东屿民防与认知卫生协同中心 · 编号 FORM-1999-DY07
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-100 mt-0.5">
          居民视听感知例行登记与深度心理核查终端
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-7">
          {step === 0 && (
            <form onSubmit={startAssessment} className="rack-module p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="space-y-1.5 block">
                  <span className="font-bold text-slate-200 block">登记人称呼 / 门牌简记：</span>
                  <input
                    type="text"
                    value={residentName}
                    onChange={(e) => setResidentName(e.target.value)}
                    className="w-full px-3 py-2 vfd-screen outline-none font-mono-tech"
                  />
                </label>
                <label className="space-y-1.5 block">
                  <span className="font-bold text-slate-200 block">所属有线网片区：</span>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 rack-recessed text-slate-200 outline-none"
                  >
                    <option value="港湾片区">港湾片区（近 7 号塔台）</option>
                    <option value="城南老街">城南老街片区</option>
                    <option value="东屿中学周边">东屿中学周边</option>
                    <option value="渔港新村">渔港新村</option>
                  </select>
                </label>
              </div>

              <div className="rack-recessed p-3 text-[11px] font-mono-tech space-y-1 text-slate-300">
                <div className="font-bold text-amber-300">已自动捕获的监看台关联轨迹：</div>
                <div>· 异常内线回拨：{discoveries.dialedSecretPhone ? '已接通 1800-0244（高敏感）' : '未拨打'}</div>
                <div>· 睡眠面孔校准：{discoveries.sleepTestDone ? `已完成（标记 ${discoveries.sleepFacesFlagged} 处异常）` : '尚未完成'}</div>
                <div>· 幽灵频点监听：{discoveries.tunedFreqs.length > 0 ? discoveries.tunedFreqs.map((f) => `${f} MHz`).join(' / ') : '暂无'}</div>
                <div>· 视线移开次数：{discoveries.tabLookAwayCount} 次</div>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-gradient-to-b from-[#991b1b] to-[#631111] text-white text-xs font-bold border border-red-400/40 cursor-pointer"
              >
                开始三轮心理感知核验
              </button>
            </form>
          )}

          {step >= 1 && step <= 3 && (
            <div className="rack-recessed border-2 border-[#2a3f34] bg-[#070b09] text-[#d4f5df] p-6 space-y-5 font-mono-tech">
              <div className="flex items-center justify-between text-[11px] border-b border-[#2a3f34] pb-2">
                <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                  <Eye className="w-3.5 h-3.5" />
                  <span>ASSESSMENT // 第 {step} / 3 项感知复核</span>
                </span>
                <span className="text-slate-400">受检人：{residentName}</span>
              </div>

              <div className="space-y-2">
                {step === 1 && (
                  <p className="text-sm leading-relaxed text-white">
                    首先确认基础状态：昨晚 02:44 左右，当全县有线画面轻微闪烁时，您家中的电视机是否处于完全断电的安静状态？
                  </p>
                )}
                {step === 2 && <p className="text-sm leading-relaxed text-amber-200">{question2Text}</p>}
                {step === 3 && <p className="text-sm leading-relaxed text-red-300">{question3Text}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onMouseEnter={handleDenialMouseEnter}
                  onMouseLeave={handleDenialMouseLeave}
                  onClick={() => chooseOption(`q${step}` as 'q1' | 'q2' | 'q3', 'deny')}
                  className={`p-3 border text-xs text-left cursor-pointer transition-colors ${
                    denialHovered
                      ? 'bg-red-950/70 border-red-500 text-red-300 font-bold'
                      : 'hardware-btn text-slate-200'
                  }`}
                >
                  {denialHovered
                    ? '不要对监控终端撒谎。'
                    : step === 1
                    ? '[1] 一切正常，没有异常情况'
                    : step === 2
                    ? '[1] 没有，周围只有我一个人'
                    : '[1] 直接拔掉电源，绝不回应'}
                </button>

                <button
                  type="button"
                  onClick={() => chooseOption(`q${step}` as 'q1' | 'q2' | 'q3', 'admit')}
                  className="p-3 border border-red-600/60 bg-red-950/40 hover:bg-red-900/60 text-red-200 text-xs text-left cursor-pointer"
                >
                  {step === 1
                    ? '[2] 没有通电，但屏幕闪过暗红人影'
                    : step === 2
                    ? '[2] 是的，我听见/看见了异常痕迹'
                    : '[2] 我有点想打开门确认声音来源'}
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="rack-module p-6 space-y-4">
              <div className="border-b-2 border-[#b91c1c] pb-3 text-center">
                <div className="text-[#ef4444] font-serif-doc font-bold text-lg tracking-widest">
                  东屿地区居民视听感知核查回执单
                </div>
                <div className="text-[11px] font-mono-tech text-slate-400">
                  登记人：{residentName} · 所属片区：{district} · 综合暴露指数：{exposureScore}
                </div>
              </div>

              {resultLevel === 'clear' && (
                <div className="p-4 border border-emerald-600/50 bg-emerald-950/20 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                    <CheckCircle2 className="w-5 h-5" />
                    <span>核查结论：一级清白（未受载波残留影响）</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    您目前的感知基线正常。请继续遵守夜间收视守则，凌晨 02:44 后请拔除电视电源插头。
                  </p>
                </div>
              )}

              {resultLevel === 'mild' && (
                <div className="p-4 border border-amber-500/60 bg-amber-950/20 space-y-2">
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5" />
                    <span>核查结论：二级注意（存在轻度异常信号接触）</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    系统记录显示您已接触过 134.4 MHz 邻近频段或异常图像样本。今夜请勿单独留在能看到客厅电视反光的房间内。
                  </p>
                </div>
              )}

              {resultLevel === 'resonant' && (
                <div className="p-4 border-2 border-red-600 bg-red-950/30 space-y-2">
                  <div className="flex items-center gap-2 text-red-400 font-bold text-sm">
                    <AlertOctagon className="w-5 h-5" />
                    <span>核查结论：三级共振警报（建议立即切断 7 号塔台载波）</span>
                  </div>
                  <p className="text-xs text-red-200 leading-relaxed">
                    您已与 7 号塔台地下发射机形成信号共振！请立即登录「内部 OA」输入断闸密钥拉下物理切断总闸。
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  onClick={() => setStep(0)}
                  className="hardware-btn px-3 py-1.5 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重新填报自检</span>
                </button>
                <svg viewBox="0 0 110 110" className="w-16 h-16 opacity-90 -rotate-12" aria-hidden="true">
                  <circle cx="55" cy="55" r="46" fill="none" stroke="#dc2626" strokeWidth="3" />
                  <polygon points="55,34 60,48 75,48 63,57 67,71 55,62 43,71 47,57 35,48 50,48" fill="#dc2626" />
                  <text x="55" y="24" textAnchor="middle" fill="#dc2626" fontSize="9.5" fontWeight="bold">
                    民防联合核验
                  </text>
                  <text x="55" y="88" textAnchor="middle" fill="#dc2626" fontSize="8.5" fontWeight="bold">
                    1999 存档章
                  </text>
                </svg>
              </div>
            </div>
          )}
        </div>

        <aside className="lg:col-span-5 rack-module p-4 space-y-3">
          <div className="flex items-center gap-2 font-bold text-xs text-slate-100 border-b border-white/10 pb-2">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>东屿居民夜间收视守则（1999 修订版）</span>
          </div>

          <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <div className="rack-recessed p-3">
              <span className="font-bold text-amber-300">第一条：</span>
              若家中显像管电视在未通电状态下自动亮起并播放菜刀购物节目，切勿站在屏幕正前方整理仪表，立即拔除插座并面向墙壁静坐三分钟。
            </div>
            <div className="rack-recessed p-3">
              <span className="font-bold text-amber-300">第二条：</span>
              当气象频道发出红底应急警报时，无论后续黑屏白字如何向您“澄清”，绝对不要拉开窗帘核实月亮位置。
            </div>
            <div className="rack-recessed p-3">
              <span className="font-bold text-amber-300">第三条：</span>
              本局值班电话不会在凌晨 02:44 主动回拨任何居民座机。凡来电显示为字母或提示“别回头”的呼入，均非局内工作人员。
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default SafetyAssessment;
