import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ChevronLeft, ChevronRight, Leaf } from 'lucide-react';
import { HERO_SLIDES } from '../../data/catalog';
import { SunburstBadge } from '../Icons';
import {
  EASE_PRO,
  KineticHeading,
  KineticHoverText,
  SPRING_BOUNCY,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';
import { AnimorioAmbientCanvas, ScrambleLabel } from '../AnimorioFX';

interface HeroSectionProps {
  heroIndex: number;
  onChangeHeroIndex: (idx: number) => void;
  onShopDeals: () => void;
  onBookRemedy: () => void;
}

const SLIDE_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? 56 : -56,
    scale: 0.96,
  }),
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -56 : 56,
    scale: 0.96,
  }),
};

export function HeroSection({
  heroIndex,
  onChangeHeroIndex,
  onShopDeals,
  onBookRemedy,
}: HeroSectionProps) {
  const currentHero = HERO_SLIDES[heroIndex];
  const prefersReduced = useReducedMotion();
  const [direction, setDirection] = useState(1);
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const imageParallaxY = useTransform(scrollYProgress, [0, 1], [0, 38]);
  const textParallaxY = useTransform(scrollYProgress, [0, 1], [0, 18]);
  const leafParallaxY = useTransform(scrollYProgress, [0, 1], [0, -28]);

  const handlePrev = () => {
    setDirection(-1);
    onChangeHeroIndex((heroIndex - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setDirection(1);
    onChangeHeroIndex((heroIndex + 1) % HERO_SLIDES.length);
  };

  const handleSelectIdx = (idx: number) => {
    setDirection(idx >= heroIndex ? 1 : -1);
    onChangeHeroIndex(idx);
  };

  const headlineParts = currentHero.headline.includes(',')
    ? currentHero.headline.split(',')
    : null;
  const heroWordStagger = 0.08;
  const heroLineOneDelay = 0.16;
  const heroLineOneWordCount = headlineParts
    ? `${headlineParts[0].trim()},`.split(/\s+/).length
    : 0;
  const heroLineTwoDelay = heroLineOneDelay + heroLineOneWordCount * heroWordStagger;

  const floatingLeaves = [
    { top: '12%', left: '6%', size: 'w-7 h-7', delay: '0s', slow: false, opacity: 'opacity-20' },
    { top: '70%', left: '14%', size: 'w-9 h-9', delay: '1.1s', slow: true, opacity: 'opacity-15' },
    { top: '18%', left: '46%', size: 'w-6 h-6', delay: '0.6s', slow: true, opacity: 'opacity-20' },
    { top: '76%', left: '52%', size: 'w-8 h-8', delay: '1.8s', slow: false, opacity: 'opacity-15' },
    { top: '14%', right: '8%', size: 'w-9 h-9', delay: '0.9s', slow: false, opacity: 'opacity-20' },
    { top: '68%', right: '10%', size: 'w-7 h-7', delay: '2.1s', slow: true, opacity: 'opacity-15' },
  ];

  return (
    <section
      ref={heroRef}
      id="hero-section"
      aria-label="Featured herbal promotion"
      className="relative bg-gradient-to-r from-[#03361B] via-[#064E2B] to-[#075331] text-white overflow-hidden scroll-mt-40"
    >
      {/* Animorio interactive floating golden pollen canvas */}
      <AnimorioAmbientCanvas density={34} className="z-[1]" />

      {/* Floating herbal leaves & sprigs in background with gentle scroll parallax */}
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          style={{ y: leafParallaxY }}
          className="pointer-events-none absolute inset-0 overflow-hidden z-[1]"
        >
          {floatingLeaves.map((leaf, idx) => (
            <div
              key={idx}
              style={{
                top: leaf.top,
                left: leaf.left,
                right: leaf.right,
                animationDelay: leaf.delay,
              }}
              className={`absolute ${leaf.slow ? 'anim-herb-float-slow' : 'anim-herb-float'} ${leaf.opacity}`}
            >
              <Leaf className={`${leaf.size} text-[#E5C143] fill-[#E5C143]/25`} />
            </div>
          ))}
        </motion.div>
      )}

      {/* Ambient botanical aurora drift glow orbs */}
      {!prefersReduced && (
        <>
          <div
            aria-hidden="true"
            className="animorio-aurora-blob pointer-events-none absolute -right-16 top-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(229,193,67,0.28)_0%,transparent_70%)] blur-2xl"
          />
          <div
            aria-hidden="true"
            style={{ animationDelay: '-4s' }}
            className="animorio-aurora-blob pointer-events-none absolute -left-24 -top-20 w-[380px] h-[380px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.24)_0%,transparent_70%)] blur-3xl"
          />
        </>
      )}

      <div className="max-w-7xl mx-auto px-10 sm:px-14 lg:px-16 pt-6 pb-4 sm:pt-8 sm:pb-5 relative">
        <motion.button
          type="button"
          whileHover={{ scale: 1.14, x: -2 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_BOUNCY}
          onClick={handlePrev}
          aria-label="Previous hero slide"
          className="anim-button-cycle absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full border flex items-center justify-center transition-colors shadow-md cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.14, x: 2 }}
          whileTap={{ scale: 0.9 }}
          transition={SPRING_BOUNCY}
          onClick={handleNext}
          aria-label="Next hero slide"
          className="anim-button-cycle absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full border flex items-center justify-center transition-colors shadow-md cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </motion.button>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentHero.id}
            custom={direction}
            variants={SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.38, ease: EASE_PRO }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center"
          >
            <motion.div
              style={prefersReduced ? undefined : { y: textParallaxY }}
              className="lg:col-span-6 space-y-4 text-center lg:text-left"
            >
              {/* 1. Staggered fade-up signature script */}
              <motion.div
                key={`sig-${currentHero.id}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.05, ease: EASE_PRO }}
                className="flex items-center justify-center lg:justify-start gap-2.5 select-none"
              >
                <span className="animorio-gold-shimmer font-serif italic font-normal text-3xl sm:text-4xl lg:text-[40px] tracking-wide drop-shadow-[0_2px_10px_rgba(245,206,58,0.4)]">
                  <ScrambleLabel text={currentHero.signature || 'Herbs'} triggerOnView={false} />
                </span>
                <motion.span
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.55, delay: 0.14, ease: EASE_PRO }}
                  className="h-[2px] w-14 bg-gradient-to-r from-[#F5CE3A] via-[#E5C143]/70 to-transparent origin-left inline-block"
                />
              </motion.div>

              {/* 2. Staggered fade-up Headline */}
              <motion.div
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: 0.14, ease: EASE_PRO }}
                className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 sm:gap-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.16, ...SPRING_BOUNCY }}
                  className="shrink-0"
                >
                  <motion.div
                    animate={prefersReduced ? undefined : { y: [0, -7, 0], rotate: [0, 4, 0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 4.8, ease: 'easeInOut' }}
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#E5C143]/20 border-2 border-[#E5C143] backdrop-blur-xs flex items-center justify-center shadow-[0_0_20px_rgba(229,193,67,0.35)]"
                  >
                    <Leaf className="w-5 h-5 sm:w-6 sm:h-6 text-[#E5C143] fill-[#E5C143]/30" />
                  </motion.div>
                </motion.div>

                {headlineParts ? (
                  <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.15] tracking-tight max-w-[440px]">
                    <KineticHeading
                      text={`${headlineParts[0].trim()},`}
                      as="span"
                      immediate
                      delay={heroLineOneDelay}
                      wordStagger={heroWordStagger}
                      wordDuration={0.42}
                      className="block text-white text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.15] tracking-tight font-serif"
                    />
                    <KineticHeading
                      text={headlineParts[1].trim()}
                      as="span"
                      immediate
                      delay={heroLineTwoDelay}
                      wordStagger={heroWordStagger}
                      wordDuration={0.42}
                      className="block text-[#F5CE3A] text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.15] tracking-tight font-serif drop-shadow-[0_2px_12px_rgba(245,206,58,0.3)]"
                    />
                  </h1>
                ) : (
                  <KineticHeading
                    text={currentHero.headline}
                    as="h1"
                    immediate
                    delay={heroLineOneDelay}
                    wordStagger={heroWordStagger}
                    wordDuration={0.42}
                    className="text-3xl sm:text-4xl lg:text-[44px] font-bold leading-[1.15] tracking-tight max-w-[440px] font-serif"
                  />
                )}

                <motion.div
                  initial={{ opacity: 0, scale: 0.65, rotate: -14 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  transition={{ ...SPRING_BOUNCY, delay: 0.22 }}
                  className="relative group"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-full border border-dashed border-[#E5C143]/55 animate-spin-slow"
                  />
                  <SunburstBadge
                    top={currentHero.badgeTop}
                    value={currentHero.badgeValue}
                    bottom={currentHero.badgeBottom}
                  />
                </motion.div>
              </motion.div>

              {/* 3. Sequential Staggered Fade-Up CTA Buttons with pulse/glow on Shop Now */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-1">
                <motion.button
                  type="button"
                  data-cursor="SHOP"
                  onClick={onShopDeals}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.44, delay: 0.28, ease: EASE_PRO }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="anim-sheen-btn anim-hero-cta-pulse group relative px-6 py-2.5 rounded-full border-2 font-bold text-sm transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>
                    <KineticHoverText text={currentHero.primaryCta} />
                  </span>
                  <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
                    &rarr;
                  </span>
                </motion.button>

                <motion.button
                  type="button"
                  data-cursor="BOOK"
                  onClick={onBookRemedy}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.44, delay: 0.38, ease: EASE_PRO }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="anim-sheen-btn group relative px-6 py-2.5 rounded-full border-2 font-bold text-sm shadow-xs transition-all duration-300 whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>
                    <KineticHoverText text={currentHero.secondaryCta} />
                  </span>
                  <span className="inline-block transition-transform duration-200 group-hover:translate-x-1">
                    &rarr;
                  </span>
                </motion.button>
              </div>
            </motion.div>

            {/* 4. Hero Bottles & Mortar Pestle Image Style Entrance ("img style sa ate ha") */}
            <motion.div
              style={prefersReduced ? undefined : { y: imageParallaxY }}
              initial={{ opacity: 0, scale: 0.86, y: 34 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: EASE_PRO }}
              className="lg:col-span-6 flex items-center justify-center relative"
            >
              <motion.div
                animate={
                  prefersReduced
                    ? undefined
                    : {
                        y: [0, -10, 0],
                        rotate: [0, 0.6, 0, -0.6, 0],
                      }
                }
                transition={
                  prefersReduced
                    ? undefined
                    : {
                        repeat: Infinity,
                        duration: 6,
                        ease: 'easeInOut',
                      }
                }
                whileHover={prefersReduced ? undefined : { scale: 1.04 }}
                className="w-full max-w-[580px] mx-auto cursor-pointer"
              >
                <FrostRevealImage
                  src={currentHero.image}
                  alt="Karar Matab herbal formulation bottles, drops, and brass mortar"
                  variant="hero"
                  replayKey={currentHero.id}
                  delay={0.22}
                  duration={1.15}
                  className="w-full rounded-2xl"
                  imgClassName="w-full h-auto object-contain mx-auto select-none drop-shadow-[0_20px_32px_rgba(0,0,0,0.42)] [mask-image:radial-gradient(ellipse_90%_90%_at_center,black_70%,transparent_100%)]"
                />
              </motion.div>
            </motion.div>
          </motion.div>
        </AnimatePresence>

        <div className="flex items-center justify-center gap-2 mt-3 relative z-10">
          {HERO_SLIDES.map((slide, idx) => (
            <motion.button
              key={slide.id}
              type="button"
              layout
              onClick={() => handleSelectIdx(idx)}
              whileHover={{ scale: 1.25 }}
              whileTap={{ scale: 0.88 }}
              transition={SPRING_BOUNCY}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2 rounded-full transition-colors cursor-pointer ${
                heroIndex === idx ? 'w-7 bg-[#E5C143]' : 'w-2 bg-white/80 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
