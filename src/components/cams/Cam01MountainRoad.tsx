import React, { useEffect, useState } from 'react';
import { useBureau } from '../../context/BureauContext';

interface Cam01MountainRoadProps {
  isPaused: boolean;
  spotlightOn: boolean;
}

export const Cam01MountainRoad: React.FC<Cam01MountainRoadProps> = ({
  isPaused,
  spotlightOn,
}) => {
  const { discoveries } = useBureau();
  const [lampDim, setLampDim] = useState(false);

  // Subtle solitary streetlight flicker
  useEffect(() => {
    if (isPaused) return;
    const t = window.setInterval(() => {
      if (Math.random() > 0.78) {
        setLampDim(true);
        window.setTimeout(() => setLampDim(false), 140);
      }
    }, 900);
    return () => clearInterval(t);
  }, [isPaused]);

  const obs = discoveries.towerShutdown ? 0 : discoveries.cam01Observations;
  const cameraTilted = obs >= 3;

  // Stage progression with photorealistic CCTV plates (zero cartoon geometry):
  // Stage 0-1 & Stage 3 (sudden disappearance + PTZ tilt): base empty foggy road
  // Stage 2: distant misty silhouette behind gate under streetlight
  // Stage 4+: tall rain-soaked coat figure looming just outside the iron gate
  const activePlate =
    obs === 2
      ? 'images/cam01-figure-distant.jpg'
      : obs >= 4
      ? 'images/cam01-figure-close.jpg'
      : 'images/cam01-mountain-road.jpg';

  const revealChestBadge = obs >= 4 && (spotlightOn || isPaused);

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-mono-tech bg-black text-slate-200">
      {/* Camera Mounting Container (Tilts 11deg cleanly on PTZ servo fault at Stage 3+) */}
      <div
        className="w-full h-full relative transition-transform duration-500"
        style={{
          transform: cameraTilted ? 'rotate(-11deg) scale(1.16)' : 'rotate(0deg) scale(1)',
        }}
      >
        <img
          src={activePlate}
          alt="CAM-01 后山盘山路 7 号入口"
          className={`w-full h-full object-cover transition-all duration-200 ${
            spotlightOn
              ? 'brightness-[1.34] contrast-[1.38] saturate-0'
              : lampDim
              ? 'brightness-[0.58] contrast-150 saturate-0'
              : obs >= 4
              ? 'brightness-[0.76] contrast-[1.35] saturate-0'
              : 'brightness-90 contrast-125 saturate-0'
          }`}
        />

        {/* Dense Drifting Fog & Low-Key Shadow Melt */}
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background:
              'radial-gradient(ellipse at 54% 48%, rgba(220,230,240,0.18) 0%, rgba(10,12,15,0.45) 75%)',
          }}
        />

        {/* Keep close-up coat chest obscured in deep wet shadow unless spotlight or freeze-frame overexposes it */}
        {obs >= 4 && !revealChestBadge && (
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 60% 45%, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.45) 14%, transparent 32%)',
            }}
          />
        )}

        {/* Directional Searchlight Overexposure Flare & Authentic Low-Res 0714 Badge Detail */}
        {revealChestBadge && (
          <>
            <div
              className="absolute inset-0 pointer-events-none mix-blend-screen"
              style={{
                background:
                  'radial-gradient(ellipse at 59% 46%, rgba(255,252,240,0.58) 0%, rgba(210,220,235,0.22) 24%, transparent 54%)',
              }}
            />
            <div
              className="absolute left-[60.2%] top-[43.6%] -translate-x-1/2 -translate-y-1/2 pointer-events-none px-1 py-[1px] bg-[#dcdcdc]/85 text-[#111] font-mono-tech font-bold text-[7px] leading-none tracking-tight rotate-[2deg] blur-[0.35px] shadow-[0_0_8px_rgba(255,255,255,0.6)]"
            >
              0714
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Cam01MountainRoad;
