import React from 'react';

/**
 * AppLogo Component
 * Official Logo for Chittagong Communications Ltd & AutoExcel
 */
export default function AppLogo({
  size = 'md',
  className = '',
  showText = false,
  subtitle = 'Chittagong Communications Ltd',
  badgeText = 'v2.0 Pro',
  onClick,
}) {
  const sizeMap = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  const currentSizeClass = sizeMap[size] || (typeof size === 'string' ? size : 'w-10 h-10');

  return (
    <div
      onClick={onClick}
      className={`inline-flex items-center space-x-3 select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {/* Scalable Vector Emblem */}
      <div className={`relative ${currentSizeClass} shrink-0 group`}>
        {/* Ambient Backlight Glow */}
        <div className="absolute -inset-1 bg-gradient-to-tr from-indigo-500 via-purple-500 to-amber-500 rounded-2xl opacity-40 blur-md group-hover:opacity-75 transition duration-500 pointer-events-none" />

        {/* Crisp Vector Graphic SVG */}
        <svg
          viewBox="0 0 120 120"
          className="relative w-full h-full drop-shadow-lg transition-transform duration-300 group-hover:scale-105"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="app_bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="50%" stopColor="#1e1b4b" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>

            <linearGradient id="app_borderGlow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#818cf8" />
              <stop offset="35%" stopColor="#c084fc" />
              <stop offset="70%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>

            <linearGradient id="app_primaryGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#9333ea" />
            </linearGradient>

            <linearGradient id="app_cyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>

            <linearGradient id="app_amberGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>

            <linearGradient id="app_emeraldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#10b981" />
            </linearGradient>
          </defs>

          {/* Squircle Housing */}
          <rect
            x="5"
            y="5"
            width="110"
            height="110"
            rx="30"
            fill="url(#app_bgGrad)"
            stroke="url(#app_borderGlow)"
            strokeWidth="2.5"
          />

          {/* Ambient Lighting */}
          <ellipse cx="60" cy="30" rx="38" ry="20" fill="#6366f1" opacity="0.25" />
          <ellipse cx="85" cy="85" rx="28" ry="22" fill="#06b6d4" opacity="0.2" />

          {/* Radiating Connectivity Wave Arcs (Communications) */}
          <path
            d="M 82 22 A 18 18 0 0 1 98 38"
            stroke="url(#app_cyanGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.9"
          />
          <path
            d="M 75 16 A 28 28 0 0 1 104 45"
            stroke="url(#app_amberGrad)"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.95"
          />

          {/* Bold Sweeping "C" Wave (Chittagong Communications) */}
          <path
            d="M 68 28 C 36 22, 20 38, 20 60 C 20 82, 36 98, 68 92"
            stroke="url(#app_primaryGrad)"
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />

          {/* 4 Multi-colored Grid Cells (Excel Data Matrix) */}
          <g>
            <rect x="42" y="38" width="15" height="15" rx="4" fill="url(#app_cyanGrad)" />
            <rect x="63" y="38" width="15" height="15" rx="4" fill="url(#app_primaryGrad)" />
            <rect x="42" y="59" width="15" height="15" rx="4" fill="url(#app_amberGrad)" />
            <rect x="63" y="59" width="15" height="15" rx="4" fill="url(#app_emeraldGrad)" />

            {/* Overlapping "X" Analytics Strike */}
            <path d="M 36 34 L 84 86" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.95" />
            <path d="M 84 34 L 72 46" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.95" />
            <path d="M 48 74 L 36 86" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.95" />

            {/* Glowing Golden Core */}
            <circle cx="60" cy="60" r="4.5" fill="#ffffff" />
            <circle cx="60" cy="60" r="2.5" fill="#f59e0b" />
          </g>
        </svg>
      </div>

      {/* Optional Typography Branding */}
      {showText && (
        <div className="flex flex-col min-w-0">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-base sm:text-lg text-white tracking-tight leading-tight">
              AutoExcel
            </span>
            {badgeText && (
              <span className="px-1.5 py-0.5 text-[9px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full shrink-0">
                {badgeText}
              </span>
            )}
          </div>
          {subtitle && (
            <p className="text-[11px] text-slate-400 font-medium truncate leading-tight mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}