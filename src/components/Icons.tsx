import { motion, useReducedMotion } from 'motion/react';

export function KararLeafMark({ className = 'w-11 h-11', darkBg = false }: { className?: string; darkBg?: boolean }) {
  return (
    <motion.svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
      whileHover={{ rotate: [-2, 4, 0], scale: 1.07 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Top center green leaf */}
      <path
        d="M32 6C24 14 23 26 32 35C41 26 40 14 32 6Z"
        fill={darkBg ? '#3C8D40' : '#4E944F'}
        stroke={darkBg ? '#7BCB6E' : '#1E5B2A'}
        strokeWidth="1.5"
      />
      <path d="M32 10V33M32 17L27 13M32 22L37 18M32 27L27 23" stroke={darkBg ? '#C6EBC5' : '#D9F0D3'} strokeWidth="1.2" strokeLinecap="round" />

      {/* Left dark green leaf */}
      <path
        d="M10 21C10 34 18 44 30 47C29 34 22 24 10 21Z"
        fill={darkBg ? '#277746' : '#0B532D'}
        stroke={darkBg ? '#66B87A' : '#063B1E'}
        strokeWidth="1.5"
      />
      <path d="M14 26L28 45M18 31L23 28M21 36L16 37M24 40L28 36" stroke="#C5DEC7" strokeWidth="1.2" strokeLinecap="round" />

      {/* Right gold leaf */}
      <path
        d="M54 21C42 24 35 34 34 47C46 44 54 34 54 21Z"
        fill="#D6A928"
        stroke="#B38714"
        strokeWidth="1.5"
      />
      <path d="M50 26L36 45M46 31L41 28M43 36L48 37M40 40L36 36" stroke="#FFF4C2" strokeWidth="1.2" strokeLinecap="round" />

      {/* Base stem curve */}
      <path d="M27 50C30 52 34 52 37 50" stroke={darkBg ? '#E5C143' : '#064E2B'} strokeWidth="2" strokeLinecap="round" />
    </motion.svg>
  );
}

export function GutCareIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M21 9V16C21 18.5 18 20 16 22C13 25 13 31 17 34C20.5 36.5 27 36 31 32C35 28 35.5 20.5 31.5 16.5C29.5 14.5 27 14 26 14V9"
        stroke="#064E2B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M19 25C20 27.5 23 29 26.5 28.5" stroke="#064E2B" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M21 34.5V39" stroke="#064E2B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function JointReliefIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M17 10L23 21L17 37" stroke="#064E2B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23 9L29 21L23 38" stroke="#064E2B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="26" cy="21" r="3" stroke="#064E2B" strokeWidth="1.8" />
      <path d="M32 16L35 14M33 21H37M32 26L35 28" stroke="#064E2B" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function MensVitalityIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="20.5" cy="27.5" r="8.5" stroke="#064E2B" strokeWidth="2.2" />
      <circle cx="20.5" cy="27.5" r="5" stroke="#064E2B" strokeWidth="1.4" opacity="0.5" />
      <path d="M26.5 21.5L35 13M35 13H27.5M35 13V20.5" stroke="#064E2B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ImmunityShieldIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M23 8.5L11 13.5V22.5C11 30.2 16.1 37.1 23 39C25.3 38.4 27.4 37.2 29.2 35.6"
        stroke="#064E2B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23 8.5L35 13.5V22.5C35 23.8 34.8 25.1 34.5 26.3"
        stroke="#064E2B"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M24 16L19.5 23H23.5L22 29.5L26.5 22.5H22.5L24 16Z" stroke="#064E2B" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M33.5 26C33.5 26 29.5 30.5 29.5 33.5C29.5 35.7 31.3 37.5 33.5 37.5C35.7 37.5 37.5 35.7 37.5 33.5C37.5 30.5 33.5 26 33.5 26Z" fill="#DCEEE1" stroke="#064E2B" strokeWidth="1.8" />
    </svg>
  );
}

export function HerbalOilIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M20 9.5C20 8.1 21.1 7 22.5 7C23.9 7 25 8.1 25 9.5V12.5H20V9.5Z" stroke="#064E2B" strokeWidth="1.8" />
      <rect x="18" y="12.5" width="9" height="4" rx="1" stroke="#064E2B" strokeWidth="1.8" />
      <path d="M19 16.5V19L15 22.5V36C15 37.1 15.9 38 17 38H28C29.1 38 30 37.1 30 36V22.5L26 19V16.5" stroke="#064E2B" strokeWidth="2" strokeLinejoin="round" />
      <rect x="18" y="25" width="9" height="8" rx="1" stroke="#064E2B" strokeWidth="1.5" />
      <path d="M22.5 27V31M20.5 29H24.5" stroke="#064E2B" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M34.5 29.5C34.5 29.5 32 32.5 32 34.5C32 35.9 33.1 37 34.5 37C35.9 37 37 35.9 37 34.5C37 32.5 34.5 29.5 34.5 29.5Z" stroke="#064E2B" strokeWidth="1.7" />
    </svg>
  );
}

export function SunburstBadge({ top, value, bottom }: { top: string; value: string; bottom: string }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      whileHover={prefersReduced ? undefined : { scale: 1.09, rotate: 4 }}
      transition={{ type: 'spring', stiffness: 360, damping: 18 }}
      className="relative inline-flex items-center justify-center w-24 h-24 sm:w-28 sm:h-28 shrink-0 select-none cursor-default"
    >
      <motion.svg
        viewBox="0 0 100 100"
        className="w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.28)]"
        aria-hidden="true"
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={
          prefersReduced
            ? undefined
            : { repeat: Infinity, duration: 24, ease: 'linear' }
        }
      >
        <path
          d="M50 3 L58 10 L68 6 L73 15 L84 15 L85 26 L95 30 L91 40 L98 49 L91 58 L95 68 L85 72 L84 83 L73 83 L68 92 L58 88 L50 95 L42 88 L32 92 L27 83 L16 83 L15 72 L5 68 L9 58 L2 49 L9 40 L5 30 L15 26 L16 15 L27 15 L32 6 L42 10 Z"
          fill="#E5C143"
        />
      </motion.svg>
      <div className="relative z-10 flex flex-col items-center justify-center text-[#0A2E1A] leading-none text-center">
        <span className="text-xs sm:text-sm font-bold tracking-tight">{top}</span>
        <span className="text-2xl sm:text-3xl font-extrabold tracking-tight my-0.5 tabular-nums">{value}</span>
        <span className="text-xs sm:text-sm font-bold tracking-tight">{bottom}</span>
      </div>
    </motion.div>
  );
}
