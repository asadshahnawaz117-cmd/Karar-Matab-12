import { motion, useReducedMotion } from 'motion/react';
import { SPRING_BOUNCY } from './MotionPrimitives';

interface FloatingWhatsAppButtonProps {
  onClick: () => void;
}

export function FloatingWhatsAppButton({ onClick }: FloatingWhatsAppButtonProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div className="fixed bottom-6 left-5 z-50 flex items-center">
      {!prefersReduced && (
        <span
          aria-hidden="true"
          className="anim-whatsapp-pulse pointer-events-none absolute inset-0 rounded-full bg-[#25D366]"
        />
      )}
      <motion.button
        type="button"
        onClick={onClick}
        whileHover={prefersReduced ? undefined : { scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.92 }}
        transition={SPRING_BOUNCY}
        aria-label="Order or Chat on WhatsApp"
        title="Order on WhatsApp"
        className="relative flex items-center gap-2 px-3.5 py-3 sm:px-4 sm:py-3 rounded-full bg-[#054626] hover:bg-[#075E34] text-white border-2 border-[#E5C143] shadow-xl cursor-pointer transition-colors"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="w-5 h-5 text-[#25D366] fill-current shrink-0"
        >
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.78 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.85 9.85 0 0 0 12.04 2Zm5.77 14.12c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.14-.96-.32-1.65-.62-2.9-1.25-4.8-4.18-4.94-4.37-.15-.19-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36h.56c.18 0 .43-.07.67.51.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
        </svg>
        <span className="hidden sm:inline text-xs font-bold tracking-tight whitespace-nowrap">
          WhatsApp
        </span>
      </motion.button>
    </div>
  );
}
