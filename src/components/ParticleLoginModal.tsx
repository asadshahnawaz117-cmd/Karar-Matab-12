import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { KararLeafMark } from './Icons';
import { EASE_PRO, SPRING_BOUNCY } from './MotionPrimitives';
import { speakSignInGuide } from '../lib/speech';

interface ParticleLoginModalProps {
  isOpen: boolean;
  name: string;
  email: string;
  submitting: boolean;
  error: string | null;
  showGoogleOption?: boolean;
  googleSigningIn?: boolean;
  onNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => Promise<string | null>;
  onGoogleSignIn?: () => Promise<string | null>;
  onClose: () => void;
}

type SequencePhase = 'form' | 'animating' | 'revealed';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
}

interface GalaxyPoint {
  x: number;
  y: number;
  hue: number;
  sat: number;
  light: number;
}

interface TextTarget {
  x: number;
  y: number;
  hue: number;
  sat: number;
  light: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  // Rotating mini-page shard properties (Stage 1)
  isShard: boolean;
  shardW: number;
  shardH: number;
  shardAngle: number;
  shardSpin: number;
  // Stage 2 central cloud swirl
  gatherRadius: number;
  gatherTheta: number;
  gatherSpin: number;
  // Stage 3 spinning 2-arm + crescent cosmic fan coordinates (pre-tilt galaxy plane)
  gx: number;
  gy: number;
  gHue: number;
  gSat: number;
  gLight: number;
  // Stage 4 user-name particle letter target
  tx: number;
  ty: number;
  tHue: number;
  tSat: number;
  tLight: number;
  hasTextTarget: boolean;
  // Base shard hue
  sHue: number;
  sSat: number;
  sLight: number;
  size: number;
  alpha: number;
}

/**
 * Generates dense sculpted coordinates for the exact cosmic pinwheel/fan galaxy:
 * soft pink-white oval core + electric cyan double inner spiral rings +
 * 2 broad sweeping purple/magenta curved fan blades + 2 trailing crescent hooks.
 */
function buildFanGalaxyTargets(radius: number, count: number): GalaxyPoint[] {
  const size = Math.max(300, Math.floor(radius * 2.8));
  const off = document.createElement('canvas');
  off.width = size;
  off.height = size;
  const ctx = off.getContext('2d');
  if (!ctx) return [];

  const c = size / 2;
  ctx.clearRect(0, 0, size, size);

  // 1. Bright core ellipse
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(c, c, radius * 0.22, radius * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Crisp electric-cyan double inner spiral arms
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = Math.max(5, radius * 0.065);
  ctx.lineCap = 'round';
  for (let arm = 0; arm < 2; arm++) {
    ctx.beginPath();
    const baseOffset = arm * Math.PI;
    for (let t = 0; t <= 1; t += 0.02) {
      const ang = baseOffset + t * Math.PI * 2.15;
      const rad = radius * (0.17 + t * 0.34);
      const px = c + Math.cos(ang) * rad;
      const py = c + Math.sin(ang) * rad;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // 3. Broad sweeping purple/violet fan-blade wings flaring outward on opposite ends
  for (let arm = 0; arm < 2; arm++) {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(arm * Math.PI);
    ctx.fillStyle = '#c084fc';

    // Upper-right sweeping broad fan blade
    ctx.beginPath();
    ctx.moveTo(radius * 0.3, -radius * 0.02);
    ctx.bezierCurveTo(
      radius * 0.56,
      -radius * 0.14,
      radius * 0.9,
      -radius * 0.62,
      radius * 1.18,
      -radius * 0.32
    );
    ctx.bezierCurveTo(
      radius * 1.24,
      -radius * 0.04,
      radius * 0.88,
      radius * 0.15,
      radius * 0.58,
      radius * 0.08
    );
    ctx.bezierCurveTo(
      radius * 0.44,
      radius * 0.05,
      radius * 0.36,
      radius * 0.02,
      radius * 0.3,
      -radius * 0.02
    );
    ctx.closePath();
    ctx.fill();

    // Secondary swept crescent hook wing
    ctx.beginPath();
    ctx.moveTo(radius * 0.38, radius * 0.24);
    ctx.bezierCurveTo(
      radius * 0.64,
      radius * 0.54,
      radius * 0.96,
      radius * 0.64,
      radius * 1.06,
      radius * 0.34
    );
    ctx.bezierCurveTo(
      radius * 0.9,
      radius * 0.22,
      radius * 0.62,
      radius * 0.18,
      radius * 0.38,
      radius * 0.24
    );
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  const data = ctx.getImageData(0, 0, size, size).data;
  const pts: GalaxyPoint[] = [];
  const step = radius < 170 ? 2 : 3;

  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const idx = (y * size + x) * 4;
      const alpha = data[idx + 3];
      if (alpha > 80) {
        const dx = x - c;
        const dy = y - c;
        const dist = Math.hypot(dx, dy);
        const norm = Math.min(1, dist / radius);

        let hue = 278;
        let sat = 88;
        let light = 68;
        if (norm < 0.22) {
          // Luminous warm white-pink core
          hue = 330;
          sat = 55;
          light = 91;
        } else if (norm < 0.49) {
          // Electric cyan inner spiral
          hue = 192 + (norm - 0.22) * 90;
          sat = 96;
          light = 74;
        } else {
          // Vivid purple / violet / magenta fan blades
          hue = 266 + (norm - 0.49) * 52;
          sat = 88;
          light = 67;
        }

        pts.push({
          x: dx + (Math.random() - 0.5) * 3.5,
          y: dy + (Math.random() - 0.5) * 3.5,
          hue,
          sat,
          light,
        });
      }
    }
  }

  for (let i = pts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pts[i], pts[j]] = [pts[j], pts[i]];
  }

  if (pts.length === 0) {
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      const rr = (i % 100) * (radius / 100);
      return { x: Math.cos(a) * rr, y: Math.sin(a) * rr, hue: 268, sat: 88, light: 70 };
    });
  }

  const result: GalaxyPoint[] = [];
  for (let i = 0; i < count; i++) {
    const base = pts[i % pts.length];
    result.push({
      x: base.x + (Math.random() - 0.5) * 4,
      y: base.y + (Math.random() - 0.5) * 4,
      hue: base.hue,
      sat: base.sat,
      light: base.light,
    });
  }
  return result;
}

