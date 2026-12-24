import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { KararLeafMark } from './Icons';

interface HologramIntroOverlayProps {
  onComplete: () => void;
}

interface ParticleNode {
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  pulseOffset: number;
  colorType: 'emerald' | 'mint' | 'gold';
}

const NAME_LETTERS = [
  { char: 'A', delay: 0.55, startX: -72, startY: -36 },
  { char: 's', delay: 0.84, startX: -20, startY: 40 },
  { char: 'a', delay: 1.12, startX: 28, startY: -40 },
  { char: 'd', delay: 1.38, startX: 76, startY: 36 },
];

const SUBTITLE_CHARS = 'Web Developer'.split('');

export function HologramIntroOverlay({ onComplete }: HologramIntroOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const completedRef = useRef(false);
  const [phase, setPhase] = useState<'constellation' | 'assemble' | 'finale' | 'exiting'>(
    'constellation'
  );

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setPhase('exiting');
    setTimeout(() => {
      onComplete();
    }, 520);
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = setTimeout(finishIntro, 1400);
      return () => clearTimeout(quickTimer);
    }

    const assembleTimer = setTimeout(() => {
      setPhase('assemble');
    }, 1780);

    const finaleTimer = setTimeout(() => {
      setPhase('finale');
    }, 2650);

    const endTimer = setTimeout(() => {
      finishIntro();
    }, 4850);

    return () => {
      clearTimeout(assembleTimer);
      clearTimeout(finaleTimer);
      clearTimeout(endTimer);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const startTime = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const nodeCount = window.innerWidth < 640 ? 48 : 68;
    const nodes: ParticleNode[] = Array.from({ length: nodeCount }, (_, idx) => {
      const angle = Math.random() * Math.PI * 2;
      const spread = 45 + Math.random() * (window.innerWidth < 640 ? 110 : 175);
      const heightSpread = (Math.random() - 0.5) * (window.innerWidth < 640 ? 150 : 210);
      return {
        ox: Math.cos(angle) * spread,
        oy: heightSpread,
        oz: Math.sin(angle) * spread,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.18,
        vz: (Math.random() - 0.5) * 0.22,
        radius: 1.4 + Math.random() * 2.2,
        pulseOffset: Math.random() * Math.PI * 2,
        colorType: idx % 9 === 0 ? 'gold' : idx % 3 === 0 ? 'mint' : 'emerald',
      };
    });

    const renderFrame = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const cx = w / 2;
      const cy = h / 2 - 10;

      ctx.clearRect(0, 0, w, h);

      const rotY = elapsedSec * 0.44;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);

      const convergeFactor =
        elapsedSec < 0.6
          ? 0.4 + (elapsedSec / 0.6) * 0.6
          : elapsedSec > 2.5
          ? Math.max(0.55, 1 - (elapsedSec - 2.5) * 0.14)
          : 1;

      const projected: Array<{
        x: number;
        y: number;
        z: number;
        r: number;
        alpha: number;
        colorType: ParticleNode['colorType'];
      }> = [];

      const focal = 420;

      for (let i = 0; i < nodes.length; i += 1) {
        const n = nodes[i];
        n.ox += n.vx;
        n.oy += n.vy;
        n.oz += n.vz;

        if (Math.abs(n.ox) > 210) n.vx *= -1;
        if (Math.abs(n.oy) > 130) n.vy *= -1;
        if (Math.abs(n.oz) > 210) n.vz *= -1;

        const rx = (n.ox * cosR - n.oz * sinR) * convergeFactor;
        const rz = (n.ox * sinR + n.oz * cosR) * convergeFactor;
        const ry = n.oy * convergeFactor;

        const scale = focal / (focal + rz + 190);
        const sx = cx + rx * scale;
        const sy = cy + ry * scale;
        const pulse = 0.68 + 0.32 * Math.sin(elapsedSec * 3.4 + n.pulseOffset);

        projected.push({
          x: sx,
          y: sy,
          z: rz,
          r: Math.max(0.9, n.radius * scale * 1.15),
          alpha: Math.min(1, Math.max(0.25, scale * pulse)),
          colorType: n.colorType,
        });
      }

      const maxLinkDist = w < 640 ? 78 : 108;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < projected.length; i += 1) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j += 1) {
          const b = projected[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < maxLinkDist * maxLinkDist) {
            const dist = Math.sqrt(distSq);
            const lineAlpha = (1 - dist / maxLinkDist) * 0.42 * Math.min(a.alpha, b.alpha);
            ctx.strokeStyle = `rgba(34, 229, 132, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < projected.length; i += 1) {
        const p = projected[i];
        const fill =
          p.colorType === 'gold'
            ? `rgba(245, 206, 58, ${p.alpha.toFixed(3)})`
            : p.colorType === 'mint'
            ? `rgba(167, 243, 208, ${p.alpha.toFixed(3)})`
            : `rgba(34, 229, 132, ${p.alpha.toFixed(3)})`;

        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor =
          p.colorType === 'gold' ? 'rgba(245, 206, 58, 0.85)' : 'rgba(34, 229, 132, 0.9)';
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(renderFrame);
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <AnimatePresence>
      <motion.div
        key="karar-hologram-intro"
        initial={{ opacity: 1 }}
        animate={{ opacity: phase === 'exiting' ? 0 : 1, scale: phase === 'exiting' ? 1.03 : 1 }}
        transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden select-none"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, #08291E 0%, #04131E 48%, #020810 100%)',
        }}
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
        />

        <motion.div
          initial={{ opacity: 0, scaleY: 0.2 }}
          animate={{ opacity: [0.25, 0.55, 0.35], scaleY: 1 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none absolute w-[260px] sm:w-[420px] h-[340px] sm:h-[420px] rounded-full bg-gradient-to-t from-[#22E584]/20 via-[#10B981]/8 to-[#22E584]/15 blur-2xl"
        />

        {/* Top Concentric Hologram HUD Ring */}
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 0.85, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.25, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none relative w-[270px] sm:w-[440px] md:w-[520px] h-[80px] sm:h-[110px] -mb-4 flex items-center justify-center"
          style={{ transform: 'perspective(850px) rotateX(68deg)' }}
        >
          <motion.svg
            viewBox="0 0 400 400"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 22, ease: 'linear' }}
            className="w-[240px] sm:w-[360px] h-[240px] sm:h-[360px] drop-shadow-[0_0_12px_rgba(34,229,132,0.75)]"
          >
            <circle
              cx="200"
              cy="200"
              r="185"
              fill="none"
              stroke="#22E584"
              strokeWidth="1.4"
              strokeOpacity="0.45"
            />
            <circle
              cx="200"
              cy="200"
              r="158"
              fill="none"
              stroke="#34D399"
              strokeWidth="2.5"
              strokeDasharray="28 18 10 18"
              strokeOpacity="0.7"
            />
            <circle
              cx="200"
              cy="200"
              r="122"
              fill="none"
              stroke="#E5C143"
              strokeWidth="1.5"
              strokeDasharray="16 24"
              strokeOpacity="0.55"
            />
          </motion.svg>
        </motion.div>

        {/* Central Stage: First "Asad Web Developer" emerges from dots, then Website Logo & Name lock in at finale */}
        <div className="relative z-10 flex flex-col items-center justify-center px-4 text-center my-1">
          {/* Glowing Website Circular Logo + KARAR MATAB Banner (converges cleanly at finale like video 00:05) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.35, y: 18 }}
            animate={
              phase === 'finale' || phase === 'exiting'
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.45, y: 18 }
            }
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center mb-3 sm:mb-4"
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white border-4 border-[#34D399] flex items-center justify-center shadow-[0_0_40px_rgba(52,211,153,0.95),0_0_80px_rgba(34,229,132,0.5)]">
              <KararLeafMark className="w-12 h-12 sm:w-14 sm:h-14" />
            </div>
            <div className="mt-2.5 px-5 py-1.5 rounded-xl bg-[#07291A]/90 border border-[#34D399]/60 shadow-[0_0_24px_rgba(34,229,132,0.45)]">
              <div className="text-base sm:text-xl font-extrabold tracking-[0.22em] uppercase text-white">
                KARAR <span className="text-[#4ADE80]">MATAB</span>
              </div>
              <div className="text-[9px] sm:text-[10px] font-bold tracking-[0.28em] uppercase text-emerald-200/90 mt-0.5">
                Pure Unani Herbal Care
              </div>
            </div>
          </motion.div>

          {/* Developer Signature: Asad Web Developer */}
          <motion.div
            animate={
              phase === 'assemble' || phase === 'finale'
                ? { scale: [1.03, 1], filter: 'drop-shadow(0 0 24px rgba(34, 229, 132, 0.78))' }
                : { filter: 'drop-shadow(0 0 14px rgba(34, 229, 132, 0.45))' }
            }
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-3.5"
          >
            {/* "Asad" letters burst out from dots one by one & join together */}
            <div
              className={`flex items-baseline justify-center transition-all duration-700 ${
                phase === 'assemble' || phase === 'finale'
                  ? 'gap-0 tracking-tight'
                  : 'gap-2 sm:gap-3 tracking-wide'
              }`}
            >
              {NAME_LETTERS.map((item, idx) => (
                <motion.span
                  key={`${item.char}-${idx}`}
                  initial={{
                    opacity: 0,
                    scale: 0.15,
                    x: item.startX,
                    y: item.startY,
                    filter: 'blur(8px)',
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    x: 0,
                    y: 0,
                    filter: 'blur(0px)',
                  }}
                  transition={{
                    duration: 0.68,
                    delay: item.delay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="inline-block font-serif text-4xl sm:text-6xl md:text-7xl font-bold bg-gradient-to-b from-white via-emerald-200 to-[#34D399] bg-clip-text text-transparent"
                >
                  {item.char}
                </motion.span>
              ))}
            </div>

            {/* "Web Developer" emerges directly with Asad */}
            <div className="flex flex-wrap items-center justify-center">
              {SUBTITLE_CHARS.map((ch, idx) => (
                <motion.span
                  key={`${ch}-${idx}`}
                  initial={{
                    opacity: 0,
                    y: idx % 2 === 0 ? 18 : -16,
                    scale: 0.3,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                  }}
                  transition={{
                    duration: 0.4,
                    delay: 1.55 + idx * 0.045,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`inline-block text-lg sm:text-3xl md:text-4xl font-extrabold tracking-wide text-[#65D01E] drop-shadow-[0_0_12px_rgba(101,208,30,0.65)] ${
                    ch === ' ' ? 'w-2 sm:w-3' : ''
                  }`}
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </motion.span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.6, delay: 1.75, ease: 'easeOut' }}
            className="mt-2.5 h-[2px] w-48 sm:w-72 bg-gradient-to-r from-transparent via-[#65D01E] to-transparent shadow-[0_0_12px_rgba(101,208,30,0.8)]"
          />
        </div>

        {/* Bottom Concentric Hologram Emitter Platform */}
        <motion.div
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none relative w-[300px] sm:w-[490px] md:w-[580px] h-[100px] sm:h-[130px] -mt-3 flex items-center justify-center"
          style={{ transform: 'perspective(850px) rotateX(70deg)' }}
        >
          <div className="absolute w-32 sm:w-44 h-32 sm:h-44 rounded-full bg-radial from-[#4ADE80]/80 via-[#10B981]/30 to-transparent blur-md" />

          <motion.svg
            viewBox="0 0 400 400"
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 18, ease: 'linear' }}
            className="w-[290px] sm:w-[440px] h-[290px] sm:h-[440px] drop-shadow-[0_0_14px_rgba(34,229,132,0.85)]"
          >
            <circle
              cx="200"
              cy="200"
              r="192"
              fill="none"
              stroke="#22E584"
              strokeWidth="1.5"
              strokeOpacity="0.6"
            />
            <circle
              cx="200"
              cy="200"
              r="168"
              fill="none"
              stroke="#34D399"
              strokeWidth="3"
              strokeDasharray="36 16 14 16"
              strokeOpacity="0.8"
            />
            <circle
              cx="200"
              cy="200"
              r="138"
              fill="none"
              stroke="#22E584"
              strokeWidth="1.4"
              strokeDasharray="6 12"
              strokeOpacity="0.7"
            />
            <circle
              cx="200"
              cy="200"
              r="102"
              fill="none"
              stroke="#65D01E"
              strokeWidth="2"
              strokeDasharray="24 22"
              strokeOpacity="0.7"
            />
            <circle
              cx="200"
              cy="200"
              r="62"
              fill="none"
              stroke="#6EE7B7"
              strokeWidth="2"
              strokeOpacity="0.85"
            />
          </motion.svg>
        </motion.div>

        <button
          type="button"
          onClick={finishIntro}
          className="anim-button-cycle absolute bottom-5 right-5 z-20 px-4 py-1.5 rounded-full border text-xs font-bold tracking-wider transition-transform hover:scale-105 cursor-pointer shadow-lg"
        >
          Skip &rarr;
        </button>
      </motion.div>
    </AnimatePresence>
  );
}
