import React from 'react';

interface CrowdPilotLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
  subtitle?: string;
}

export const CrowdPilotLogo: React.FC<CrowdPilotLogoProps> = ({
  size = 'md',
  showText = false,
  className = '',
  subtitle,
}) => {
  const sizeMap = {
    sm: { box: 'w-8 h-8', svg: 32, font: 'text-base', sub: 'text-[9px]' },
    md: { box: 'w-10 h-10', svg: 40, font: 'text-lg', sub: 'text-[10px]' },
    lg: { box: 'w-14 h-14', svg: 56, font: 'text-2xl', sub: 'text-xs' },
    xl: { box: 'w-20 h-20', svg: 80, font: 'text-4xl', sub: 'text-sm' },
  };

  const { box, svg, font, sub } = sizeMap[size];

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Descriptive SVG Logo Icon */}
      <div
        className={`${box} relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-neutral-900 via-neutral-950 to-black border border-fuchsia-500/40 shadow-lg shadow-fuchsia-600/20 group-hover:border-fuchsia-400 group-hover:shadow-fuchsia-500/30 transition-all shrink-0`}
      >
        <svg
          width={svg}
          height={svg}
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full p-1.5"
        >
          <defs>
            {/* Neon Gradients */}
            <linearGradient id="cpNeon" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="45%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
            <linearGradient id="cpWingLeft" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
            <linearGradient id="cpWingRight" x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor="#ec4899" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.2" />
            </linearGradient>
            <linearGradient id="cpGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>

          {/* LEFT WING: EQUALIZER FREQUENCY BARS (Aviation Pilot Wing Shape) */}
          <rect x="5" y="30" width="3" height="4" rx="1.5" fill="#06b6d4" opacity="0.6" />
          <rect x="10" y="26" width="3" height="12" rx="1.5" fill="#06b6d4" opacity="0.8" />
          <rect x="15" y="21" width="3.5" height="22" rx="1.75" fill="url(#cpWingLeft)" />
          <rect x="20.5" y="16" width="3.5" height="32" rx="1.75" fill="url(#cpNeon)" />

          {/* RIGHT WING: EQUALIZER FREQUENCY BARS (Aviation Pilot Wing Shape) */}
          <rect x="40" y="16" width="3.5" height="32" rx="1.75" fill="url(#cpNeon)" />
          <rect x="45.5" y="21" width="3.5" height="22" rx="1.75" fill="url(#cpWingRight)" />
          <rect x="51" y="26" width="3" height="12" rx="1.5" fill="#f59e0b" opacity="0.8" />
          <rect x="56" y="30" width="3" height="4" rx="1.5" fill="#f59e0b" opacity="0.6" />

          {/* CENTER: DJ VINYL GROOVES & COCKPIT RADAR HUD */}
          <circle cx="32" cy="32" r="14" stroke="url(#cpNeon)" strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="32" cy="32" r="10" stroke="#f43f5e" strokeWidth="1.2" opacity="0.7" />
          <circle cx="32" cy="32" r="6" fill="#18181b" stroke="#a855f7" strokeWidth="1.5" />

          {/* PILOT FLIGHT CHEVRONS / HORIZON INDICATOR */}
          <path
            d="M24 32 L32 24 L40 32"
            stroke="url(#cpGold)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* CENTER KARAOKE MICROPHONE CAPSULE */}
          <rect x="30" y="28" width="4" height="7" rx="2" fill="#ffffff" />
          <path d="M28.5 32 C28.5 34.5 30 36 32 36 C34 36 35.5 34.5 35.5 32" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="32" y1="36" x2="32" y2="39" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />

          {/* BROADCAST TRANSMISSION BEACON PULSES */}
          <circle cx="32" cy="18" r="1.5" fill="#38bdf8" />
          <path d="M29 15 C30.8 13.8 33.2 13.8 35 15" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" opacity="0.9" />
          <path d="M26.5 12 C30 9.8 34 9.8 37.5 12" stroke="#38bdf8" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
        </svg>
      </div>

      {/* Optional Descriptive Branding Typography */}
      {showText && (
        <div className="flex flex-col text-left">
          <div className="flex items-center gap-1.5 leading-none">
            <span className={`font-black font-display tracking-tight text-white ${font}`}>
              Crowd<span className="bg-clip-text text-transparent bg-gradient-to-r from-fuchsia-400 via-pink-400 to-amber-400">Pilot</span>
            </span>
            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-gradient-to-r from-fuchsia-600/30 to-amber-500/30 text-amber-300 border border-fuchsia-500/40 uppercase tracking-wider">
              PRO
            </span>
          </div>
          <span className={`text-neutral-400 font-medium tracking-tight ${sub}`}>
            {subtitle || 'DJ, Karaoke & Crowd Interactive Host'}
          </span>
        </div>
      )}
    </div>
  );
};
