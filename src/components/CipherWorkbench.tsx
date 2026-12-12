import React, { useState, useRef } from 'react';
import { KeyRound, Radio, Sliders, CheckCircle2, Lock, Eye, AlertTriangle } from 'lucide-react';
import { useBureau } from '../context/BureauContext';
import { soundEngine } from '../utils/audioEngine';

const MORSE_DIGITS: { digit: string; code: string }[] = [
  { digit: '1', code: '· — — — —' },
  { digit: '2', code: '· · — — —' },
  { digit: '3', code: '· · · — —' },
  { digit: '4', code: '· · · · —' },
  { digit: '5', code: '· · · · ·' },
  { digit: '6', code: '— · · · ·' },
  { digit: '7', code: '— — · · ·' },
  { digit: '8', code: '— — — · ·' },
  { digit: '9', code: '— — — — ·' },
  { digit: '0', code: '— — — — —' },
];

const CAPTURED_MORSE = ['· · · · —', '· · · · —', '— — — — ·', '· · · — —'];
const ENCRYPTED_TELEX = 'OLQ_ZDV_UHSODFHG_GR_QRW_RSHQ_WKH_GRRU';

function caesarDecode(text: string, shift: number): string {
  return text
    .split('')
    .map((ch) => {
      if (ch >= 'A' && ch <= 'Z') {
        const code = ((ch.charCodeAt(0) - 65 - shift + 26) % 26) + 65;
        return String.fromCharCode(code);
      }
      return ch;
    })
    .join('');
}