/**
 * Builds high-density 3-tier monumental particle text targets for the signed-in user's name
 * (like MUHAMMAD / ANEES / 05IT) plus a soft glowing bloom canvas underneath.
 */
function buildTextTargetsAndGlow(
  displayName: string,
  width: number,
  height: number,
  maxPoints: number
): { targets: TextTarget[]; glowCanvas: HTMLCanvasElement } {
  const off = document.createElement('canvas');
  off.width = Math.max(320, Math.floor(width));
  off.height = Math.max(240, Math.floor(height));
  const ctx = off.getContext('2d');

  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = off.width;
  glowCanvas.height = off.height;
  const gCtx = glowCanvas.getContext('2d');

  if (!ctx) {
    return { targets: [], glowCanvas };
  }

  const clean = displayName.trim().toUpperCase() || 'KARAR MATAB';
  const words = clean.split(/\s+/).filter(Boolean);

  // Build 3 balanced monumental lines (top kicker + huge centerpiece + bold lower line)
  let lineSpecs: Array<{ text: string; scale: number }>;
  if (words.length === 1) {
    lineSpecs = [
      { text: 'WELCOME', scale: 0.62 },
      { text: words[0], scale: 1.0 },
      { text: 'KARAR MATAB', scale: 0.7 },
    ];
  } else if (words.length === 2) {
    lineSpecs = [
      { text: 'WELCOME', scale: 0.62 },
      { text: words[0], scale: 1.08 },
      { text: words[1], scale: 0.92 },
    ];
  } else {
    lineSpecs = [
      { text: words[0], scale: 0.72 },
      { text: words[1], scale: 1.06 },
      { text: words.slice(2).join(' '), scale: 0.86 },
    ];
  }

  const maxAllowedWidth = off.width * (off.width < 640 ? 0.88 : 0.72);
  let baseFontSize = off.width < 640 ? 64 : 108;

  ctx.clearRect(0, 0, off.width, off.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Fit base font size so all lines fit cleanly with generous stroke thickness
  for (let pass = 0; pass < 10; pass++) {
    let fits = true;
    for (const spec of lineSpecs) {
      const fs = Math.max(22, Math.floor(baseFontSize * spec.scale));
      ctx.font = `900 ${fs}px "Plus Jakarta Sans", "Outfit", system-ui, -apple-system, sans-serif`;
      if (ctx.measureText(spec.text).width > maxAllowedWidth) {
        fits = false;
        break;
      }
    }
    if (fits || baseFontSize <= 28) break;
    baseFontSize = Math.floor(baseFontSize * 0.9);
  }

  const computedLines = lineSpecs.map((spec) => ({
    text: spec.text,
    fontSize: Math.max(22, Math.floor(baseFontSize * spec.scale)),
  }));
  const totalBlockHeight = computedLines.reduce((sum, l) => sum + l.fontSize * 1.12, 0);
  const centerY = off.height * (off.height < 680 ? 0.31 : 0.34);
  let cursorY = centerY - totalBlockHeight * 0.5;

  computedLines.forEach((l) => {
    const lineH = l.fontSize * 1.12;
    cursorY += lineH * 0.5;
    ctx.font = `900 ${l.fontSize}px "Plus Jakarta Sans", "Outfit", system-ui, -apple-system, sans-serif`;
    ctx.fillText(l.text, off.width / 2, cursorY);
    cursorY += lineH * 0.5;
  });

  if (gCtx) {
    const grad = gCtx.createLinearGradient(off.width * 0.18, 0, off.width * 0.82, 0);
    grad.addColorStop(0, 'rgba(56, 232, 255, 0.92)');
    grad.addColorStop(0.5, 'rgba(139, 148, 255, 0.92)');
    grad.addColorStop(1, 'rgba(240, 128, 232, 0.92)');
    gCtx.textAlign = 'center';
    gCtx.textBaseline = 'middle';
    gCtx.fillStyle = grad;
    gCtx.shadowColor = 'rgba(167, 139, 250, 0.95)';
    gCtx.shadowBlur = 22;

    let gCursorY = centerY - totalBlockHeight * 0.5;
    computedLines.forEach((l) => {
      const lineH = l.fontSize * 1.12;
      gCursorY += lineH * 0.5;
      gCtx.font = `900 ${l.fontSize}px "Plus Jakarta Sans", "Outfit", system-ui, -apple-system, sans-serif`;
      gCtx.fillText(l.text, off.width / 2, gCursorY);
      gCursorY += lineH * 0.5;
    });
  }

  const imgData = ctx.getImageData(0, 0, off.width, off.height).data;
  const step = 2;
  const rawPts: TextTarget[] = [];

  let minX = off.width;
  let maxX = 0;
  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      if (imgData[(y * off.width + x) * 4 + 3] > 110) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }
  const spanX = Math.max(1, maxX - minX);

  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const alpha = imgData[(y * off.width + x) * 4 + 3];
      if (alpha > 110) {
        const ratio = Math.max(0, Math.min(1, (x - minX) / spanX));
        const hue = 190 + ratio * 120;
        rawPts.push({
          x: x + (Math.random() - 0.5) * 1.6,
          y: y + (Math.random() - 0.5) * 1.6,
          hue,
          sat: 94,
          light: 72 + (Math.random() - 0.5) * 10,
        });
      }
    }
  }

  for (let i = rawPts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rawPts[i], rawPts[j]] = [rawPts[j], rawPts[i]];
  }

  return {
    targets: rawPts.slice(0, maxPoints),
    glowCanvas,
  };
}

