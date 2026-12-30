import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-[21px]';

  return (
    <div className="flex items-center gap-2 shrink-0 select-none">
      <svg
        className={`${iconSize} shrink-0`}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="yuL" x1="12" y1="10" x2="34" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#D8B4FE" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
          <linearGradient id="yuR" x1="52" y1="10" x2="22" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A855F7" />
            <stop offset="100%" stopColor="#5B21B6" />
          </linearGradient>
        </defs>
        <path
          d="M14 14C19 10 25 12 28 18L36 31C38 35 35 40 31 40C28 40 25 38 23 34L14 20C11 16 11 16 14 14Z"
          fill="url(#yuL)"
        />
        <path
          d="M50 12C44 9 38 12 34 19L22 40C19 46 18 51 20 53C23 55 27 54 31 48L49 20C52 15 53 14 50 12Z"
          fill="url(#yuR)"
        />
      </svg>
      <span
        className={`font-display ${textSize} font-bold tracking-tight text-zinc-900 dark:text-white whitespace-nowrap`}
      >
        Yu<span className="text-violet-600 dark:text-violet-400">Estuda</span>
      </span>
    </div>
  );
};
