import React, { useEffect, useRef } from 'react';

interface CrtSvgFilterProps {
  tracking: number;     // 0 to 10 (5.0 is calibrated center)
  colorDrift: number;   // 0 to 10
  noiseLevel: number;   // 0 to 10
}

export const CrtSvgFilter: React.FC<CrtSvgFilterProps> = ({
  tracking,
  colorDrift,
  noiseLevel,
}) => {
  const bulgeRef = useRef<SVGFEImageElement>(null);

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 48;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const map = ctx.createImageData(64, 48);
      for (let y = 0; y < 48; y++) {
        for (let x = 0; x < 64; x++) {
          const u = (x / 63) * 2 - 1;
          const v = (y / 47) * 2 - 1;
          const i = (y * 64 + x) * 4;
          map.data[i] = Math.min(255, Math.max(0, 128 + u * v * v * 72));
          map.data[i + 1] = Math.min(255, Math.max(0, 128 + v * u * u * 72));
          map.data[i + 2] = 128;
          map.data[i + 3] = 255;
        }
      }

      ctx.putImageData(map, 0, 0);
      if (bulgeRef.current) {
        bulgeRef.current.setAttribute('href', canvas.toDataURL());
      }
    } catch {
      // ignore canvas errors in restricted environments
    }
  }, []);

  // Keep base feed sharp when knobs sit near default (tracking 5.0, noise <= 3.0), ramp dispersion heavily when dialed up
  const trackingDeviation = Math.max(0, Math.abs(tracking - 5.0) - 0.4);
  const noiseExcess = Math.max(0, noiseLevel - 2.5);
  const vhsScale = 0.8 + trackingDeviation * 4.5 + noiseExcess * 1.1;
  const videoBlurX = (0.18 + noiseExcess * 0.32).toFixed(2);
  const videoBlurY = (0.04 + noiseExcess * 0.12).toFixed(2);
  const redShift = 0.3 + colorDrift * 0.72;
  const blueShift = -(0.28 + colorDrift * 0.66);

  return (
    <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
      {/* 4:3 Convex CRT Tube Clip Path */}
      <clipPath id="dy-tube-clip" clipPathUnits="objectBoundingBox">
        <path d="M.055 .022 Q.5 -.012 .945 .022 Q.978 .028 .982 .075 Q1.012 .5 .982 .925 Q.978 .972 .945 .978 Q.5 1.012 .055 .978 Q.022 .972 .018 .925 Q-.012 .5 .018 .075 Q.022 .028 .055 .022 Z" />
      </clipPath>

      {/* Seamless Full-Frame CRT + VHS Displacement Pipeline */}
      <filter id="dy-vhs-filter" x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
        {/* Note: width="100%" height="100%" avoids mid-screen seam artifacts */}
        <feImage
          ref={bulgeRef}
          x="0"
          y="0"
          width="100%"
          height="100%"
          preserveAspectRatio="none"
          result="bulgeMap"
        />
        <feDisplacementMap
          in="SourceGraphic"
          in2="bulgeMap"
          scale="18"
          xChannelSelector="R"
          yChannelSelector="G"
          result="curved"
        />

        <feTurbulence type="fractalNoise" baseFrequency="0 .28" seed="1" result="jitter">
          <animate
            attributeName="seed"
            values="1;2;3;4;5;6;7;8;9;10"
            dur="0.85s"
            calcMode="discrete"
            repeatCount="indefinite"
          />
        </feTurbulence>

        <feTurbulence type="fractalNoise" baseFrequency="0 .025" seed="4" result="bend">
          <animate
            attributeName="seed"
            values="4;5;6;7;8;9;10;11"
            dur="1.2s"
            calcMode="discrete"
            repeatCount="indefinite"
          />
        </feTurbulence>

        <feComposite in="jitter" in2="bend" operator="arithmetic" k2=".55" k3=".45" />
        <feColorMatrix values="1 0 0 0 0  0 0 0 0 .5  0 0 0 0 0  0 0 0 0 1" result="warpMap" />
        <feDisplacementMap
          in="curved"
          in2="warpMap"
          scale={vhsScale.toFixed(1)}
          xChannelSelector="R"
          yChannelSelector="G"
        />

        <feGaussianBlur stdDeviation={`${videoBlurX} ${videoBlurY}`} result="soft" />

        {/* RGB Convergence Offset */}
        <feColorMatrix in="soft" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
        <feOffset dx={redShift.toFixed(2)} result="red" />

        <feColorMatrix in="soft" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" />
        <feOffset dx={blueShift.toFixed(2)} result="blue" />

        <feColorMatrix in="soft" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="green" />

        <feBlend in="red" in2="green" mode="screen" />
        <feBlend in2="blue" mode="screen" />
      </filter>
    </svg>
  );
};

export default CrtSvgFilter;