export const CipherWorkbench: React.FC = () => {
  const { discoveries, markDiscovery, triggerSubliminalFlash, setActiveTab } = useBureau();

  const [morseInput, setMorseInput] = useState(discoveries.morseDecoded ? '4493' : '');
  const [morseFeedback, setMorseFeedback] = useState('');

  const [shiftVal, setShiftVal] = useState(discoveries.telexDecrypted ? 3 : 0);
  const decodedTelex = caesarDecode(ENCRYPTED_TELEX, shiftVal);

  const [exposure, setExposure] = useState(discoveries.photoDeveloped ? 82 : 8);
  const [invertPhoto, setInvertPhoto] = useState(false);
  const [redFilter, setRedFilter] = useState(false);
  const [breakerInput, setBreakerInput] = useState(discoveries.photoDeveloped ? '7309' : '');
  const [breakerMsg, setBreakerMsg] = useState('');
  const scaredRef = useRef(false);

  const verifyMorse = () => {
    if (morseInput.trim() === '4493') {
      soundEngine.playDecodeSuccess();
      markDiscovery('morseDecoded', true);
      setMorseFeedback('译码校验一致：脉冲序列解得四位数值 4493。');
    } else {
      soundEngine.playClick(280);
      setMorseFeedback('ERR_MISMATCH // 点划序列译码与校时帧不匹配。');
    }
  };

  const verifyTelex = () => {
    if (shiftVal === 3) {
      soundEngine.playDecodeSuccess();
      markDiscovery('telexDecrypted', true);
      if (!discoveries.towerShutdown) {
        triggerSubliminalFlash('林致远已经死了', true);
      }
    } else {
      soundEngine.playClick(300);
    }
  };

  const handleExposureChange = (val: number) => {
    setExposure(val);
    if (val >= 70 && !scaredRef.current && !discoveries.photoDeveloped) {
      scaredRef.current = true;
      soundEngine.playHorrorStinger(false);
    }
  };

  const verifyBreakerCode = () => {
    if (breakerInput.trim() === '7309') {
      soundEngine.playDecodeSuccess();
      markDiscovery('photoDeveloped', true);
      setBreakerMsg('KEY REGISTERED // 断路器机械口令 7309 已入库。');
    } else {
      soundEngine.playClick(280);
      setBreakerMsg('ERR_UNDEREXPOSED // 口令不符。底片角落仍处于欠曝暗部。');
    }
  };

  // Visibility of the hidden 7309 note inside the darkroom film
  const paperOpacity = Math.max(0.015, Math.pow(exposure / 100, 1.9));

  return (
    <div className="space-y-3">
      {/* Header Module */}
      <div className="rack-module p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono-tech text-amber-400 font-bold">
            DY-07 TELEMETRY CIPHER &amp; DARKROOM LAB
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-100 mt-0.5">
            异常电文破译与地下监控底片洗印台
          </h2>
        </div>
        <div className="text-xs font-mono-tech text-slate-400">
          离线脉冲转译 · 偏移密文还原 · 欠曝银盐底片洗印
        </div>
      </div>

      {/* Puzzle 1: Morse Code Decoder */}
      <section className="rack-module p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
            <Radio className="w-4 h-4 text-amber-400" />
            <span>一、134.40 MHz 脉冲点划译码器</span>
          </div>
          <span
            className={`text-xs font-mono-tech font-bold ${
              discoveries.morseDecoded ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {discoveries.morseDecoded ? '[VERIFIED: 4493]' : '[PENDING]'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="text-xs text-slate-300 leading-relaxed">
              {discoveries.tunedFreqs.includes(134.4)
                ? '已记录来自 134.40 MHz 窄带载波的四组周期点划序列：'
                : '监测台缓存的四组周期点划波形样本：'}
            </div>

            <div className="grid grid-cols-4 gap-2 font-mono-tech">
              {CAPTURED_MORSE.map((m, idx) => (
                <div key={idx} className="vfd-screen p-3 text-center space-y-1">
                  <div className="text-[9px] text-amber-500/70">脉冲 #{idx + 1}</div>
                  <div className="text-xs sm:text-sm font-bold tracking-wider text-emerald-400">{m}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 items-center pt-1">
              <input
                type="text"
                maxLength={4}
                value={morseInput}
                onChange={(e) => setMorseInput(e.target.value)}
                placeholder="输入4位译码"
                className="vfd-screen px-3 py-2 font-mono-tech text-sm w-40 outline-none"
              />
              <button
                onClick={verifyMorse}
                className="px-4 py-2 bg-gradient-to-b from-[#991b1b] to-[#631111] text-white text-xs font-bold border border-red-400/40 cursor-pointer"
              >
                核验摩斯译码
              </button>
              {discoveries.morseDecoded && (
                <button
                  onClick={() => setActiveTab('staff')}
                  className="px-3 py-2 bg-[#123320] text-emerald-300 text-xs font-bold border border-emerald-500/50 cursor-pointer"
                >
                  前往内部 OA 登录 →
                </button>
              )}
            </div>
            {morseFeedback && <div className="text-xs font-mono-tech text-emerald-400 font-bold">{morseFeedback}</div>}
          </div>

          <div className="lg:col-span-5 rack-recessed p-3.5 font-mono-tech text-[11px]">
            <div className="text-amber-300 font-bold mb-2 border-b border-white/10 pb-1">
              1999 无线电台数字摩斯码速查表
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
              {MORSE_DIGITS.map((item) => (
                <div key={item.digit} className="flex justify-between">
                  <span className="text-emerald-400 font-bold">{item.digit}</span>
                  <span className="text-slate-300">{item.code}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Puzzle 2: Caesar Shift Cipher Wheel */}
      <section className="rack-module p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
            <KeyRound className="w-4 h-4 text-amber-400" />
            <span>二、7 号塔台截获偏移电文译码轮</span>
          </div>
          <span
            className={`text-xs font-mono-tech font-bold ${
              discoveries.telexDecrypted ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {discoveries.telexDecrypted ? '[VERIFIED]' : '[AWAITING SHIFT]'}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div className="rack-recessed p-4 font-mono-tech space-y-2">
            <div className="text-[10px] text-slate-500">原始加密电文：</div>
            <div className="text-xs text-red-400 break-all">{ENCRYPTED_TELEX}</div>
            <div className="text-[10px] text-slate-500 pt-1">实时译文（SHIFT -{shiftVal}）：</div>
            <div
              className={`text-sm sm:text-base font-bold break-all ${
                shiftVal === 3 ? 'text-emerald-400' : 'text-amber-200'
              }`}
            >
              {decodedTelex}
            </div>
            {shiftVal === 3 && (
              <div className="text-xs text-red-400 font-bold pt-1">
                中文译意：「林致远已被替换。千万不要给他开门。」
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 flex-1 min-w-[220px] rack-recessed px-3 py-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              <span className="font-mono-tech font-bold text-slate-200">偏移轮 SHIFT: {shiftVal}</span>
              <input
                type="range"
                min="0"
                max="25"
                value={shiftVal}
                onChange={(e) => {
                  soundEngine.playClick(600 + Number(e.target.value) * 18);
                  setShiftVal(Number(e.target.value));
                }}
                className="flex-1 accent-amber-400 cursor-pointer"
              />
            </div>

            <button
              onClick={verifyTelex}
              disabled={shiftVal !== 3}
              className="px-4 py-2 bg-gradient-to-b from-[#991b1b] to-[#631111] text-white font-bold border border-red-400/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {discoveries.telexDecrypted ? '已确认真相归档' : '锁定正确明文（需调至正确偏移）'}
            </button>
          </div>
        </div>
      </section>

      {/* Puzzle 3: Darkroom Photo Developer using Real Generated Bunker Surveillance Plate */}
      <section className="rack-module p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
            <Eye className="w-4 h-4 text-amber-400" />
            <span>三、地下防空洞欠曝胶片暗房显影仪</span>
          </div>
          <span
            className={`text-xs font-mono-tech font-bold ${
              discoveries.photoDeveloped ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {discoveries.photoDeveloped ? '[PLATE DEVELOPED: 7309]' : '[LOCKED]'}
          </span>
        </div>

        {!discoveries.oaUnlocked && !discoveries.telexDecrypted ? (
          <div className="rack-recessed p-5 text-slate-400 font-mono-tech text-xs flex items-center gap-3">
            <Lock className="w-5 h-5 text-red-500 shrink-0" />
            <span>
              监控原片未解锁调拨单。需通过 OA 终端权限核验或完成偏移电文归档后调入暗房。
            </span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-6 flex flex-col items-center">
              <div className="relative w-full max-w-[380px] aspect-[4/3] rack-recessed border-2 border-[#2e363f] overflow-hidden bg-black">
                <img
                  src="images/bunker-rack.jpg"
                  alt="地下机房欠曝底片"
                  className="w-full h-full object-cover transition-all duration-150"
                  style={{
                    filter: `brightness(${(exposure / 68).toFixed(2)}) contrast(${(
                      1 +
                      exposure / 120
                    ).toFixed(2)}) ${invertPhoto ? 'invert(1)' : ''}`,
                  }}
                />
                {redFilter && (
                  <div className="absolute inset-0 bg-red-800/45 mix-blend-multiply pointer-events-none" />
                )}
                {/* Hidden torn paper note revealed only when darkroom exposure rises */}
                <div
                  className="absolute right-[18%] bottom-[22%] px-2.5 py-1 bg-[#e5dec9] text-[#111] font-mono-tech font-black text-base -rotate-6 shadow-lg pointer-events-none border border-black/50"
                  style={{ opacity: paperOpacity }}
                >
                  7309
                </div>
                <div className="crt-scanlines absolute inset-0 pointer-events-none opacity-45" />
              </div>
              <div className="text-[10px] font-mono-tech text-slate-500 mt-2">
                1999-11-12 02:43:58 · CAM-B2 地下防空洞实拍胶片扫描件
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4 text-xs">
              <div className="p-3 bg-red-950/30 border border-red-600/40 text-red-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>
                  该银盐胶片在无照明地下机房抢拍，严重欠曝。调节显影曝光增益或滤镜还原暗部细节。
                </span>
              </div>

              <div className="space-y-3 rack-recessed p-3.5 font-mono-tech">
                <div>
                  <div className="flex justify-between mb-1 text-slate-300">
                    <span>曝光增益 EXPOSURE</span>
                    <span className="font-bold text-amber-300">{exposure}%</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="100"
                    value={exposure}
                    onChange={(e) => handleExposureChange(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(700);
                      setInvertPhoto((v) => !v);
                    }}
                    className={`flex-1 py-1.5 font-bold cursor-pointer border ${
                      invertPhoto
                        ? 'bg-[#991b1b] text-white border-red-400/50'
                        : 'hardware-btn text-slate-300'
                    }`}
                  >
                    底片反相 INVERT：{invertPhoto ? '开' : '关'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick(700);
                      setRedFilter((v) => !v);
                    }}
                    className={`flex-1 py-1.5 font-bold cursor-pointer border ${
                      redFilter
                        ? 'bg-[#991b1b] text-white border-red-400/50'
                        : 'hardware-btn text-slate-300'
                    }`}
                  >
                    暗房红光滤镜：{redFilter ? '开' : '关'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  maxLength={4}
                  value={breakerInput}
                  onChange={(e) => setBreakerInput(e.target.value)}
                  placeholder="输入4位密钥"
                  className="vfd-screen px-3 py-2 font-mono-tech text-sm w-40 outline-none"
                />
                <button
                  onClick={verifyBreakerCode}
                  className="px-4 py-2 bg-gradient-to-b from-[#991b1b] to-[#631111] text-white font-bold border border-red-400/40 cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>登记断闸密钥</span>
                </button>
              </div>
              {breakerMsg && <div className="font-mono-tech text-emerald-400 font-bold">{breakerMsg}</div>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default CipherWorkbench;
