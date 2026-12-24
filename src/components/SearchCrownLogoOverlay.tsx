import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Award,
  BookOpen,
  Droplets,
  Film,
  Flame,
  Home,
  LayoutGrid,
  Leaf,
  Package,
  PhoneCall,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Stethoscope,
  Tag,
  Volume2,
} from 'lucide-react';
import { playTransitionChime, speakPageOpening } from '../lib/speech';

interface SearchCrownLogoOverlayProps {
  searchLabel: string;
  image?: string;
  durationMs?: number;
  onSwitchPage?: () => void;
  onComplete: () => void;
}

const CAPSULE_BARS = [
  // Left incoming staggered emerald/teal/indigo capsules
  { top: '12%', width: '16vw', height: 22, fromX: '-120%', delay: 0.0, bg: 'linear-gradient(90deg, #10b981, #34d399)', opacity: 0.72 },
  { top: '19%', width: '24vw', height: 28, fromX: '-140%', delay: 0.03, bg: 'linear-gradient(90deg, #4f46e5, #6366f1)', opacity: 0.58 },
  { top: '28%', width: '20vw', height: 20, fromX: '-115%', delay: 0.05, bg: 'linear-gradient(90deg, #059669, #2dd4bf)', opacity: 0.78 },
  { top: '42%', width: '28vw', height: 34, fromX: '-130%', delay: 0.02, bg: 'linear-gradient(90deg, #10b981, #6ee7b7)', opacity: 0.74 },
  { top: '53%', width: '22vw', height: 24, fromX: '-125%', delay: 0.06, bg: 'linear-gradient(90deg, #34d399, #06b6d4)', opacity: 0.68 },
  { top: '65%', width: '26vw', height: 26, fromX: '-135%', delay: 0.04, bg: 'linear-gradient(90deg, #4338ca, #10b981)', opacity: 0.62 },
  { top: '76%', width: '18vw', height: 22, fromX: '-110%', delay: 0.07, bg: 'linear-gradient(90deg, #10b981, #059669)', opacity: 0.72 },
  { top: '84%', width: '14vw', height: 18, fromX: '-120%', delay: 0.09, bg: 'linear-gradient(90deg, #6366f1, #2dd4bf)', opacity: 0.55 },
  // Right incoming staggered capsules
  { top: '16%', width: '18vw', height: 24, fromX: '120%', delay: 0.03, bg: 'linear-gradient(270deg, #6366f1, #10b981)', opacity: 0.62 },
  { top: '34%', width: '22vw', height: 26, fromX: '130%', delay: 0.01, bg: 'linear-gradient(270deg, #10b981, #5eead4)', opacity: 0.76 },
  { top: '48%', width: '26vw', height: 30, fromX: '140%', delay: 0.04, bg: 'linear-gradient(270deg, #4f46e5, #0ea5e9)', opacity: 0.6 },
  { top: '62%', width: '20vw', height: 22, fromX: '125%', delay: 0.06, bg: 'linear-gradient(270deg, #059669, #34d399)', opacity: 0.72 },
  { top: '78%', width: '22vw', height: 24, fromX: '115%', delay: 0.08, bg: 'linear-gradient(270deg, #34d399, #6366f1)', opacity: 0.58 },
];

function resolvePageIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes('all categories') || lower.includes('health category') || lower.includes('categories')) {
    return LayoutGrid;
  }
  if (lower.includes('pure raw') || lower.includes('jari boot') || lower.includes('bulk')) {
    return Sprout;
  }
  if (lower.includes('basket') || lower.includes('cart')) {
    return ShoppingBag;
  }
  if (lower.includes('combo') || lower.includes('deal') || lower.includes('bundle') || lower.includes('superdeal')) {
    return Tag;
  }
  if (lower.includes('video')) {
    return Film;
  }
  if (lower.includes('hakeem') || lower.includes('consult') || lower.includes('remedy session')) {
    return Stethoscope;
  }
  if (lower.includes('blog') || lower.includes('journal') || lower.includes('hikmat')) {
    return BookOpen;
  }
  if (lower.includes('home')) {
    return Home;
  }
  if (lower.includes('track') || lower.includes('order')) {
    return Package;
  }
  if (lower.includes('contact')) {
    return PhoneCall;
  }
  if (lower.includes('about')) {
    return Award;
  }
  if (lower.includes('polic') || lower.includes('terms') || lower.includes('immunity')) {
    return ShieldCheck;
  }
  if (lower.includes('upcoming')) {
    return Sparkles;
  }
  if (lower.includes('admin') || lower.includes('backend')) {
    return Settings;
  }
  if (lower.includes('oil')) {
    return Droplets;
  }
  if (lower.includes('joint') || lower.includes('pain')) {
    return Activity;
  }
  if (lower.includes('vitality')) {
    return Flame;
  }
  return Leaf;
}

