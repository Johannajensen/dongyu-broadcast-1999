import React from 'react';
import { useBureau } from '../context/BureauContext';

export const BureauFooter: React.FC = () => {
  const { setActiveTab, discoveries, visitorCount, contaminationLevel, resetAllProgress } = useBureau();

  return (
    <footer className="mt-6 border-t border-[#2c343c] bg-[#101418] text-slate-400 text-[11px] font-mono-tech">
      <div className="max-w-[1360px] mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-slate-200 font-bold">
            东屿无线电监测与民防广播局（第七中继观测站 · DY-07）
          </div>
          <div className="text-[10px] text-slate-500">
            台站坐标：东屿县后山盘山路 7 号 · 值班内线：0714（02:00—04:00 暂不受理敲门求助）
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px]">
          <button onClick={() => setActiveTab('home')} className="hover:text-amber-300 cursor-pointer">
            政务通告
          </button>
          <button onClick={() => setActiveTab('monitor')} className="hover:text-amber-300 cursor-pointer">
            信号监看台
          </button>
          <button onClick={() => setActiveTab('cipher')} className="hover:text-amber-300 cursor-pointer">
            电文破译台
          </button>
          <button onClick={() => setActiveTab('vault')} className="hover:text-amber-300 cursor-pointer">
            磁带案卷库
          </button>
          <button onClick={() => setActiveTab('staff')} className="hover:text-amber-300 cursor-pointer">
            内部 OA
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="px-2.5 py-1 bg-black/50 border border-[#2c343c] flex items-center gap-3">
            <span>访问计数：{visitorCount.toString().padStart(7, '0')}</span>
            <span className={discoveries.towerShutdown ? 'text-emerald-400' : 'text-red-400'}>
              {discoveries.towerShutdown
                ? '安全归档'
                : contaminationLevel >= 2
                ? `侵蚀 ${contaminationLevel}/3`
                : '异常监测中'}
            </span>
          </div>
          <button
            onClick={resetAllProgress}
            className="text-[10px] underline hover:text-red-400 cursor-pointer"
            title="清除本机存档记录并从头体验"
          >
            [重置记录]
          </button>
        </div>
      </div>
    </footer>
  );
};

export default BureauFooter;
