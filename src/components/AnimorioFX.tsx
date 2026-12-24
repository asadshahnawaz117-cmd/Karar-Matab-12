import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import { ArrowUp, Leaf, Sparkles, ShieldCheck, Star } from 'lucide-react';
import { EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';

/* =========================================================================
   1. ANIMORIO CUSTOM MAGNETIC CURSOR (Desktop pointer:fine only)
   ========================================================================= */
export function AnimorioCursor() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [cursorMode, setCursorMode] = useState<'default' | 'pointer' | 'label'>('default');
  const [cursorLabel, setCursorLabel] = useState('');

  const mouseX = useMotionValue(-120);
  const mouseY = useMotionValue(-120);

  const ringX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.4 });
  const ringY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.4 });

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const mq = window.matchMedia('(pointer: fine) and (min-width: 1024px)');
    const update = () => setEnabled(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, [prefersReduced]);

  useEffect(() => {
    if (!enabled) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const labeledEl = target?.closest('[data-cursor]') as HTMLElement | null;
      const interactiveEl = target?.closest('button, a, input, select, textarea, [role="button"]');

      if (labeledEl) {
        const lbl = labeledEl.getAttribute('data-cursor') || '';
        if (lbl) {
          setCursorMode('label');
          setCursorLabel(lbl);
          return;
        }
      }
      if (interactiveEl) {
        setCursorMode('pointer');
        setCursorLabel('');
      } else {
        setCursorMode('default');
        setCursorLabel('');
      }
    };

    const handleLeave = () => setVisible(false);
    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled || prefersReduced) return null;

  const isLabel = cursorMode === 'label';
  const isPointer = cursorMode === 'pointer';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[95] overflow-hidden">
      {/* Trailing magnetic ring / contextual label pill */}
      <motion.div
        style={{ x: ringX, y: ringY }}
        animate={{
          opacity: visible ? 1 : 0,
          width: isLabel ? 64 : isPointer ? 44 : 28,
          height: isLabel ? 64 : isPointer ? 44 : 28,
          scale: pressed ? 0.84 : 1,
          backgroundColor: isLabel
            ? 'rgba(5, 70, 38, 0.9)'
            : isPointer
            ? 'rgba(229, 193, 67, 0.16)'
            : 'rgba(229, 193, 67, 0)',
          borderColor: isLabel
            ? 'rgba(229, 193, 67, 0.95)'
            : isPointer
            ? 'rgba(229, 193, 67, 0.9)'
            : 'rgba(6, 78, 43, 0.45)',
        }}
        transition={{ duration: 0.2, ease: EASE_PRO }}
        className="fixed top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] flex items-center justify-center backdrop-blur-[2px] shadow-[0_0_16px_rgba(229,193,67,0.22)]"
      >
        <AnimatePresence mode="wait">
          {isLabel && cursorLabel && (
            <motion.span
              key={cursorLabel}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.14 }}
              className="text-[10px] font-extrabold tracking-widest uppercase text-[#F5CE3A] leading-none"
            >
              {cursorLabel}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Crisp center dot */}
      <motion.div
        style={{ x: mouseX, y: mouseY }}
        animate={{
          opacity: visible && !isLabel ? 1 : 0,
          scale: pressed ? 0.6 : isPointer ? 1.35 : 1,
        }}
        transition={{ duration: 0.1 }}
        className="fixed top-0 left-0 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E5C143] shadow-[0_0_8px_rgba(229,193,67,0.9)]"
      />
    </div>
  );
}

/* =========================================================================
   2. ANIMORIO FLOATING GOLDEN POLLEN CANVAS (Lightweight, GPU friendly)
   ========================================================================= */
interface PollenParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  twinkleOffset: number;
}