export function ParticleLoginModal({
  isOpen,
  name,
  email,
  submitting,
  error,
  showGoogleOption = false,
  googleSigningIn = false,
  onNameChange,
  onEmailChange,
  onSubmit,
  onGoogleSignIn,
  onClose,
}: ParticleLoginModalProps) {
  const [phase, setPhase] = useState<SequencePhase>('form');
  const [focusedField, setFocusedField] = useState<'name' | 'email' | null>(null);
  const [signedInDisplayName, setSignedInDisplayName] = useState('');
  const [reducedMotionMode, setReducedMotionMode] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const rafRef = useRef<number | null>(null);
  const autoCloseTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const starsRef = useRef<Star[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const glowCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRectRef = useRef<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: 380,
    height: 400,
  });
  const animStartRef = useRef<number>(0);
  const phaseRef = useRef<SequencePhase>('form');
  const hasSpokenGuideRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearTimers = useCallback(() => {
    if (autoCloseTimerRef.current !== null) {
      window.clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      particlesRef.current = [];
      glowCanvasRef.current = null;
      setPhase('form');
      setSignedInDisplayName('');
      hasSpokenGuideRef.current = false;
      return;
    }

    setPhase('form');
    setSignedInDisplayName('');
    if (!hasSpokenGuideRef.current) {
      hasSpokenGuideRef.current = true;
      speakSignInGuide();
    }
    const focusTimer = window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 180);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      clearTimers();
    };
  }, [isOpen, onClose, clearTimers]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (starsRef.current.length === 0) {
        const count = w < 640 ? 95 : 170;
        starsRef.current = Array.from({ length: count }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.35 + 0.3,
          alpha: Math.random() * 0.65 + 0.2,
          speed: Math.random() * 1.4 + 0.5,
          phase: Math.random() * Math.PI * 2,
        }));
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const render = (now: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const tSec = now * 0.001;

      ctx.clearRect(0, 0, w, h);

      // Deep cosmic background glow
      const bgGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.42,
        20,
        w * 0.5,
        h * 0.48,
        Math.max(w, h) * 0.74
      );
      bgGrad.addColorStop(
        0,
        phaseRef.current === 'form' ? 'rgba(14, 26, 52, 0.38)' : 'rgba(26, 22, 58, 0.44)'
      );
      bgGrad.addColorStop(0.55, 'rgba(9, 13, 28, 0.26)');
      bgGrad.addColorStop(1, 'rgba(5, 7, 14, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Twinkling starfield
      for (const s of starsRef.current) {
        const twinkle = 0.55 + 0.45 * Math.sin(tSec * s.speed + s.phase);
        ctx.fillStyle = `rgba(226, 238, 255, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const particles = particlesRef.current;
      if (particles.length > 0 && phaseRef.current !== 'form') {
        const elapsed = (now - animStartRef.current) * 0.001;
        const rect = cardRectRef.current;
        const rcx = rect.left + rect.width * 0.5;
        const rcy = rect.top + rect.height * 0.5;
        const galaxyCy = h * (elapsed < 4.35 ? 0.43 : 0.34);
        const cx = w * 0.5;

        // 0.00s - 0.16s: Bright flash across the dissolving card rectangle
        if (elapsed < 0.16) {
          const flashAlpha = (1 - elapsed / 0.16) * 0.75;
          ctx.save();
          ctx.fillStyle = `rgba(235, 228, 255, ${flashAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.roundRect(rect.left, rect.top, rect.width, rect.height, 20);
          ctx.fill();
          ctx.restore();
        }

        // 0.00s - 1.25s: Concentric shockwave rings (matching frame 2)
        if (elapsed < 1.25) {
          const ringAlpha = Math.max(0, 1 - elapsed / 1.25) * 0.45;
          const r1 = 90 + elapsed * 380;
          const r2 = 45 + elapsed * 240;

          ctx.save();
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = `rgba(186, 220, 255, ${ringAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(rcx, rcy, r1, 0, Math.PI * 2);
          ctx.stroke();

          ctx.lineWidth = 1.6;
          ctx.strokeStyle = `rgba(216, 180, 254, ${(ringAlpha * 0.85).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(rcx, rcy, r2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Subtle luminous core mist behind the spiral galaxy (gentle alpha so spiral rings pop sharply)
        if (elapsed >= 1.1 && elapsed < 4.35) {
          const coreAlpha =
            elapsed < 2.05
              ? Math.min(1, (elapsed - 1.1) / 0.5) * 0.42
              : elapsed < 3.9
                ? 0.28
                : Math.max(0, (4.35 - elapsed) / 0.45) * 0.28;

          const coreRadius = Math.min(w, h) * 0.22;
          const coreGlow = ctx.createRadialGradient(cx, galaxyCy, 4, cx, galaxyCy, coreRadius);
          coreGlow.addColorStop(0, `rgba(255, 238, 252, ${coreAlpha.toFixed(3)})`);
          coreGlow.addColorStop(0.35, `rgba(205, 180, 255, ${(coreAlpha * 0.45).toFixed(3)})`);
          coreGlow.addColorStop(1, 'rgba(139, 92, 246, 0)');
          ctx.fillStyle = coreGlow;
          ctx.beginPath();
          ctx.arc(cx, galaxyCy, coreRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Spin angle for Stage 3 tilted 3D fan-blade galaxy
        const fanSpinAngle = Math.max(0, elapsed - 2.05) * 1.35;
        const cosFan = Math.cos(fanSpinAngle);
        const sinFan = Math.sin(fanSpinAngle);

        // Pre-baked soft aura glow under particle letters during Stage 4
        if (elapsed >= 4.75 && glowCanvasRef.current) {
          const haloAlpha = Math.min(0.28, (elapsed - 4.75) * 0.34);
          ctx.save();
          ctx.globalAlpha = haloAlpha;
          ctx.drawImage(glowCanvasRef.current, 0, 0, w, h);
          ctx.restore();
        }

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          let drawHue = p.sHue;
          let drawSat = p.sSat;
          let drawLight = p.sLight;

          if (elapsed < 1.15) {
            // Stage 1: Shatter outward like dense mini-pages & glowing dust (matching image 2)
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.935;
            p.vy *= 0.935;
            p.shardAngle += p.shardSpin;

            if (p.isShard) {
              const shrink = elapsed > 0.9 ? 1 - (elapsed - 0.9) / 0.25 : 1;
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(p.shardAngle);
              ctx.scale(shrink, shrink);
              ctx.fillStyle = `hsla(${drawHue}, ${drawSat}%, ${drawLight}%, 0.88)`;
              ctx.fillRect(-p.shardW * 0.5, -p.shardH * 0.5, p.shardW, p.shardH);
              ctx.strokeStyle = 'rgba(255,255,255,0.52)';
              ctx.lineWidth = 0.7;
              ctx.strokeRect(-p.shardW * 0.5, -p.shardH * 0.5, p.shardW, p.shardH);
              ctx.restore();
              continue;
            }
          } else if (elapsed < 2.05) {
            // Stage 2: Pull rapidly inward into swirling white-lavender central cloud
            const gatherT = (elapsed - 1.15) / 0.9;
            const theta = p.gatherTheta + (elapsed - 1.15) * p.gatherSpin;
            const tightR = p.gatherRadius * (1 - gatherT * 0.35);
            const targetX = cx + Math.cos(theta) * tightR;
            const targetY = galaxyCy + Math.sin(theta) * tightR * 0.54;
            p.x += (targetX - p.x) * 0.14;
            p.y += (targetY - p.y) * 0.14;
            drawHue = p.gHue;
            drawSat = 86;
            drawLight = 76;
          } else if (elapsed < 4.25) {
            // Stage 3: Sculpt & spin the sweeping cosmic Fan Galaxy (matching image 3)
            const rx = p.gx * cosFan - p.gy * sinFan;
            const ry = p.gx * sinFan + p.gy * cosFan;
            const targetGx = cx + rx;
            const targetGy = galaxyCy + ry * 0.55;
            const fanEase = elapsed < 2.6 ? 0.12 : 0.2;
            p.x += (targetGx - p.x) * fanEase;
            p.y += (targetGy - p.y) * fanEase;
            drawHue = p.gHue;
            drawSat = p.gSat;
            drawLight = p.gLight;
          } else if (elapsed < 4.65) {
            // Stage 3.5: Colorful bloom upward into text letter field
            const burstT = (elapsed - 4.25) / 0.4;
            const dx = p.x - cx;
            const dy = p.y - galaxyCy;
            const push = (1 - burstT) * 3.2;
            const dist = Math.hypot(dx, dy) || 1;
            p.x += (dx / dist) * push;
            p.y += (dy / dist) * push - 1.4;
            drawHue = p.tHue;
            drawSat = p.tSat;
            drawLight = 78;
          } else {
            // Stage 4: Lock sharply into sparkling Cyan -> Blue -> Purple -> Pink User Name letters
            const morphElapsed = elapsed - 4.65;
            drawHue = p.tHue;
            drawSat = p.tSat;
            drawLight = p.tLight;

            if (p.hasTextTarget) {
              const ease = morphElapsed < 0.9 ? 0.16 : 0.25;
              const shimmerX = morphElapsed > 0.95 ? Math.sin(tSec * 2.5 + i * 0.17) * 0.36 : 0;
              const shimmerY = morphElapsed > 0.95 ? Math.cos(tSec * 2.1 + i * 0.21) * 0.36 : 0;
              p.x += (p.tx + shimmerX - p.x) * ease;
              p.y += (p.ty + shimmerY - p.y) * ease;
            } else {
              const a = p.gatherTheta + elapsed * (p.gatherSpin * 0.26);
              const haloX = cx + Math.cos(a) * (p.gatherRadius * 1.48);
              const haloY = h * 0.34 + Math.sin(a) * (p.gatherRadius * 0.62);
              p.x += (haloX - p.x) * 0.05;
              p.y += (haloY - p.y) * 0.05;
              p.alpha = Math.max(0.14, p.alpha * 0.99);
            }
          }

          ctx.fillStyle = `hsla(${drawHue}, ${drawSat}%, ${drawLight}%, ${p.alpha})`;
          ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        }
      }

      rafRef.current = requestAnimationFrame(render);
    };

    rafRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [isOpen]);

  const launchParticleCelebration = useCallback(
    (displayName: string) => {
      setSignedInDisplayName(displayName);
      clearTimers();

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setReducedMotionMode(prefersReduced);

      if (prefersReduced) {
        setPhase('revealed');
        autoCloseTimerRef.current = window.setTimeout(() => {
          onClose();
        }, 5200);
        return;
      }

      const w = window.innerWidth;
      const h = window.innerHeight;
      const rect = cardRef.current?.getBoundingClientRect() ?? {
        left: w * 0.5 - 190,
        top: h * 0.5 - 200,
        width: 380,
        height: 400,
      };
      cardRectRef.current = {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
      };

      const totalCount = w < 640 ? 3200 : 4800;
      const galaxyRadius = Math.min(w * 0.42, h * 0.35, 310);
      const galaxyPts = buildFanGalaxyTargets(galaxyRadius, totalCount);
      const { targets: textTargets, glowCanvas } = buildTextTargetsAndGlow(
        displayName,
        w,
        h,
        totalCount - 280
      );
      glowCanvasRef.current = glowCanvas;

      const cxCard = rect.left + rect.width * 0.5;
      const cyCard = rect.top + rect.height * 0.5;

      const nextParticles: Particle[] = [];
      for (let i = 0; i < totalCount; i++) {
        // Seed particles across card silhouette + slight halo ring for lush shatter (frame 2)
        const px = rect.left + Math.random() * rect.width;
        const py = rect.top + Math.random() * rect.height;
        const dx = px - cxCard;
        const dy = py - cyCard;
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.65;
        const isShard = i % 3 === 0;
        const burstSpeed = isShard ? 1.8 + Math.random() * 6.4 : 2.2 + Math.random() * 8.2;

        const gPt = galaxyPts[i % galaxyPts.length];
        const tTarget = i < textTargets.length ? textTargets[i] : null;
        const sHues = [192, 212, 258, 290, 314];
        const sHue = sHues[i % sHues.length];

        nextParticles.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * burstSpeed,
          vy: Math.sin(angle) * burstSpeed,
          isShard,
          shardW: 7 + Math.random() * 6,
          shardH: 10 + Math.random() * 8,
          shardAngle: Math.random() * Math.PI * 2,
          shardSpin: (Math.random() - 0.5) * 0.24,
          gatherRadius: 16 + Math.pow(Math.random(), 0.72) * (galaxyRadius * 0.8),
          gatherTheta: Math.random() * Math.PI * 2,
          gatherSpin: 2.1 + Math.random() * 1.4,
          gx: gPt.x,
          gy: gPt.y,
          gHue: gPt.hue,
          gSat: gPt.sat,
          gLight: gPt.light,
          tx: tTarget ? tTarget.x : w * 0.5,
          ty: tTarget ? tTarget.y : h * 0.34,
          tHue: tTarget ? tTarget.hue : sHue,
          tSat: tTarget ? tTarget.sat : 92,
          tLight: tTarget ? tTarget.light : 72,
          hasTextTarget: Boolean(tTarget),
          sHue,
          sSat: 94,
          sLight: 73,
          size: tTarget ? (w < 640 ? 2.0 : 2.3) : 1.6,
          alpha: tTarget ? 0.96 : 0.7,
        });
      }

      particlesRef.current = nextParticles;
      animStartRef.current = performance.now();
      setPhase('animating');

      revealTimerRef.current = window.setTimeout(() => {
        setPhase('revealed');
      }, 5250);

      autoCloseTimerRef.current = window.setTimeout(() => {
        onClose();
      }, 14500);
    },
    [clearTimers, onClose]
  );

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const signedName = await onSubmit(e);
    if (signedName) {
      launchParticleCelebration(signedName);
    }
  };

  const handleGoogleClick = async () => {
    if (!onGoogleSignIn) return;
    const signedName = await onGoogleSignIn();
    if (signedName) {
      launchParticleCelebration(signedName);
    }
  };

  const revealedStaggerLines = [
    `Yeh website ${signedInDisplayName} ke naam se sign in hui hai`,
    'Karar Matab — Pure Hikmat',
    '100% Pure Unani Herbal Care',
    'Cart & Saved Orders Synced',
    'Nationwide Cash on Delivery',
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="particle-login-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: EASE_PRO }}
          className="fixed inset-0 z-50 flex flex-col bg-[#05070e] text-white overflow-y-auto select-none"
        >
          {/* Fullscreen Starfield & Particle Galaxy Canvas */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 w-full h-full"
          />

          {/* Top Bar */}
          <div className="relative z-20 flex items-center justify-between px-4 sm:px-8 pt-4 sm:pt-5">
            <div className="flex items-center gap-2 shrink-0">
              <KararLeafMark className="w-7 h-7 sm:w-8 sm:h-8" darkBg />
              <span className="text-sm font-bold tracking-wide text-stone-100 whitespace-nowrap">
                Karar Matab
              </span>
            </div>

            <motion.button
              type="button"
              onClick={onClose}
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_BOUNCY}
              aria-label="Close sign-in page"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-stone-200 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>

          {/* Center Viewport */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6">
            <AnimatePresence mode="wait">
              {phase === 'form' && (
                <motion.div
                  key="cosmic-login-card"
                  initial={{ opacity: 0, y: 18, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02, transition: { duration: 0.06 } }}
                  transition={{ duration: 0.36, ease: EASE_PRO }}
                  className="relative w-full max-w-[400px]"
                >
                  {/* Luminous Cyan-Blue-Violet-Pink glowing border */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-[2px] rounded-[22px] bg-[linear-gradient(125deg,#38bdf8,#60a5fa,#a855f7,#ec4899,#38bdf8)] opacity-85 blur-[4px]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-[1.5px] rounded-[22px] bg-[linear-gradient(125deg,#38bdf8,#60a5fa,#a855f7,#ec4899,#38bdf8)]"
                  />

                  <div
                    ref={cardRef}
                    className="relative rounded-[20px] bg-[#0d111a]/95 backdrop-blur-xl px-6 py-7 sm:px-8 sm:py-8 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
                  >
                    <div className="mb-6">
                      <h2
                        id="particle-login-title"
                        className="text-2xl sm:text-[27px] font-extrabold tracking-tight text-white"
                      >
                        Welcome back
                      </h2>
                      <p className="text-xs sm:text-sm text-stone-400 mt-1">
                        Pehle box mein apna naam, doosre mein email likhein, phir Sign In dabayein
                      </p>
                    </div>

                    <form onSubmit={(e) => void handleFormSubmit(e)} className="space-y-4">
                      <div>
                        <label
                          htmlFor="email-auth-name"
                          className="block text-xs font-semibold text-stone-300 mb-1.5"
                        >
                          Your Name
                        </label>
                        <div
                          className={`relative rounded-xl transition-all duration-200 ${
                            focusedField === 'name'
                              ? 'ring-2 ring-cyan-400/80 shadow-[0_0_20px_rgba(56,189,248,0.28)]'
                              : ''
                          }`}
                        >
                          <UserIcon
                            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                              focusedField === 'name' ? 'text-cyan-300' : 'text-stone-400'
                            }`}
                          />
                          <input
                            ref={nameInputRef}
                            id="email-auth-name"
                            type="text"
                            autoComplete="name"
                            required
                            value={name}
                            onFocus={() => setFocusedField('name')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => onNameChange(e.target.value)}
                            placeholder="Maslan: Asad Shahnawaz"
                            maxLength={80}
                            className="cosmic-dark-input w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-stone-400 focus:outline-none focus:border-cyan-400"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="email-auth-email"
                          className="block text-xs font-semibold text-stone-300 mb-1.5"
                        >
                          Email Address
                        </label>
                        <div
                          className={`relative rounded-xl transition-all duration-200 ${
                            focusedField === 'email'
                              ? 'ring-2 ring-purple-400/80 shadow-[0_0_20px_rgba(168,85,247,0.28)]'
                              : ''
                          }`}
                        >
                          <Mail
                            className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${
                              focusedField === 'email' ? 'text-purple-300' : 'text-stone-400'
                            }`}
                          />
                          <input
                            id="email-auth-email"
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onFocus={() => setFocusedField('email')}
                            onBlur={() => setFocusedField(null)}
                            onChange={(e) => onEmailChange(e.target.value)}
                            placeholder="Maslan: asadshahnawaz117@gmail.com"
                            maxLength={254}
                            className="cosmic-dark-input w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white/[0.06] border border-white/15 text-sm text-white placeholder:text-stone-400 focus:outline-none focus:border-purple-400"
                          />
                        </div>
                      </div>

                      {error && (
                        <p className="text-xs font-semibold text-red-200 bg-red-500/15 border border-red-400/35 rounded-xl px-3.5 py-2.5">
                          {error}
                        </p>
                      )}

                      <motion.button
                        type="submit"
                        disabled={submitting}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={SPRING_BOUNCY}
                        className="anim-button-cycle w-full py-3 px-4 rounded-xl border text-xs sm:text-sm font-bold tracking-wide shadow-[0_12px_30px_rgba(5,70,38,0.5)] disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 mt-1"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
                      </motion.button>
                    </form>

                    {showGoogleOption && onGoogleSignIn && (
                      <div className="mt-5">
                        <div className="flex items-center gap-3 mb-3.5">
                          <span className="flex-1 h-px bg-white/12" />
                          <span className="text-[11px] text-stone-400 shrink-0">or</span>
                          <span className="flex-1 h-px bg-white/12" />
                        </div>

                        <button
                          type="button"
                          disabled={googleSigningIn}
                          onClick={() => void handleGoogleClick()}
                          className="w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 text-xs sm:text-sm font-semibold text-stone-100 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                        >
                          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              fill="#EA4335"
                              d="M12 5.04c1.94 0 3.68.67 5.05 1.98l3.77-3.77C18.54 1.13 15.51 0 12 0 7.31 0 3.25 2.69 1.27 6.61l4.41 3.42C6.72 6.89 9.15 5.04 12 5.04z"
                            />
                            <path
                              fill="#4285F4"
                              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.87 3c2.26-2.08 3.55-5.15 3.55-8.82z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.68 14.03A7.19 7.19 0 0 1 5.3 12c0-.71.13-1.4.35-2.03L1.27 6.61A11.97 11.97 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.41-3.36z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-2.85 0-5.28-1.85-6.32-4.44l-4.41 3.36C3.25 21.31 7.31 24 12 24z"
                            />
                          </svg>
                          <span>{googleSigningIn ? 'Connecting...' : 'Continue with Google'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {phase === 'revealed' && (
                <motion.div
                  key="cosmic-name-reveal-details"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.4, ease: EASE_PRO }}
                  className={`${
                    reducedMotionMode ? 'mt-4' : 'mt-[32vh] sm:mt-[34vh]'
                  } text-center max-w-md px-4 space-y-3`}
                >
                  <h2
                    id="particle-login-title"
                    className={
                      reducedMotionMode
                        ? 'text-3xl sm:text-5xl font-black tracking-tight uppercase bg-gradient-to-r from-cyan-300 via-purple-300 to-pink-300 bg-clip-text text-transparent'
                        : 'sr-only'
                    }
                  >
                    {signedInDisplayName}
                  </h2>

                  <div className="space-y-1.5">
                    {revealedStaggerLines.map((line, idx) => (
                      <motion.p
                        key={line}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.14 * idx, duration: 0.38, ease: EASE_PRO }}
                        className={
                          idx === 0
                            ? 'inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold text-cyan-200'
                            : 'text-xs sm:text-sm font-medium text-stone-300'
                        }
                      >
                        {idx === 0 && (
                          <CheckCircle2 className="w-4 h-4 text-[#E5C143] shrink-0" />
                        )}
                        <span>{line}</span>
                      </motion.p>
                    ))}
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.78, duration: 0.42, ease: EASE_PRO }}
                    className="pt-2"
                  >
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={onClose}
                      className="anim-button-cycle inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full border text-xs sm:text-sm font-bold shadow-[0_12px_32px_rgba(5,70,38,0.55)] cursor-pointer"
                    >
                      <span>Continue to Storefront</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
