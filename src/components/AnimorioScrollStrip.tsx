import { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { Leaf, ShieldCheck, Sparkles, Truck, Stethoscope, Gift } from 'lucide-react';
import type { SectionPageId } from '../data/catalog';

interface AnimorioScrollStripProps {
  onNavigate?: (page: SectionPageId) => void;
}

const TOP_ITEMS: Array<{ label: string; badge: string; page: SectionPageId; icon: typeof Leaf }> = [
  { label: '100% Pure Jari Bootiyan', badge: 'Unani Certified', page: 'about', icon: Leaf },
  { label: 'Pick Any 3 Custom Basket', badge: 'Save 30%', page: 'custom-baskets', icon: Gift },
  { label: 'Free Hakeem Consultation', badge: 'Live Mizaj Care', page: 'hakeem-consult', icon: Stethoscope },
  { label: 'Pure Himalayan Shilajit', badge: 'Lab Screened', page: 'bestsellers', icon: ShieldCheck },
  { label: 'Nationwide Cash on Delivery', badge: '24H Dispatch', page: 'todays-deals', icon: Truck },
  { label: 'Traditional Copper-Still Arq', badge: 'Fresh Batch', page: 'categories', icon: Sparkles },
];

export function AnimorioScrollStrip({ onNavigate }: AnimorioScrollStripProps) {
  const prefersReduced = useReducedMotion();
  const stripRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: stripRef,
    offset: ['start end', 'end start'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    mass: 0.3,
  });

  // Opposite-direction continuous horizontal scrub driven directly by page scroll
  const rowOneX = useTransform(smoothScroll, [0, 1], ['0%', '-22%']);
  const rowTwoX = useTransform(smoothScroll, [0, 1], ['-22%', '0%']);

  return (
    <section
      ref={stripRef}
      aria-label="Karar Matab herbal guarantees"
      className="relative bg-[#04361D] text-white py-3.5 sm:py-4 border-y border-[#E5C143]/35 overflow-x-clip select-none"
    >
      {/* Subtle radial center highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_100%_at_50%_50%,rgba(229,193,67,0.12)_0%,transparent_70%)]"
      />

      <div className="space-y-2.5 relative">
        {/* Track 1: Scrubs left on scroll */}
        <motion.div
          style={prefersReduced ? undefined : { x: rowOneX }}
          className="flex items-center gap-3 w-max pl-4"
        >
          {[...TOP_ITEMS, ...TOP_ITEMS].map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={`r1-${idx}`}
                type="button"
                whileHover={prefersReduced ? undefined : { y: -3, scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onNavigate?.(item.page)}
                className="group inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/8 hover:bg-[#064E2B] border border-[#E5C143]/35 hover:border-[#E5C143] transition-colors cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Icon className="w-3.5 h-3.5 text-[#E5C143] shrink-0 transition-transform duration-300 group-hover:rotate-12" />
                <span className="text-xs font-bold text-white tracking-tight">{item.label}</span>
                <span className="px-2 py-0.5 rounded-full bg-[#E5C143]/20 text-[#F5CE3A] text-[10px] font-extrabold uppercase tracking-wider">
                  {item.badge}
                </span>
              </motion.button>
            );
          })}
        </motion.div>

        {/* Track 2: Scrubs right on scroll */}
        <motion.div
          style={prefersReduced ? undefined : { x: rowTwoX }}
          className="flex items-center gap-3 w-max pl-2"
        >
          {[...TOP_ITEMS.slice().reverse(), ...TOP_ITEMS.slice().reverse()].map((item, idx) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={`r2-${idx}`}
                type="button"
                whileHover={prefersReduced ? undefined : { y: -3, scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onNavigate?.(item.page)}
                className="group inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#064E2B]/75 hover:bg-[#0A6338] border border-white/15 hover:border-[#E5C143]/80 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#E5C143]" aria-hidden="true" />
                <span className="text-xs font-semibold text-emerald-50">{item.label}</span>
                <Icon className="w-3.5 h-3.5 text-[#E5C143]/85 shrink-0 transition-transform duration-300 group-hover:scale-110" />
              </motion.button>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
