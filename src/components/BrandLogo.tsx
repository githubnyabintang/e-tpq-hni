import React from 'react';

interface Props {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
}

export const BrandLogo: React.FC<Props> = ({ size = 'md', tone = 'dark' }) => {
  const dim = size === 'sm' ? 'h-9 w-9' : size === 'lg' ? 'h-14 w-14' : 'h-11 w-11';
  const titleColor = tone === 'light' ? 'text-[#F7F2E9]' : 'text-[#2E201D]';
  const subColor = tone === 'light' ? 'text-[#F0E8DE]/75' : 'text-[#6E4D41]';

  return (
    <div className="flex items-center gap-3 shrink-0">
      <div
        className={`${dim} relative flex items-center justify-center rounded-xl bg-[#2E201D] shadow-sm ring-1 ring-[#C99A52]/40 shrink-0`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" className="h-[78%] w-[78%]" fill="none">
          <rect
            x="11"
            y="11"
            width="26"
            height="26"
            rx="2.5"
            stroke="#C99A52"
            strokeWidth="2.4"
            fill="#6E4D41"
            fillOpacity="0.45"
          />
          <rect
            x="11"
            y="11"
            width="26"
            height="26"
            rx="2.5"
            transform="rotate(45 24 24)"
            stroke="#C99A52"
            strokeWidth="2.4"
            fill="#3E6B48"
            fillOpacity="0.32"
          />
          <path
            d="M15 27.5C19 25 22 25.5 24 28C26 25.5 29 25 33 27.5V19.5C29 17 26 18 24 20.5C22 18 19 17 15 19.5V27.5Z"
            fill="#F7F2E9"
            stroke="#C99A52"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <line x1="24" y1="20.5" x2="24" y2="28" stroke="#C99A52" strokeWidth="1.1" />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        <div
          className={`font-serif font-bold tracking-tight whitespace-nowrap ${titleColor} ${
            size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg'
          }`}
        >
          e-TPQ HNI
        </div>
        {size !== 'sm' && (
          <div className={`truncate text-[11px] font-medium ${subColor}`}>
            Hidayatullah Nurul Ilahi
          </div>
        )}
      </div>
    </div>
  );
};
