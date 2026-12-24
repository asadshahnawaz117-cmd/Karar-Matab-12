import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Mic } from 'lucide-react';
import { EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';
import { KararLeafMark } from './Icons';

import { speakPhrase } from '../lib/speech';

interface FloatingAIAssistantProps {
  onOpenVoiceSearch?: () => void;
}

const PARROT_BUTTON_STYLE = 'bg-[#054626] border-[#E5C143]/75 text-white';

export function FloatingAIAssistant({ onOpenVoiceSearch }: FloatingAIAssistantProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleAssistantClick = () => {
    if (!isExpanded) {
      setIsExpanded(true);
      speakPhrase('Hello sir, I can help you');
    } else {
      if (onOpenVoiceSearch) {
        onOpenVoiceSearch();
      }
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 12 }}
            transition={{ duration: 0.25, ease: EASE_PRO }}
            className="mb-3 w-72 sm:w-80 rounded-2xl bg-white border border-stone-200 shadow-2xl p-4 text-stone-800 relative z-10"
          >
            {/* Close button */}
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              aria-label="Close assistant"
              className="absolute top-3 right-3 w-6 h-6 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-500 hover:text-stone-800 flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#064E2B] text-[#E5C143] flex items-center justify-center shrink-0 shadow-sm border border-[#E5C143]">
                <KararLeafMark className="w-6 h-6 text-[#E5C143]" />
              </div>
              <div className="min-w-0 pr-4">
                <div className="text-xs font-bold text-[#064E2B] uppercase tracking-wider">
                  Karar Matab AI Assistant
                </div>
                <p className="text-sm font-semibold text-stone-900 mt-0.5">
                  &ldquo;Hello sir, I can help you&rdquo;
                </p>
                <p className="text-[11px] text-stone-500 mt-1 leading-snug">
                  Click the button below to search herbal remedies by voice or ask anything!
                </p>
              </div>
            </div>

            {onOpenVoiceSearch && (
              <button
                type="button"
                onClick={() => {
                  setIsExpanded(false);
                  onOpenVoiceSearch();
                }}
                className="anim-button-cycle mt-3 w-full py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Start Voice Remedy Search</span>
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Pill / Circle Button with 3-color 2-second cycle */}
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        transition={SPRING_BOUNCY}
        onClick={handleAssistantClick}
        aria-label="Karar Matab AI Assistant"
        className={`group relative flex items-center justify-center transition-all duration-300 shadow-xl cursor-pointer ${
          isExpanded
            ? 'px-5 py-3 rounded-full border-2 ' + PARROT_BUTTON_STYLE
            : 'w-14 h-14 rounded-full border-2 ' + PARROT_BUTTON_STYLE
        }`}
      >
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#E5C143] border-2 border-white animate-ping" />
        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#E5C143] border-2 border-white" />

        <div className="flex items-center gap-2">
          <span className="w-9 h-9 rounded-full bg-white/95 border border-[#064E2B]/15 flex items-center justify-center shadow-xs shrink-0">
            <KararLeafMark className="w-7 h-7" />
          </span>
          {isExpanded && (
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: 'auto' }}
              className="text-xs font-bold whitespace-nowrap overflow-hidden"
            >
              Hello sir, I can help you
            </motion.span>
          )}
        </div>
      </motion.button>
    </div>
  );
}
