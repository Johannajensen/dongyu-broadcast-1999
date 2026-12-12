import React, { useState } from 'react';
import { PhoneCall, Volume2, VolumeX, Terminal } from 'lucide-react';
import { soundEngine } from '../utils/audioEngine';
import { useBureau } from '../context/BureauContext';

export const DialupGate: React.FC = () => {
  const { dialedIn, completeDialup } = useBureau();
  const [connectingStep, setConnectingStep] = useState<'idle' | 'dialing' | 'handshake' | 'verified'>('idle');

  if (dialedIn) return null;

  const startConnect = (withAudio: boolean) => {
    if (connectingStep !== 'idle') return;
    if (withAudio) {
      soundEngine.playDialupHandshake(true);
    } else {
      soundEngine.setEnabled(false);
    }

    setConnectingStep('dialing');
    window.setTimeout(() => setConnectingStep('handshake'), 380);
    window.setTimeout(() => setConnectingStep('verified'), 880);
    window.setTimeout(() => completeDialup(), 1250);
  };

  return (
    <div className="fixed inset-0 z-[140] bg-[#07090b]/95 flex items-center justify-center p-4 select-none font-mono-tech">
      <div className="crt-scanlines fixed inset-0 pointer-events-none opacity-40" />

      <div className="relative z-10 w-full max-w-md rack-chassis border-2 border-[#46515e] shadow-[0_24px_80px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Top Win98/Industrial Title Strip */}
        <div className="bg-gradient-to-r from-[#13294b] to-[#1e3a5f] px-3.5 py-2 border-b border-[#4b5d73] flex items-center justify-between text-xs text-slate-100">
          <div className="flex items-center gap-2 font-bold">
            <Terminal className="w-3.5 h-3.5 text-sky-300" />
            <span>拨号网络 // DYNET-07 远程工作站接入</span>
          </div>
          <span className="text-[10px] text-sky-200/80">1999-11-12</span>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-200">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 vfd-screen flex items-center justify-center shrink-0">
              <PhoneCall className={`w-5 h-5 ${connectingStep !== 'idle' ? 'animate-pulse text-emerald-400' : 'text-amber-300'}`} />
            </div>
            <div className="space-y-1">
              <div className="font-bold text-sm text-white">
                东屿无线电监测与民防广播局内网网关
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                正在通过 56K 调制解调器接入第七中继观测站值班信息终端。建议保持音频链路开启以监听实时电传及载波声纹。
              </p>
            </div>
          </div>

          <div className="vfd-screen p-3 space-y-1.5 text-[11px]">
            <div className="flex justify-between">
              <span className="text-amber-500/75">拨号号码 (DIAL):</span>
              <span className="text-amber-200 font-bold">16300 // NODE-07</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-500/75">调制速率 (BAUD):</span>
              <span>56,000 bps · V.90</span>
            </div>
            <div className="flex justify-between">
              <span className="text-amber-500/75">站内授时 (CLOCK):</span>
              <span>02:43:46 (夜间值守)</span>
            </div>
            <div className="pt-1.5 mt-1.5 border-t border-amber-500/20 text-emerald-400 font-bold">
              {connectingStep === 'idle' && '> STANDBY // 等待发起调制解调器握手...'}
              {connectingStep === 'dialing' && '> DIALING 16300 ... 正在摘机拨号'}
              {connectingStep === 'handshake' && '> V.90 HANDSHAKE ... 正在同步音频与数据链路'}
              {connectingStep === 'verified' && '> CONNECTED 56,000 bps // 正在加载局站门户'}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={connectingStep !== 'idle'}
              onClick={() => startConnect(true)}
              className="w-full py-2.5 bg-gradient-to-b from-[#1a4731] to-[#0f291c] hover:from-[#21593d] border border-emerald-500/60 text-emerald-100 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Volume2 className="w-4 h-4 text-emerald-300" />
              <span>
                {connectingStep === 'idle'
                  ? '拨号接入终端（推荐 · 开启实时声效）'
                  : '正在建立连接...'}
              </span>
            </button>

            <button
              type="button"
              disabled={connectingStep !== 'idle'}
              onClick={() => startConnect(false)}
              className="w-full py-2 hardware-btn text-[11px] text-slate-400 hover:text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <VolumeX className="w-3.5 h-3.5" />
              <span>静音模式快速接入（稍后可在右上角手动开启声效）</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DialupGate;
