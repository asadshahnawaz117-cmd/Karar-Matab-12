import { useEffect, useId, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';
import { Leaf } from 'lucide-react';
import { EASE_PRO } from './MotionPrimitives';

export interface FrostRevealImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  variant?: 'card' | 'circle' | 'hero';
  delay?: number;
  duration?: number;
  replayOnScroll?: boolean;
  replayKey?: string | number;
  hoverZoom?: boolean;
}

/**
 * Computes a wavy horizontal contour across [0..100]% width centered around levelPct.
 * Used identically for both CSS clip-path and the glowing frost melt edge path so
 * the crystalline curtain and wavy rim align down to the sub-pixel.
 */
function buildWaveStrings(levelPct: number, phase: number) {
  const steps = 14;
  const polyPoints: string[] = ['0% 0%', '100% 0%'];
  const pathPoints: string[] = [];

  for (let i = steps; i >= 0; i--) {
    const x = (i / steps) * 100;
    const t = x / 100;
    const wave =
      Math.sin(t * Math.PI * 2.3 + phase) * 3.6 +
      Math.cos(t * Math.PI * 4.6 - phase * 0.7) * 1.45;
    const y = Math.max(-6, Math.min(108, levelPct + wave));
    polyPoints.push(`${x.toFixed(1)}% ${y.toFixed(2)}%`);
  }

  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * 100;
    const t = x / 100;
    const wave =
      Math.sin(t * Math.PI * 2.3 + phase) * 3.6 +
      Math.cos(t * Math.PI * 4.6 - phase * 0.7) * 1.45;
    const y = Math.max(-6, Math.min(108, levelPct + wave));
    pathPoints.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(2)}`);
  }

  return {
    clipPolygon: `polygon(${polyPoints.join(', ')})`,
    wavePathD: pathPoints.join(' '),
  };
}

/**
 * Renders the underlying image veiled in a translucent frosted icy-glass crystal overlay
 * (with feathery frost corners, subtle drifting frost specks, and a soft blur) that sweeps
 * clear from bottom to top along a wavy organic defrost line when scrolled into view.
 */
export function FrostRevealImage({
  src,
  alt,
  className = '',
  imgClassName = '',
  variant = 'card',
  delay = 0.08,
  duration = 1.05,
  replayOnScroll = true,
  replayKey,
  hoverZoom = false,
}: FrostRevealImageProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const frostCurtainRef = useRef<HTMLDivElement>(null);
  const waveRimPathRef = useRef<SVGPathElement>(null);
  const waveGlowPathRef = useRef<SVGPathElement>(null);
  const waveRimSvgRef = useRef<SVGSVGElement>(null);
  const hasPlayedOnceRef = useRef(false);
  const [imgError, setImgError] = useState(false);

  const uniqueId = useId().replace(/:/g, '');
  const phase = (uniqueId.charCodeAt(uniqueId.length - 1) || 1) * 0.65;

  const isInView = useInView(containerRef, {
    once: !replayOnScroll,
    amount: variant === 'hero' ? 0.1 : 0.16,
  });

  useEffect(() => {
    setImgError(false);
  }, [src]);

  useEffect(() => {
    const curtain = frostCurtainRef.current;
    const rimSvg = waveRimSvgRef.current;
    const rimPath = waveRimPathRef.current;
    const glowPath = waveGlowPathRef.current;

    if (!curtain || !rimSvg || !rimPath || !glowPath) return;

    if (prefersReduced) {
      curtain.style.opacity = '0';
      curtain.style.visibility = 'hidden';
      rimSvg.style.opacity = '0';
      return;
    }

    if (!isInView) {
      // Reset frost veil silently when scrolled off-screen so scrolling back replays the reveal
      if (replayOnScroll) {
        const init = buildWaveStrings(108, phase);
        curtain.style.visibility = 'visible';
        curtain.style.opacity = '1';
        curtain.style.clipPath = init.clipPolygon;
        rimPath.setAttribute('d', init.wavePathD);
        glowPath.setAttribute('d', init.wavePathD);
        rimSvg.style.opacity = '0';
      }
      return;
    }

    if (!replayOnScroll && hasPlayedOnceRef.current) {
      return;
    }

    const startState = buildWaveStrings(108, phase);
    curtain.style.visibility = 'visible';
    curtain.style.opacity = '1';
    curtain.style.clipPath = startState.clipPolygon;
    rimPath.setAttribute('d', startState.wavePathD);
    glowPath.setAttribute('d', startState.wavePathD);
    rimSvg.style.opacity = '0';

    let animControls: ReturnType<typeof animate> | null = null;

    const timer = window.setTimeout(() => {
      hasPlayedOnceRef.current = true;
      rimSvg.style.opacity = '1';

      animControls = animate(108, -12, {
        duration,
        ease: EASE_PRO,
        onUpdate: (val) => {
          const dynamicPhase = phase + (108 - val) * 0.025;
          const { clipPolygon, wavePathD } = buildWaveStrings(val, dynamicPhase);
          curtain.style.clipPath = clipPolygon;
          rimPath.setAttribute('d', wavePathD);
          glowPath.setAttribute('d', wavePathD);

          // Fade out curtain and melt rim smoothly right as it clears the top edge
          if (val < 8) {
            const fade = Math.max(0, (val + 12) / 20);
            curtain.style.opacity = fade.toFixed(3);
            rimSvg.style.opacity = fade.toFixed(3);
          } else {
            curtain.style.opacity = '1';
            rimSvg.style.opacity = '0.95';
          }
        },
        onComplete: () => {
          curtain.style.opacity = '0';
          curtain.style.visibility = 'hidden';
          rimSvg.style.opacity = '0';
        },
      });
    }, Math.max(40, delay * 1000));

    return () => {
      window.clearTimeout(timer);
      if (animControls) {
        animControls.stop();
      }
    };
  }, [isInView, prefersReduced, replayOnScroll, replayKey, delay, duration, phase]);

  const isCircle = variant === 'circle';
  const isHero = variant === 'hero';

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${isCircle ? 'rounded-full' : ''} ${className}`}
    >
      {imgError ? (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#DCEEE1]/70 text-[#064E2B] p-2">
          <Leaf className="w-6 h-6 opacity-70" />
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`${imgClassName} ${
            hoverZoom ? 'transition-transform duration-300 ease-out group-hover:scale-110' : ''
          }`}
        />
      )}

      {!prefersReduced && (
        <>
          {/* Frosted crystal glass curtain with corner fern crystals & soft icy mist */}
          <div
            ref={frostCurtainRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-10 overflow-hidden ${
              isCircle ? 'rounded-full' : 'rounded-[inherit]'
            } ${
              isHero
                ? '[mask-image:radial-gradient(ellipse_88%_88%_at_center,black_55%,transparent_98%)]'
                : ''
            }`}
            style={{
              willChange: 'clip-path, opacity',
              backdropFilter: isHero
                ? 'blur(7px) saturate(1.15)'
                : isCircle
                ? 'blur(5px) saturate(1.12)'
                : 'blur(7.5px) saturate(1.15)',
              WebkitBackdropFilter: isHero
                ? 'blur(7px) saturate(1.15)'
                : isCircle
                ? 'blur(5px) saturate(1.12)'
                : 'blur(7.5px) saturate(1.15)',
              background: isHero
                ? 'radial-gradient(circle at 50% 45%, rgba(226,244,255,0.22) 0%, rgba(242,250,255,0.52) 68%, rgba(255,255,255,0.68) 100%)'
                : 'radial-gradient(circle at 50% 48%, rgba(232,243,252,0.26) 0%, rgba(240,247,255,0.54) 58%, rgba(255,255,255,0.78) 100%)',
              boxShadow: isHero
                ? 'none'
                : 'inset 0 0 18px rgba(255, 255, 255, 0.85), inset 0 0 4px rgba(215, 236, 255, 0.7)',
            }}
          >
            {/* Feathery crystalline frost needles clinging from corners & perimeter */}
            <svg
              viewBox="0 0 200 200"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full opacity-90"
            >
              <defs>
                <radialGradient id={`frost-edge-${uniqueId}`} cx="50%" cy="50%" r="70%">
                  <stop offset="52%" stopColor="rgba(255,255,255,0)" />
                  <stop offset="85%" stopColor="rgba(244,250,255,0.45)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0.9)" />
                </radialGradient>
              </defs>
              <rect width="200" height="200" fill={`url(#frost-edge-${uniqueId})`} />

              {/* Top-left crystalline frost fern */}
              <g stroke="rgba(255,255,255,0.88)" strokeLinecap="round" fill="none">
                <path d="M 0 0 L 42 36 M 12 10 L 30 6 M 22 19 L 44 17 M 14 12 L 8 31 M 25 21 L 20 42" strokeWidth="1.4" />
                <path d="M 0 22 L 32 14 M 0 40 L 24 30 M 22 0 L 14 28 M 42 0 L 34 22" strokeWidth="1" opacity="0.72" />
                <path d="M 6 6 L 56 26 M 18 14 L 38 38 M 8 28 L 28 48" strokeWidth="0.85" opacity="0.6" />
              </g>

              {/* Top-right crystalline frost fern */}
              <g stroke="rgba(255,255,255,0.88)" strokeLinecap="round" fill="none">
                <path d="M 200 0 L 158 36 M 188 10 L 170 6 M 178 19 L 156 17 M 186 12 L 192 31 M 175 21 L 180 42" strokeWidth="1.4" />
                <path d="M 200 22 L 168 14 M 200 40 L 176 30 M 178 0 L 186 28 M 158 0 L 166 22" strokeWidth="1" opacity="0.72" />
                <path d="M 194 6 L 144 26 M 182 14 L 162 38 M 192 28 L 172 48" strokeWidth="0.85" opacity="0.6" />
              </g>

              {/* Bottom-left crystalline frost fern */}
              <g stroke="rgba(255,255,255,0.86)" strokeLinecap="round" fill="none">
                <path d="M 0 200 L 44 162 M 13 189 L 32 194 M 24 180 L 46 183 M 14 188 L 9 168 M 26 178 L 21 156" strokeWidth="1.4" />
                <path d="M 0 176 L 34 185 M 0 156 L 24 168 M 24 200 L 15 170 M 45 200 L 35 176" strokeWidth="1" opacity="0.7" />
              </g>

              {/* Bottom-right crystalline frost fern */}
              <g stroke="rgba(255,255,255,0.86)" strokeLinecap="round" fill="none">
                <path d="M 200 200 L 156 162 M 187 189 L 168 194 M 176 180 L 154 183 M 186 188 L 191 168 M 174 178 L 179 156" strokeWidth="1.4" />
                <path d="M 200 176 L 166 185 M 200 156 L 176 168 M 176 200 L 185 170 M 155 200 L 165 176" strokeWidth="1" opacity="0.7" />
              </g>

              {/* Soft frosty ice specks & tiny 6-point crystal star */}
              <circle cx="58" cy="48" r="2.2" fill="rgba(255,255,255,0.85)" />
              <circle cx="144" cy="64" r="1.8" fill="rgba(255,255,255,0.75)" />
              <circle cx="96" cy="112" r="2.6" fill="rgba(255,255,255,0.8)" />
              <circle cx="48" cy="138" r="1.9" fill="rgba(255,255,255,0.7)" />
              <circle cx="152" cy="144" r="2.2" fill="rgba(255,255,255,0.75)" />
              <g stroke="rgba(255,255,255,0.85)" strokeWidth="1" strokeLinecap="round">
                <path d="M 74 72 L 74 84 M 69 75 L 79 81 M 79 75 L 69 81" />
                <path d="M 128 38 L 128 48 M 124 40.5 L 132 45.5 M 132 40.5 L 124 45.5" />
              </g>
            </svg>
          </div>

          {/* Luminous wavy melt boundary gliding up along the exact clip-path contour */}
          <svg
            ref={waveRimSvgRef}
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className={`pointer-events-none absolute inset-0 z-10 w-full h-full ${
              isCircle ? 'rounded-full' : 'rounded-[inherit]'
            }`}
            style={{ opacity: 0 }}
          >
            <path
              ref={waveGlowPathRef}
              d="M 0 105 L 100 105"
              fill="none"
              stroke="rgba(218, 240, 255, 0.55)"
              strokeWidth="4.2"
              vectorEffect="non-scaling-stroke"
            />
            <path
              ref={waveRimPathRef}
              d="M 0 105 L 100 105"
              fill="none"
              stroke="rgba(255, 255, 255, 0.92)"
              strokeWidth="1.6"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </>
      )}
    </div>
  );
}