export function AnimorioAmbientCanvas({
  className = '',
  density = 28,
}: {
  className?: string;
  density?: number;
}) {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (prefersReduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const particles: PollenParticle[] = [];
    const initParticles = () => {
      particles.length = 0;
      const count = Math.min(density, Math.max(12, Math.floor((width * height) / 24000)));
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: -0.18 - Math.random() * 0.32,
          r: 1.2 + Math.random() * 2.4,
          alpha: 0.25 + Math.random() * 0.5,
          twinkleOffset: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initParticles();
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const handleMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        pointer.x = e.clientX - rect.left;
        pointer.y = e.clientY - rect.top;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };
    window.addEventListener('pointermove', handleMove, { passive: true });

    const startTime = performance.now();
    const render = (now: number) => {
      const t = (now - startTime) * 0.0015;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        // Gentle pointer repulsion swirl
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 12000 && distSq > 1) {
            const force = (1 - distSq / 12000) * 0.65;
            const dist = Math.sqrt(distSq);
            p.x += (dx / dist) * force;
            p.y += (dy / dist) * force;
          }
        }

        p.x += p.vx + Math.sin(t + p.twinkleOffset) * 0.16;
        p.y += p.vy;

        if (p.y < -10) {
          p.y = height + 8;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 8;
        if (p.x > width + 10) p.x = -8;

        const twinkle = 0.55 + 0.45 * Math.sin(t * 2 + p.twinkleOffset);
        const a = p.alpha * twinkle;

        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.8);
        g.addColorStop(0, `rgba(245, 206, 58, ${a})`);
        g.addColorStop(0.5, `rgba(229, 193, 67, ${a * 0.35})`);
        g.addColorStop(1, 'rgba(229, 193, 67, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', handleMove);
    };
  }, [density, prefersReduced]);

  if (prefersReduced) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}

/* =========================================================================
   3. ANIMORIO SCROLL-VELOCITY KINETIC MARQUEE
   ========================================================================= */
const MARQUEE_PHRASES = [
  { text: 'PURE TIBB-E-UNANI', icon: Leaf },
  { text: 'LAB TESTED BOTANICALS', icon: ShieldCheck },
  { text: 'SMALL-BATCH ARTISANAL', icon: Sparkles },
  { text: 'TRUSTED BY 1,000+ FAMILIES', icon: Star },
  { text: 'COPPER-STILL DISTILLATES', icon: Leaf },
  { text: 'NATIONWIDE CASH ON DELIVERY', icon: ShieldCheck },
];

export function AnimorioVelocityMarquee() {
  const prefersReduced = useReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 42,
    stiffness: 340,
  });

  const skewX = useTransform(smoothVelocity, [-1800, 0, 1800], [-6, 0, 6]);
  const velocityFactor = useTransform(smoothVelocity, [0, 1200], [0, 4.5], {
    clamp: false,
  });
  const directionRef = useRef(-1);

  useAnimationFrame((_, delta) => {
    if (prefersReduced) return;
    const dt = Math.min(delta, 50) / 1000;
    const v = velocityFactor.get();
    if (v < -0.1) directionRef.current = 1;
    else if (v > 0.1) directionRef.current = -1;

    let moveBy = directionRef.current * 4.2 * dt;
    moveBy += directionRef.current * Math.abs(v) * 1.9 * dt;

    let next = baseX.get() + moveBy;
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    baseX.set(next);
  });

  const xPercent = useTransform(baseX, (v) => `${v}%`);

  return (
    <div
      aria-label="Karar Matab heritage ticker"
      className="relative bg-gradient-to-r from-[#032D17] via-[#064E2B] to-[#032D17] border-y border-[#E5C143]/40 py-2.5 sm:py-3 overflow-x-clip select-none"
    >
      <motion.div
        style={prefersReduced ? undefined : { x: xPercent, skewX }}
        className="flex items-center gap-8 sm:gap-12 w-max whitespace-nowrap will-change-transform"
      >
        {[...MARQUEE_PHRASES, ...MARQUEE_PHRASES, ...MARQUEE_PHRASES, ...MARQUEE_PHRASES].map(
          (item, i) => {
            const Icon = item.icon;
            return (
              <div
                key={i}
                className="inline-flex items-center gap-3 text-xs sm:text-sm font-black tracking-[0.16em] text-[#FAF4DF]"
              >
                <Icon className="w-4 h-4 text-[#E5C143] shrink-0" />
                <span>{item.text}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#E5C143]/70 ml-2" aria-hidden="true" />
              </div>
            );
          }
        )}
      </motion.div>
    </div>
  );
}

/* =========================================================================
   4. ANIMORIO SCRAMBLE TEXT (Hover or View-triggered kinetic letter decode)
   ========================================================================= */
