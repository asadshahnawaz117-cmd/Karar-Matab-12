import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Star } from 'lucide-react';
import type { ProductItem } from '../data/catalog';
import { FrostRevealImage } from './FrostRevealImage';
import {
  EASE_PRO,
  KineticHeading,
  KineticHoverText,
  SPRING_BOUNCY,
  TiltCard,
} from './MotionPrimitives';
import {
  AnimorioAmbientCanvas,
  ScrambleLabel,
  triggerCartFlyEvent,
} from './AnimorioFX';

interface AnimorioShowcaseRailProps {
  products: ProductItem[];
  onSelectProduct: (product: ProductItem) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
  onViewAll: () => void;
}

export function AnimorioShowcaseRail({
  products,
  onSelectProduct,
  onAddToCart,
  onViewAll,
}: AnimorioShowcaseRailProps) {
  const prefersReduced = useReducedMotion();
  const railRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [maxDrag, setMaxDrag] = useState(600);
  const featured = products.slice(0, 8);

  useEffect(() => {
    const updateBounds = () => {
      if (!railRef.current || !trackRef.current) return;
      const overflow = Math.max(0, trackRef.current.scrollWidth - railRef.current.clientWidth + 32);
      setMaxDrag(overflow);
    };
    updateBounds();
    const ro = new ResizeObserver(updateBounds);
    if (railRef.current) ro.observe(railRef.current);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener('resize', updateBounds);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateBounds);
    };
  }, [featured.length]);

  if (featured.length === 0) return null;

  return (
    <section
      aria-label="Featured herbal gallery showcase"
      className="relative bg-gradient-to-b from-[#042F1A] via-[#064E2B] to-[#04361E] text-white py-10 sm:py-14 overflow-x-clip border-y border-[#E5C143]/35"
    >
      <AnimorioAmbientCanvas density={26} />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#E5C143] mb-1">
              <ScrambleLabel text="Signature Hikmat Gallery" />
            </p>
            <KineticHeading
              text="Drag & Explore Classical Formulations"
              as="h2"
              className="text-2xl sm:text-3xl font-bold font-serif text-[#FAF4DF]"
            />
          </div>
          <motion.button
            type="button"
            data-cursor="OPEN"
            whileHover={{ scale: 1.05, x: 3 }}
            whileTap={{ scale: 0.95 }}
            transition={SPRING_BOUNCY}
            onClick={onViewAll}
            className="anim-button-cycle self-start sm:self-auto px-4 py-2 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <KineticHoverText text="Explore Full Catalog" />
            <ArrowRight className="w-3.5 h-3.5" />
          </motion.button>
        </div>

        {/* Draggable horizontal carousel with 3D tilt cards */}
        <div ref={railRef} className="overflow-hidden -mx-4 px-4 py-2" data-cursor="DRAG">
          <motion.div
            ref={trackRef}
            drag="x"
            dragConstraints={{ left: -maxDrag, right: 0 }}
            dragElastic={0.12}
            whileTap={{ cursor: 'grabbing' }}
            className="flex gap-4 sm:gap-5 w-max cursor-grab"
          >
            {featured.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 24, scale: 0.94 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.08 }}
                transition={{ duration: 0.5, delay: Math.min(idx * 0.055, 0.3), ease: EASE_PRO }}
                className="w-[230px] sm:w-[260px] shrink-0"
              >
                <TiltCard
                  maxTilt={10}
                  lift={-10}
                  glareColor="rgba(229, 193, 67, 0.25)"
                  className="group h-full bg-white/97 text-[#16241B] rounded-2xl border border-[#E5C143]/40 p-3 flex flex-col justify-between shadow-xl hover:shadow-[0_24px_48px_-14px_rgba(0,0,0,0.48)] transition-shadow"
                >
                  <div>
                    <button
                      type="button"
                      data-cursor="VIEW"
                      onClick={() => onSelectProduct(item)}
                      className="relative w-full aspect-[4/3] rounded-xl bg-[#F4F5F2] overflow-hidden flex items-center justify-center mb-3 cursor-pointer"
                    >
                      {item.discountBadge && (
                        <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full bg-[#D43424] text-white text-[10px] font-bold shadow-xs">
                          {item.discountBadge}
                        </span>
                      )}
                      <FrostRevealImage
                        src={item.image}
                        alt={item.name}
                        variant="card"
                        delay={0.04 + (idx % 4) * 0.05}
                        duration={0.95}
                        hoverZoom
                        className="w-full h-full flex items-center justify-center rounded-xl"
                        imgClassName="max-h-full max-w-full object-contain p-1.5"
                      />
                    </button>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500 mb-1">
                      <span className="font-semibold text-[#064E2B] truncate">{item.category}</span>
                      <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold shrink-0">
                        <Star className="w-3 h-3 fill-current" />
                        {item.rating}
                      </span>
                    </div>

                    <button
                      type="button"
                      data-cursor="VIEW"
                      onClick={() => onSelectProduct(item)}
                      className="text-left w-full cursor-pointer"
                    >
                      <h3 className="text-sm font-bold text-[#16241B] line-clamp-1 hover:text-[#064E2B] transition-colors">
                        {item.name}
                      </h3>
                    </button>
                    <p className="text-base font-extrabold text-[#064E2B] mt-1 tabular-nums">
                      Rs. {item.price.toLocaleString()}
                    </p>
                  </div>

                  <motion.button
                    type="button"
                    data-cursor="ADD"
                    whileHover={prefersReduced ? undefined : { scale: 1.03 }}
                    whileTap={{ scale: 0.92 }}
                    transition={SPRING_BOUNCY}
                    onClick={(e) => {
                      triggerCartFlyEvent(e.currentTarget, item.image);
                      onAddToCart(item, 1);
                    }}
                    className="anim-sheen-btn mt-3 w-full py-2 rounded-xl border text-xs font-bold cursor-pointer inline-flex items-center justify-center"
                  >
                    <KineticHoverText text="Quick Add to Cart" />
                  </motion.button>
                </TiltCard>
              </motion.div>
            ))}
          </motion.div>
        </div>

        <p className="text-[11px] text-emerald-200/80 mt-3 text-center tracking-wide">
          Slide horizontally to browse signature remedies &larr; &rarr;
        </p>
      </div>
    </section>
  );
}
