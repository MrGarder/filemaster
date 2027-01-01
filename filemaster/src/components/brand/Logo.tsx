import React from "react";

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: number;
}

export function FileMasterLogo({
  className = "",
  showText = true,
  size = 38,
}: LogoProps) {
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-[0_4px_16px_rgba(113,60,255,0.45)]"
      >
        <defs>
          <linearGradient id="fmFolderBack" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4F29C9" />
            <stop offset="1" stopColor="#0E7490" />
          </linearGradient>
          <linearGradient id="fmFolderFront" x1="4" y1="18" x2="60" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#713CFF" />
            <stop offset="1" stopColor="#00BFFF" />
          </linearGradient>
          <linearGradient id="fmBolt" x1="26" y1="22" x2="40" y2="52" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#BAE6FD" />
          </linearGradient>
        </defs>

        {/* Задняя часть папки */}
        <path
          d="M6 16C6 11.5817 9.58172 8 14 8H24.6863C26.808 8 28.8429 8.84285 30.3431 10.3431L33.6569 13.6569C35.1571 15.1571 37.192 16 39.3137 16H50C54.4183 16 58 19.5817 58 24V48C58 52.4183 54.4183 56 50 56H14C9.58172 56 6 52.4183 6 48V16Z"
          fill="url(#fmFolderBack)"
        />
        {/* Передняя крышка папки */}
        <rect
          x="6"
          y="20"
          width="52"
          height="36"
          rx="9"
          fill="url(#fmFolderFront)"
        />
        {/* Внутренний мягкий блик */}
        <rect
          x="7"
          y="21"
          width="50"
          height="34"
          rx="8"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />
        {/* Молния внутри папки */}
        <path
          d="M35.8 25L24.5 39.4H31.8L28.8 50L40.5 35.1H33.1L35.8 25Z"
          fill="url(#fmBolt)"
          stroke="rgba(16,21,43,0.18)"
          strokeWidth="1"
          strokeLinejoin="round"
        />
      </svg>

      {showText && (
        <div className="flex flex-col leading-none">
          <span className="text-xl font-bold tracking-tight text-white">
            File<span className="gradient-text">Master</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
            Ecosystem
          </span>
        </div>
      )}
    </div>
  );
}