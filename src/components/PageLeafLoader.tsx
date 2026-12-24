import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { KararLeafMark } from './Icons';

interface PageLeafLoaderProps {
  onComplete: () => void;
}

export function PageLeafLoader({ onComplete }: PageLeafLoaderProps) {
  const prefersReduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const holdMs = prefersReduced ? 220 : 950;
    const fadeMs = prefersReduced ? 180 : 380;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, holdMs);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, holdMs + fadeMs);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete, prefersReduced]);

  return (
    <motion.div
      role="status"
      aria-label="Loading Karar Matab"
      initial={{ opacity: 1 }}
      animate={{ opacity: exiting ? 0 : 1 }}
      transition={{ duration: prefersReduced ? 0.18 : 0.38, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAF4DF] text-[#054626] select-none pointer-events-auto"
    >
      <div className="relative flex items-center justify-center">
        {!prefersReduced && (
          <motion.span
            aria-hidden="true"
            animate={{ scale: [0.92, 1.18, 0.92], opacity: [0.35, 0.65, 0.35] }}
            transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
            className="absolute w-24 h-24 rounded-full border-2 border-[#054626]/25 bg-[#054626]/5"
          />
        )}

        <motion.div
          initial={{ scale: 0.72, opacity: 0 }}
          animate={
            prefersReduced
              ? { scale: 1, opacity: 1 }
              : {
                  scale: [0.85, 1.06, 1],
                  rotate: [-8, 6, 0],
                  opacity: 1,
                }
          }
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative w-18 h-18 rounded-full bg-white border-2 border-[#E5C143] shadow-lg flex items-center justify-center"
        >
          <KararLeafMark className="w-11 h-11" />
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="mt-3 text-center"
      >
        <p className="text-sm font-extrabold tracking-wide text-[#054626]">Karar Matab</p>
        <p className="text-[11px] font-medium text-[#064E2B]/75">Pure Unani Hikmat</p>
      </motion.div>
    </motion.div>
  );
}
