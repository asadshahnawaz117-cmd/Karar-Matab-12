import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { ChevronLeft, ChevronRight, Quote, Star } from 'lucide-react';
import { EASE_PRO, KineticHeading, SPRING_BOUNCY, TiltCard } from '../MotionPrimitives';
import { KineticBorderCard, ScrambleLabel } from '../AnimorioFX';

interface TestimonialEntry {
  id: string;
  name: string;
  city: string;
  productUsed: string;
  quote: string;
  outcome: string;
}

const TESTIMONIALS: TestimonialEntry[] = [
  {
    id: 't1',
    name: 'Muhammad Tariq Mahmood',
    city: 'Lahore',
    productUsed: 'Pure Himalayan Shilajit',
    quote:
      'Used daily for 3 weeks after exhausting office shifts — morning stamina and joint recovery improved steadily without any heaviness.',
    outcome: 'Verified 40-day course buyer',
  },
  {
    id: 't2',
    name: 'Haji Abdul Rehman',
    city: 'Rawalpindi',
    productUsed: 'Piles Care Classical Remedy',
    quote:
      'Following the Hakeem dietary guidelines alongside the herbal tablets settled burning and swelling within 12 days.',
    outcome: 'Repeat monthly refill customer',
  },
  {
    id: 't3',
    name: 'Salma Nawaz',
    city: 'Multan',
    productUsed: 'Herbal Pain Relief Oil',
    quote:
      'Gently warming the sesame-clove oil before evening knee massage gave real comfort for my mother’s winter stiffness.',
    outcome: '3-bottle family pack buyer',
  },
  {
    id: 't4',
    name: 'Bilal Ahmed Qureshi',
    city: 'Karachi',
    productUsed: 'Majoon e Ajeeb & Ispaghol',
    quote:
      'Clean packaging, fast 2-day Cash on Delivery to Gulshan, and free phone guidance from the Hakeem on exact dosage.',
    outcome: 'Verified Cash on Delivery order',
  },
];

export function TestimonialsSection() {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const quoteMarkY = useTransform(scrollYProgress, [0, 1], [-18, 18]);
  const quoteMarkRotate = useTransform(scrollYProgress, [0, 1], [-8, 8]);

  useEffect(() => {
    if (isPaused || prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TESTIMONIALS.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [isPaused, prefersReduced]);

  const active = TESTIMONIALS[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % TESTIMONIALS.length);
  };

  return (
    <section
      ref={sectionRef}
      id="testimonials-section"
      aria-label="Customer testimonials"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
      className="bg-[#FAF4DF]/70 py-10 sm:py-12 border-t border-b border-stone-200/80 scroll-mt-40 overflow-x-clip"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-7">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#064E2B]">
            <ScrambleLabel text="Verified Hikmat Experiences" />
          </p>
          <KineticHeading
            text="What Our Customers Say"
            as="h2"
            className="text-xl sm:text-2xl font-bold text-[#16241B] mt-1"
          />
        </div>

        <TiltCard
          maxTilt={4}
          lift={-4}
          glareColor="rgba(6, 78, 43, 0.09)"
          className="relative rounded-2xl shadow-lg"
        >
          <KineticBorderCard innerClassName="relative overflow-hidden bg-white p-6 sm:p-8 min-h-[220px] flex flex-col justify-between">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-1 text-amber-400" aria-label="5 out of 5 stars">
              {[...Array(5)].map((_, idx) => (
                <Star key={idx} className="w-4 h-4 fill-current" />
              ))}
            </div>
            <motion.div
              style={prefersReduced ? undefined : { y: quoteMarkY, rotate: quoteMarkRotate }}
              aria-hidden="true"
            >
              <Quote className="w-7 h-7 text-[#064E2B]/30 shrink-0" />
            </motion.div>
          </div>

          <div className="relative flex-1 flex items-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: prefersReduced ? 0.12 : 0.42, ease: EASE_PRO }}
                className="w-full space-y-4"
              >
                <p className="text-base sm:text-lg font-medium text-[#16241B] leading-relaxed">
                  &ldquo;{active.quote}&rdquo;
                </p>

                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                  <div>
                    <span className="font-bold text-stone-900">{active.name}</span>
                    <span className="mx-1.5 text-stone-400" aria-hidden="true">·</span>
                    <span>{active.city}</span>
                  </div>
                  <div className="font-semibold text-[#064E2B]">
                    <span>{active.productUsed}</span>
                    <span className="mx-1.5 text-stone-400" aria-hidden="true">·</span>
                    <span className="text-stone-500 font-normal">{active.outcome}</span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-between gap-4 mt-6 pt-3">
            <div className="flex items-center gap-2" role="tablist" aria-label="Testimonial slides">
              {TESTIMONIALS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  aria-label={`View testimonial ${idx + 1} by ${item.name}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === activeIndex
                      ? 'w-7 bg-[#054626]'
                      : 'w-2 bg-stone-300 hover:bg-[#054626]/50'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                data-cursor="PREV"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                transition={SPRING_BOUNCY}
                onClick={handlePrev}
                aria-label="Previous testimonial"
                className="anim-button-cycle w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                data-cursor="NEXT"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                transition={SPRING_BOUNCY}
                onClick={handleNext}
                aria-label="Next testimonial"
                className="anim-button-cycle w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>
          </div>

          {/* Animorio auto-advance progress hairline */}
          {!prefersReduced && (
            <div
              aria-hidden="true"
              className="absolute bottom-0 left-0 right-0 h-[3px] bg-stone-100 overflow-hidden"
            >
              <motion.div
                key={`${active.id}-${isPaused ? 'p' : 'r'}`}
                initial={{ scaleX: 0 }}
                animate={{ scaleX: isPaused ? 0 : 1 }}
                transition={{ duration: isPaused ? 0.2 : 4.6, ease: 'linear' }}
                className="h-full w-full bg-gradient-to-r from-[#064E2B] via-[#E5C143] to-[#064E2B] origin-left"
              />
            </div>
          )}
          </KineticBorderCard>
        </TiltCard>
      </div>
    </section>
  );
}
