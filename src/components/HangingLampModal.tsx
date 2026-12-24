import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sun, Moon, Sparkles } from 'lucide-react';
import { EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';

interface HangingLampModalProps {
  isOpen: boolean;
  isLightsOn: boolean;
  onToggleLights: () => void;
  onClose: () => void;
}

// Crisp mechanical lamp switch audio synthesized via Web Audio API (zero external files)
function playLampSwitchSound(turningOn: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // High snap into quick decay, realistic pull-chain snap
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(turningOn ? 960 : 720, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 420 : 280, ctx.currentTime + 0.045);

    gain.gain.setValueAtTime(0.32, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  } catch {
    // Ignore if audio permissions block
  }
}

export function HangingLampModal({
  isOpen,
  isLightsOn,
  onToggleLights,
  onClose,
}: HangingLampModalProps) {
  const [chainPulling, setChainPulling] = useState(false);

  const handlePullChain = () => {
    setChainPulling(true);
    playLampSwitchSound(!isLightsOn);
    onToggleLights();

    setTimeout(() => {
      setChainPulling(false);
    }, 450);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop with smooth blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm cursor-pointer"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 24 }}
            transition={{ duration: 0.32, ease: EASE_PRO }}
            className={`relative w-full max-w-[340px] sm:max-w-[360px] rounded-3xl p-6 sm:p-7 shadow-2xl overflow-hidden border transition-colors duration-500 z-10 flex flex-col items-center select-none ${
              isLightsOn
                ? 'bg-gradient-to-b from-[#FFFDF9] via-[#FAF6ED] to-[#F5EFE1] text-[#16241B] border-stone-200 shadow-[0_25px_60px_rgba(0,0,0,0.35)]'
                : 'bg-gradient-to-b from-[#16221A] via-[#101913] to-[#0A120D] text-white border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.7)]'
            }`}
          >
            {/* Top Close Button */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.15, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_BOUNCY}
              onClick={onClose}
              aria-label="Close lamp control"
              className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                isLightsOn
                  ? 'bg-stone-100 hover:bg-stone-200 text-stone-600 hover:text-stone-900'
                  : 'bg-white/10 hover:bg-white/20 text-stone-300 hover:text-white'
              }`}
            >
              <X className="w-4 h-4" />
            </motion.button>

            {/* Ceiling Canopy Wire */}
            <div className="w-[3px] h-6 bg-gradient-to-b from-stone-400 to-stone-600 rounded-full" />

            {/* Lamp Pendant Fixture */}
            <div className="relative flex flex-col items-center mt-[-2px]">
              {/* Brass Collar */}
              <div className="w-7 h-2.5 rounded-sm bg-gradient-to-r from-[#C9A227] via-[#F5D86A] to-[#B38F1E] shadow-xs" />

              {/* Conical Lampshade */}
              <div className="relative">
                <svg
                  width="132"
                  height="52"
                  viewBox="0 0 132 52"
                  fill="none"
                  className="drop-shadow-md transition-all duration-500"
                >
                  <path
                    d="M38 4L4 48H128L94 4H38Z"
                    fill={isLightsOn ? '#064E2B' : '#0B2917'}
                    stroke={isLightsOn ? '#E5C143' : '#2A4A35'}
                    strokeWidth="1.5"
                  />
                  {/* Glossy highlight streak on the shade */}
                  <path
                    d="M48 8L30 44H42L56 8H48Z"
                    fill="white"
                    fillOpacity={isLightsOn ? '0.14' : '0.06'}
                  />
                  {/* Brass bottom lip */}
                  <path
                    d="M4 48H128V51C128 51.5 127.5 52 127 52H5C4.5 52 4 51.5 4 51V48Z"
                    fill="#E5C143"
                  />
                </svg>

                {/* Glowing Bulb inside socket */}
                <div
                  className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-8 h-6 rounded-full transition-all duration-400 ${
                    isLightsOn
                      ? 'bg-gradient-to-b from-[#FFFBE6] to-[#FFD84D] shadow-[0_0_24px_#FFD84D]'
                      : 'bg-[#2A3B30] opacity-60'
                  }`}
                />
              </div>

              {/* Radiant Light Beam Cone */}
              <div className="relative w-full flex justify-center pointer-events-none">
                <motion.div
                  initial={false}
                  animate={{
                    opacity: isLightsOn ? 1 : 0,
                    scale: isLightsOn ? 1 : 0.75,
                  }}
                  transition={{ duration: 0.45, ease: EASE_PRO }}
                  className="w-56 h-40 bg-[radial-gradient(ellipse_at_top,rgba(255,225,100,0.55)_0%,rgba(255,200,60,0.22)_45%,transparent_75%)] blur-md mt-1"
                />
              </div>

              {/* Interactive Hanging Beaded Pull-Chain */}
              <div className="relative -mt-36 z-20 flex flex-col items-center">
                <motion.div
                  drag="y"
                  dragConstraints={{ top: 0, bottom: 36 }}
                  dragElastic={0.25}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 16 || info.velocity.y > 120) {
                      handlePullChain();
                    }
                  }}
                  animate={
                    chainPulling
                      ? { y: [0, 26, -5, 0] }
                      : {
                          y: [0, 2, 0],
                          rotate: [0, 0.6, 0, -0.6, 0],
                        }
                  }
                  transition={
                    chainPulling
                      ? { duration: 0.42, ease: EASE_PRO }
                      : { repeat: Infinity, duration: 4.5, ease: 'easeInOut' }
                  }
                  onClick={handlePullChain}
                  title="Click or pull chain to toggle lights"
                  className="cursor-pointer group flex flex-col items-center pt-1 pb-3 px-3 focus:outline-none"
                >
                  {/* Beads line */}
                  <div className="flex flex-col items-center gap-[3px]">
                    {[...Array(9)].map((_, i) => (
                      <span
                        key={i}
                        className={`w-1.5 h-1.5 rounded-full shadow-xs transition-colors ${
                          isLightsOn
                            ? 'bg-gradient-to-b from-[#FFF2B2] via-[#E5C143] to-[#B89218] group-hover:scale-125'
                            : 'bg-gradient-to-b from-[#D4AF37] via-[#997B1A] to-[#66520F] group-hover:scale-125'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Brass Teardrop Pull Handle Ball */}
                  <motion.div
                    whileHover={{ scale: 1.25 }}
                    whileTap={{ scale: 0.9 }}
                    className={`mt-1 w-4 h-6 rounded-b-full rounded-t-sm shadow-md transition-all flex items-center justify-center ${
                      isLightsOn
                        ? 'bg-gradient-to-b from-[#FFE885] via-[#E5C143] to-[#B08A12] ring-2 ring-[#FFF5C0]/60'
                        : 'bg-gradient-to-b from-[#D4AF37] via-[#A8871E] to-[#6E550B] ring-1 ring-white/20'
                    }`}
                  >
                    <span className="w-1 h-1 rounded-full bg-white/70" />
                  </motion.div>
                </motion.div>
              </div>
            </div>

            {/* Status Information */}
            <div className="mt-8 text-center relative z-20">
              <motion.div
                key={isLightsOn ? 'title-on' : 'title-off'}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="flex items-center justify-center gap-2"
              >
                {isLightsOn ? (
                  <Sun className="w-6 h-6 text-[#F5CE3A] animate-spin-slow" />
                ) : (
                  <Moon className="w-6 h-6 text-[#E5C143] fill-current" />
                )}
                <h3 className="text-2xl font-extrabold tracking-tight">
                  {isLightsOn ? 'Lights on' : 'Lights off'}
                </h3>
              </motion.div>

              <p
                className={`text-xs mt-1.5 transition-colors ${
                  isLightsOn ? 'text-stone-600' : 'text-stone-300'
                }`}
              >
                {isLightsOn
                  ? 'Pull the chain to dim the room'
                  : 'Pull the chain to light the room'}
              </p>
            </div>

            {/* Click to pull CTA button */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_BOUNCY}
              onClick={handlePullChain}
              className="anim-button-cycle mt-5 w-full py-2.5 px-4 rounded-xl border text-xs font-bold transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isLightsOn ? 'Switch to Night Mode (Moon)' : 'Switch to Day Mode (Sun)'}
              </span>
            </motion.button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