function formatOverlayTitle(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return 'KARAR MATAB';
  // Match concise clean uppercase headings just like the video
  if (cleaned.toLowerCase() === 'shop by health category') return 'ALL CATEGORIES';
  if (cleaned.toLowerCase() === 'bestselling herbal products & flash offers') return 'HERBAL REMEDIES';
  if (cleaned.toLowerCase() === 'karar matab hikmat journal') return 'BLOG';
  if (cleaned.toLowerCase() === 'book your remedy session') return 'HAKEEM CONSULT';
  if (cleaned.toLowerCase() === 'bulk saver herbs hub') return 'JARI BOOTIYAN';
  if (cleaned.toLowerCase() === "today's deals") return 'COMBO DEALS';
  if (cleaned.toLowerCase() === 'home storefront') return 'HOME';
  return cleaned.toUpperCase();
}

function SparkleStar({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 1.5C12.7 7.6 16.4 11.3 22.5 12C16.4 12.7 12.7 16.4 12 22.5C11.3 16.4 7.6 12.7 1.5 12C7.6 11.3 11.3 7.6 12 1.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Full-screen futuristic page transition overlay matching the user's reference video:
 * - Sweeping emerald/teal/indigo rounded capsule pill bars
 * - Deep emerald-navy radial blurred stage
 * - Centered 3D glossy rounded-square icon tile (or real category photo when provided)
 * - Horizontal anamorphic light beam + 4-point twinkling sparkles
 * - Uppercase tracked page name + subtitle + spoken line ("Opening <Page>, Sir")
 * - Plays crisp transition chime + instant speech announcement
 * - Click/tap anywhere or press Escape to skip immediately
 */
export function SearchCrownLogoOverlay({
  searchLabel,
  image,
  durationMs = 1650,
  onSwitchPage,
  onComplete,
}: SearchCrownLogoOverlayProps) {
  const prefersReduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);
  const completedRef = useRef(false);
  const switchedRef = useRef(false);
  const audioFiredRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  const onSwitchPageRef = useRef(onSwitchPage);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    onSwitchPageRef.current = onSwitchPage;
  }, [onSwitchPage]);

  const displayTitle = useMemo(() => formatOverlayTitle(searchLabel), [searchLabel]);
  const spokenTitle = useMemo(() => {
    if (searchLabel.trim().toLowerCase() === 'shop by health category') return 'All Categories';
    if (searchLabel.trim().toLowerCase() === 'bestselling herbal products & flash offers') {
      return 'Herbal Remedies';
    }
    if (searchLabel.trim().toLowerCase() === 'karar matab hikmat journal') return 'Blog';
    if (searchLabel.trim().toLowerCase() === 'book your remedy session') return 'Hakeem Consult';
    if (searchLabel.trim().toLowerCase() === 'bulk saver herbs hub') return 'Jari Bootiyan';
    if (searchLabel.trim().toLowerCase() === "today's deals") return 'Combo Deals';
    if (searchLabel.trim().toLowerCase() === 'home storefront') return 'Home';
    return searchLabel.trim() || 'Karar Matab';
  }, [searchLabel]);

  const IconComponent = useMemo(() => resolvePageIcon(spokenTitle), [spokenTitle]);

  const ensureSwitched = () => {
    if (!switchedRef.current) {
      switchedRef.current = true;
      onSwitchPageRef.current?.();
    }
  };

  const triggerComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    ensureSwitched();
    setExiting(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, prefersReduced ? 120 : 280);
  };

  useEffect(() => {
    if (!audioFiredRef.current) {
      audioFiredRef.current = true;
      playTransitionChime();
      speakPageOpening(spokenTitle);
    }
  }, [spokenTitle]);

  useEffect(() => {
    const effectiveDuration = prefersReduced ? 650 : Math.max(950, durationMs);
    const switchAtMs = prefersReduced ? 100 : 220;
    const exitAtMs = Math.max(380, effectiveDuration - 280);

    const switchTimer = window.setTimeout(() => {
      ensureSwitched();
    }, switchAtMs);

    const exitTimer = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        ensureSwitched();
        setExiting(true);
      }
    }, exitAtMs);

    const doneTimer = window.setTimeout(() => {
      ensureSwitched();
      onCompleteRef.current();
    }, effectiveDuration);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        triggerComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(switchTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [durationMs, prefersReduced]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-label={`Opening ${spokenTitle}`}
      onClick={triggerComplete}
      initial={{ opacity: 0 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: prefersReduced ? 0.16 : 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[115] flex flex-col items-center justify-center overflow-hidden select-none cursor-pointer backdrop-blur-xl"
      style={{
        background:
          'radial-gradient(ellipse 68% 58% at 50% 48%, rgba(8, 72, 52, 0.88) 0%, rgba(5, 22, 34, 0.94) 55%, rgba(2, 8, 14, 0.97) 100%)',
      }}
    >
      {/* Sweeping emerald/teal/indigo rounded capsule pill bars matching the video */}
      {!prefersReduced && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {CAPSULE_BARS.map((bar, idx) => {
            const isLeft = bar.fromX.startsWith('-');
            return (
              <motion.span
                key={idx}
                initial={{
                  x: bar.fromX,
                  opacity: 0,
                  scaleX: 0.7,
                }}
                animate={{
                  x: isLeft ? '145vw' : '-145vw',
                  opacity: [0, bar.opacity, bar.opacity, 0],
                  scaleX: [0.75, 1.15, 0.95],
                }}
                transition={{
                  duration: 0.62,
                  delay: bar.delay,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{
                  top: bar.top,
                  left: isLeft ? 0 : undefined,
                  right: isLeft ? undefined : 0,
                  width: bar.width,
                  height: bar.height,
                  background: bar.bg,
                  boxShadow: '0 0 24px rgba(16, 185, 129, 0.38)',
                }}
                className="absolute rounded-full border border-white/25"
              />
            );
          })}
        </div>
      )}

      {/* Horizontal anamorphic emerald-white lens flare beam */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: exiting ? 0.4 : 1, opacity: exiting ? 0 : 0.85 }}
        transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute left-0 right-0 top-[44%] h-[2px] bg-gradient-to-r from-transparent via-emerald-300/80 to-transparent"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: exiting ? 0.3 : 1, opacity: exiting ? 0 : 0.5 }}
        transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute left-[12%] right-[12%] top-[calc(44%-10px)] h-[22px] rounded-full bg-gradient-to-r from-transparent via-emerald-400/28 to-transparent blur-md"
      />

      {/* Ambient radial emerald core halo */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: exiting ? 0 : 0.9, scale: exiting ? 1.15 : 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] rounded-full bg-radial from-emerald-400/32 via-cyan-400/12 to-transparent blur-2xl"
      />

      {/* Main Centered Icon Tile + Typography */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="relative mb-6">
          {/* Twinkling 4-point sparkle stars around icon tile */}
          {!prefersReduced && (
            <>
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0, rotate: -25 }}
                animate={{ opacity: [0, 1, 0.75, 1], scale: [0, 1.15, 0.9, 1], rotate: 0 }}
                transition={{ duration: 0.65, delay: 0.22 }}
                className="pointer-events-none absolute -left-8 -bottom-2 text-emerald-200 drop-shadow-[0_0_12px_rgba(110,231,183,0.95)]"
              >
                <SparkleStar className="w-6 h-6 sm:w-7 sm:h-7" />
              </motion.span>
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0, rotate: 20 }}
                animate={{ opacity: [0, 0.95, 0.6, 0.95], scale: [0, 1.1, 0.85, 1], rotate: 0 }}
                transition={{ duration: 0.65, delay: 0.3 }}
                className="pointer-events-none absolute -right-7 top-1 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.9)]"
              >
                <SparkleStar className="w-4 h-4 sm:w-5 sm:h-5" />
              </motion.span>
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: [0, 0.8, 0.4], scale: [0, 1, 0.8] }}
                transition={{ duration: 0.7, delay: 0.36 }}
                className="pointer-events-none absolute -right-12 bottom-3 text-cyan-200 drop-shadow-[0_0_8px_rgba(165,243,252,0.85)]"
              >
                <SparkleStar className="w-3.5 h-3.5" />
              </motion.span>
            </>
          )}

          {/* 3D Glossy Rounded-Square Icon Tile */}
          <motion.div
            initial={{ opacity: 0, scale: 0.52, y: 12 }}
            animate={{
              opacity: exiting ? 0 : 1,
              scale: exiting ? 1.08 : 1,
              y: exiting ? -6 : 0,
            }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[30px] bg-gradient-to-br from-[#0e3f2d] via-[#07261c] to-[#041410] border border-emerald-200/45 shadow-[0_0_55px_rgba(16,185,129,0.55),0_22px_50px_rgba(0,0,0,0.65),inset_0_1.5px_1px_rgba(255,255,255,0.42)] flex items-center justify-center overflow-hidden"
          >
            {/* Top glass bevel sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/18 to-transparent"
            />

            {image ? (
              <div className="relative z-10 w-20 h-20 sm:w-22 sm:h-22 rounded-full bg-white p-1.5 border-2 border-emerald-100/80 shadow-[0_8px_22px_rgba(0,0,0,0.35)] flex items-center justify-center overflow-hidden">
                <img
                  src={image}
                  alt={spokenTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
            ) : (
              <div className="relative z-10 w-18 h-18 sm:w-20 sm:h-20 rounded-full bg-[#F5FAF7] border-2 border-emerald-100 shadow-[0_8px_24px_rgba(0,0,0,0.35)] flex items-center justify-center text-[#053D26]">
                <IconComponent className="w-9 h-9 sm:w-10 sm:h-10" strokeWidth={2.2} />
              </div>
            )}
          </motion.div>
        </div>

        {/* Bold Uppercase Tracked Page Name */}
        <motion.h2
          initial={{ opacity: 0, y: 14, letterSpacing: '0.26em' }}
          animate={{ opacity: exiting ? 0 : 1, y: 0, letterSpacing: '0.16em' }}
          transition={{ duration: 0.36, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="text-2xl sm:text-4xl font-black text-white uppercase tracking-[0.16em] drop-shadow-[0_4px_24px_rgba(16,185,129,0.5)] max-w-[90vw]"
        >
          {displayTitle}
        </motion.h2>

        {/* Brand Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: exiting ? 0 : 0.78, y: 0 }}
          transition={{ duration: 0.32, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-1.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.34em] text-emerald-200/80"
        >
          Karar Matab · Pure Unani Herbs
        </motion.p>

        {/* Live Spoken Caption Line */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: exiting ? 0 : 1, y: 0 }}
          transition={{ duration: 0.32, delay: 0.26, ease: [0.16, 1, 0.3, 1] }}
          className="mt-4 inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-50/90"
        >
          <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 animate-pulse" />
          <span>&ldquo;Opening {spokenTitle}, Sir&rdquo;</span>
        </motion.div>
      </div>

      {/* Bottom-right Subtle Skip Affordance matching the video */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          triggerComplete();
        }}
        className="absolute bottom-5 right-6 z-20 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-100/75 hover:text-white transition-colors cursor-pointer"
      >
        Tap Anywhere to Open &rarr;
      </button>
    </motion.div>
  );
}
