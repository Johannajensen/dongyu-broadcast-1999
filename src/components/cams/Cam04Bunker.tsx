import React from 'react';
import { useBureau } from '../../context/BureauContext';

interface Cam04BunkerProps {
  isPaused: boolean;
}

export const Cam04Bunker: React.FC<Cam04BunkerProps> = () => {
  const { discoveries } = useBureau();
  const active = !discoveries.towerShutdown;

  return (
    <div className="relative w-full h-full select-none overflow-hidden font-mono-tech bg-black text-[#d4f5df]">
      <img
        src="images/bunker-rack.jpg"
        alt="CAM-04 7号塔地下防空洞机房"
        className={`w-full h-full object-cover transition-all duration-700 ${
          active ? 'brightness-75 contrast-125' : 'brightness-50 contrast-100 saturate-0'
        }`}
      />
      <div
        className={`absolute inset-0 transition-colors duration-700 ${
          active ? 'bg-emerald-950/55 mix-blend-multiply' : 'bg-slate-950/65'
        }`}
      />
    </div>
  );
};

export default Cam04Bunker;
