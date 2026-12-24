import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

export const EASE_PRO = [0.16, 1, 0.3, 1] as const;
export const SPRING_SNAPPY = { type: 'spring', stiffness: 420, damping: 28 } as const;
export const SPRING_BOUNCY = { type: 'spring', stiffness: 360, damping: 20 } as const;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.08,
} as const;

export function ScrollProgressHairline() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#E5C143] via-[#FFF0A8] to-[#D8B135] origin-left z-50 pointer-events-none shadow-[0_0_8px_rgba(229,193,67,0.55)]"
    />
  );
}

interface RevealBlockProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  x?: number;
  scale?: number;
}

export function RevealBlock({
  children,
  className = '',
  delay = 0,
  y = 26,
  x = 0,
  scale = 0.965,
}: RevealBlockProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y, x, scale }}
      whileInView={{ opacity: 1, y: 0, x: 0, scale: 1 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.52, delay, ease: EASE_PRO }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface KineticHeadingProps {
  text: string;
  as?: 'h1' | 'h2' | 'h3' | 'span';
  className?: string;
  accentWord?: string;
  accentClassName?: string;
  delay?: number;
  wordStagger?: number;
  wordDuration?: number;
  immediate?: boolean;
}

export function KineticHeading({
  text,
  as = 'h2',
  className = '',
  accentWord,
  accentClassName = 'text-[#064E2B]',
  delay = 0,
  wordStagger = 0.045,
  wordDuration = 0.48,
  immediate = false,
}: KineticHeadingProps) {
  const prefersReduced = useReducedMotion();
  const words = text.trim().split(/\s+/);
  const Tag = as;

  if (prefersReduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag className={className}>
      {words.map((word, idx) => {
        const isAccent =
          accentWord && word.toLowerCase().includes(accentWord.toLowerCase());
        return (
          <span
            key={`${word}-${idx}`}
            className="inline-block overflow-hidden align-bottom pl-[0.08em] -ml-[0.08em] pr-[0.14em] pt-[0.06em] -mt-[0.06em] pb-[0.14em] -mb-[0.14em] mr-[0.12em] last:mr-0"
          >
            <motion.span
              className={`inline-block ${isAccent ? accentClassName : ''}`}
              initial={{ y: '115%', opacity: 0, scale: 0.94 }}
              {...(immediate
                ? { animate: { y: '0%', opacity: 1, scale: 1 } }
                : {
                    whileInView: { y: '0%', opacity: 1, scale: 1 },
                    viewport: VIEWPORT_ONCE,
                  })}
              transition={{
                duration: wordDuration,
                delay: delay + idx * wordStagger,
                ease: EASE_PRO,
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </Tag>
  );
}

interface StaggerGridProps {
  children: ReactNode;
  className?: string;
  stagger?: number;
}

export function StaggerGrid({
  children,
  className = '',
  stagger = 0.065,
}: StaggerGridProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren: 0.04,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
  id?: string;
}

export function StaggerItem({ children, className = '', id }: StaggerItemProps) {
  return (
    <motion.div
      id={id}
      variants={{
        hidden: { opacity: 0, y: 26, scale: 0.93 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.48, ease: EASE_PRO },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  id?: string;
  maxTilt?: number;
  lift?: number;
  glareColor?: string;
}

export function TiltCard({
  children,
  className = '',
  id,
  maxTilt = 8,
  lift = -8,
  glareColor = 'rgba(229, 193, 67, 0.22)',
}: TiltCardProps) {
  const prefersReduced = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const glareXRaw = useMotionValue(50);
  const glareYRaw = useMotionValue(50);
  const glareOpacityRaw = useMotionValue(0);

  const rotateX = useSpring(rotateXRaw, { stiffness: 320, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 320, damping: 24 });
  const glareOpacity = useSpring(glareOpacityRaw, { stiffness: 260, damping: 26 });

  const glareBg = useMotionTemplate`radial-gradient(240px circle at ${glareXRaw}% ${glareYRaw}%, ${glareColor}, transparent 72%)`;
  const borderGlowBg = useMotionTemplate`radial-gradient(210px circle at ${glareXRaw}% ${glareYRaw}%, rgba(229, 193, 67, 0.72), rgba(6, 78, 43, 0.25) 45%, transparent 72%)`;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rotateXRaw.set((0.5 - py) * (maxTilt * 2));
    rotateYRaw.set((px - 0.5) * (maxTilt * 2));
    glareXRaw.set(px * 100);
    glareYRaw.set(py * 100);
    glareOpacityRaw.set(1);
  };

  const handleMouseLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    glareOpacityRaw.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      id={id}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      whileHover={prefersReduced ? undefined : { y: lift, scale: 1.022 }}
      transition={{ duration: 0.22, ease: EASE_PRO }}
      style={
        prefersReduced
          ? undefined
          : {
              transformPerspective: 1000,
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
      }
      className={`relative animorio-card-host ${className}`}
    >
      {children}
      {!prefersReduced && (
        <>
          <span aria-hidden="true" className="animorio-shine-clip">
            <span className="animorio-shine-layer" />
          </span>
          <motion.div
            aria-hidden="true"
            style={{ background: glareBg, opacity: glareOpacity }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-20"
          />
          <motion.div
            aria-hidden="true"
            style={{
              background: borderGlowBg,
              opacity: glareOpacity,
              padding: '1.5px',
              WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
            className="pointer-events-none absolute inset-0 rounded-[inherit] z-20"
          />
        </>
      )}
    </motion.div>
  );
}

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  ariaLabel?: string;
  title?: string;
  strength?: number;
  dataCursor?: string;
}

export function MagneticButton({
  children,
  className = '',
  onClick,
  type = 'button',
  disabled = false,
  ariaLabel,
  title,
  strength = 6,
  dataCursor,
}: MagneticButtonProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const xRaw = useMotionValue(0);
  const yRaw = useMotionValue(0);
  const x = useSpring(xRaw, { stiffness: 360, damping: 20 });
  const y = useSpring(yRaw, { stiffness: 360, damping: 20 });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    xRaw.set(dx * strength);
    yRaw.set(dy * strength);
  };

  const handleLeave = () => {
    xRaw.set(0);
    yRaw.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      data-cursor={dataCursor}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={prefersReduced ? undefined : { x, y }}
      whileHover={prefersReduced ? undefined : { scale: 1.035 }}
      whileTap={{ scale: 0.95 }}
      transition={SPRING_SNAPPY}
      className={`anim-sheen-btn ${className}`}
    >
      {children}
    </motion.button>
  );
}

interface AnimatedCounterProps {
  to: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
  formatLocale?: boolean;
}

export function AnimatedCounter({
  to,
  suffix = '',
  prefix = '',
  duration = 1.25,
  className = '',
  formatLocale = false,
}: AnimatedCounterProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const [val, setVal] = useState(prefersReduced ? to : 0);

  useEffect(() => {
    if (prefersReduced) {
      setVal(to);
      return;
    }
    if (!isInView) return;
    const controls = animate(0, to, {
      duration,
      ease: EASE_PRO,
      onUpdate: (latest) => setVal(Math.round(latest)),
    });
    return () => controls.stop();
  }, [isInView, to, duration, prefersReduced]);

  const formatted = formatLocale ? val.toLocaleString() : String(val);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function AnimatedCheckmark({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <motion.circle
        cx="24"
        cy="24"
        r="20"
        stroke="currentColor"
        strokeWidth="2.5"
        initial={{ pathLength: 0, opacity: 0.3 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.42, ease: EASE_PRO }}
      />
      <motion.path
        d="M15.5 24.5L21.5 30.5L33 18.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.32, delay: 0.22, ease: EASE_PRO }}
      />
    </svg>
  );
}

/**
 * Animorio-style kinetic rolling text hover micro-interaction:
 * Primary label glides upward while a duplicate accent label slides in smoothly.
 */
export function KineticHoverText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={`animorio-roll-text ${className}`}>
      <span className="animorio-roll-inner">
        <span className="animorio-roll-primary">{text}</span>
        <span className="animorio-roll-clone" aria-hidden="true">
          {text}
        </span>
      </span>
    </span>
  );
}

/**
 * Animorio-style scroll-driven continuous depth & perspective stage.
 * Scrubs smooth scale + vertical glide directly from viewport scroll position.
 */
export function ScrollDepthStage({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'end start'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    mass: 0.35,
  });

  const scale = useTransform(smoothProgress, [0, 0.22, 0.78, 1], [0.965, 1, 1, 0.985]);
  const y = useTransform(smoothProgress, [0, 0.25, 0.85, 1], [20, 0, 0, -10]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={stageRef} className={className}>
      <motion.div style={{ scale, y, willChange: 'transform' }}>{children}</motion.div>
    </div>
  );
}