const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export function ScrambleLabel({
  text,
  className = '',
  triggerOnView = true,
  triggerOnHover = true,
}: {
  text: string;
  className?: string;
  triggerOnView?: boolean;
  triggerOnHover?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const [display, setDisplay] = useState(text);
  const intervalRef = useRef<number | null>(null);

  const runScramble = useCallback(() => {
    if (prefersReduced) return;
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    let iteration = 0;
    const total = text.length;

    intervalRef.current = window.setInterval(() => {
      const next = text
        .split('')
        .map((char, idx) => {
          if (char === ' ' || char === '·' || char === '—' || char === '(' || char === ')') {
            return char;
          }
          if (idx < iteration) return text[idx];
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join('');
      setDisplay(next);
      iteration += 0.55;
      if (iteration >= total + 1) {
        if (intervalRef.current) window.clearInterval(intervalRef.current);
        setDisplay(text);
      }
    }, 28);
  }, [text, prefersReduced]);

  useEffect(() => {
    if (triggerOnView && inView) {
      runScramble();
    }
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [triggerOnView, inView, runScramble]);

  useEffect(() => {
    setDisplay(text);
  }, [text]);

  return (
    <span
      ref={ref}
      onMouseEnter={triggerOnHover ? runScramble : undefined}
      className={className}
    >
      {display}
    </span>
  );
}

/* =========================================================================
   5. ANIMORIO CLIP-PATH DIRECTIONAL REVEAL
   ========================================================================= */
export function ClipReveal({
  children,
  className = '',
  delay = 0,
  direction = 'up',
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'left' | 'right';
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;

  const hiddenClip =
    direction === 'left'
      ? 'inset(0% 100% 0% 0%)'
      : direction === 'right'
      ? 'inset(0% 0% 0% 100%)'
      : 'inset(100% 0% 0% 0%)';

  return (
    <motion.div
      initial={{ clipPath: hiddenClip, opacity: 0, y: direction === 'up' ? 18 : 0 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.62, delay, ease: EASE_PRO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* =========================================================================
   6. ANIMORIO CONIC BEAM BORDER CARD (Rotating gold edge sweep)
   ========================================================================= */
export function KineticBorderCard({
  children,
  className = '',
  innerClassName = '',
  active = true,
}: {
  children: ReactNode;
  className?: string;
  innerClassName?: string;
  active?: boolean;
}) {
  return (
    <div className={`animorio-beam-wrapper relative rounded-2xl p-[2px] ${active ? 'is-active' : ''} ${className}`}>
      <div className="animorio-beam-rotor" aria-hidden="true" />
      <div className={`relative z-10 rounded-[14px] h-full ${innerClassName}`}>{children}</div>
    </div>
  );
}

/* =========================================================================
   7. ANIMORIO LIQUID RIPPLE CLICK BUTTON
   ========================================================================= */
interface RippleCircle {
  id: number;
  x: number;
  y: number;
  size: number;
}

export function LiquidRippleButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
  dataCursor,
  title,
}: {
  children: ReactNode;
  className?: string;
  onClick?: (e: ReactMouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  dataCursor?: string;
  title?: string;
}) {
  const [ripples, setRipples] = useState<RippleCircle[]>([]);

  const handleClick = (e: ReactMouseEvent<HTMLButtonElement>) => {
    if (!disabled) {
      const rect = e.currentTarget.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 1.9;
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      const id = Date.now() + Math.random();
      setRipples((prev) => [...prev, { id, x, y, size }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 650);
    }
    onClick?.(e);
  };

  return (
    <motion.button
      type={type}
      disabled={disabled}
      title={title}
      data-cursor={dataCursor}
      onClick={handleClick}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.94 }}
      transition={SPRING_BOUNCY}
      className={`relative overflow-hidden ${className}`}
    >
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5 w-full">
        {children}
      </span>
      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          style={{
            left: r.x,
            top: r.y,
            width: r.size,
            height: r.size,
          }}
          className="animorio-ripple-ring pointer-events-none absolute rounded-full bg-[#E5C143]/45"
        />
      ))}
    </motion.button>
  );
}

/* =========================================================================
   8. ANIMORIO FLOATING SCROLL PROGRESS ORBIT (Circular SVG Progress + Top)
   ========================================================================= */
export function ScrollOrbitButton() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
  });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 360);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = useTransform(smoothProgress, [0, 1], [circumference, 0]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          data-cursor="TOP"
          aria-label="Scroll back to top"
          title="Back to top"
          initial={{ opacity: 0, scale: 0.65, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.65, y: 16 }}
          whileHover={prefersReduced ? undefined : { scale: 1.12, y: -3 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_BOUNCY}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-24 right-7 z-40 w-11 h-11 rounded-full bg-[#054626]/95 text-[#E5C143] shadow-xl flex items-center justify-center cursor-pointer backdrop-blur-xs border border-[#E5C143]/30"
        >
          <svg
            width="44"
            height="44"
            viewBox="0 0 44 44"
            className="absolute inset-0 -rotate-90 pointer-events-none"
            aria-hidden="true"
          >
            <circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="rgba(229,193,67,0.22)"
              strokeWidth="2.5"
            />
            <motion.circle
              cx="22"
              cy="22"
              r={radius}
              fill="none"
              stroke="#E5C143"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              style={{ strokeDashoffset }}
            />
          </svg>
          <ArrowUp className="w-4 h-4 relative z-10" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/* =========================================================================
   9. ANIMORIO FLY-TO-CART ARC OVERLAY (Global custom event listener)
   ========================================================================= */
interface FlyingCartToken {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  image?: string;
}

export function triggerCartFlyEvent(sourceEl: HTMLElement | null, image?: string) {
  if (typeof window === 'undefined') return;
  let startX = window.innerWidth / 2;
  let startY = window.innerHeight / 2;
  if (sourceEl) {
    const rect = sourceEl.getBoundingClientRect();
    startX = rect.left + rect.width / 2;
    startY = rect.top + rect.height / 2;
  }
  window.dispatchEvent(
    new CustomEvent('karar:cart-fly', { detail: { startX, startY, image } })
  );
}

export function CartFlyOverlay() {
  const prefersReduced = useReducedMotion();
  const [tokens, setTokens] = useState<FlyingCartToken[]>([]);

  useEffect(() => {
    if (prefersReduced) return;

    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ startX: number; startY: number; image?: string }>).detail;
      if (!detail) return;
      const cartBtn = document.querySelector('[data-cart-target="true"]') as HTMLElement | null;
      const endRect = cartBtn?.getBoundingClientRect();
      const endX = endRect ? endRect.left + endRect.width / 2 : window.innerWidth - 180;
      const endY = endRect ? endRect.top + endRect.height / 2 : 56;

      const id = Date.now() + Math.random();
      setTokens((prev) => [
        ...prev,
        {
          id,
          startX: detail.startX,
          startY: detail.startY,
          endX,
          endY,
          image: detail.image,
        },
      ]);

      window.setTimeout(() => {
        setTokens((prev) => prev.filter((t) => t.id !== id));
      }, 760);
    };

    window.addEventListener('karar:cart-fly', handler);
    return () => window.removeEventListener('karar:cart-fly', handler);
  }, [prefersReduced]);

  if (prefersReduced) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] overflow-hidden">
      <AnimatePresence>
        {tokens.map((t) => {
          const midX = (t.startX + t.endX) / 2;
          const midY = Math.min(t.startY, t.endY) - 110;
          return (
            <motion.div
              key={t.id}
              initial={{
                x: t.startX - 20,
                y: t.startY - 20,
                scale: 1,
                opacity: 1,
                rotate: 0,
              }}
              animate={{
                x: [t.startX - 20, midX - 20, t.endX - 20],
                y: [t.startY - 20, midY - 20, t.endY - 20],
                scale: [1, 1.15, 0.25],
                opacity: [1, 1, 0.2],
                rotate: [0, 12, 24],
              }}
              exit={{ opacity: 0, scale: 0 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 left-0 w-10 h-10 rounded-full bg-white border-2 border-[#E5C143] shadow-[0_6px_22px_rgba(229,193,67,0.65)] overflow-hidden flex items-center justify-center"
            >
              {t.image ? (
                <img
                  src={t.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-0.5"
                />
              ) : (
                <Leaf className="w-5 h-5 text-[#064E2B]" />
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
