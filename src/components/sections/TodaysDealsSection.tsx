import { motion } from 'motion/react';
import { ChevronRight, Star } from 'lucide-react';
import { ProductItem } from '../../data/catalog';
import {
  EASE_PRO,
  KineticHeading,
  MagneticButton,
  RevealBlock,
  TiltCard,
  VIEWPORT_ONCE,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';
import { KineticBorderCard, triggerCartFlyEvent } from '../AnimorioFX';

interface TodaysDealsSectionProps {
  bundleProducts: ProductItem[];
  superDealProducts: ProductItem[];
  highlightedTargetId: string | null;
  onSelectProduct: (product: ProductItem) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
  onGoToBaskets: () => void;
  onGoToBestsellers: () => void;
  viewMode?: 'both' | 'bundle-only' | 'super-only';
  onOpenBundlePage?: () => void;
  onOpenSuperPage?: () => void;
}

export function TodaysDealsSection({
  bundleProducts,
  superDealProducts,
  highlightedTargetId,
  onSelectProduct,
  onAddToCart,
  onGoToBaskets,
  onGoToBestsellers,
  viewMode = 'both',
  onOpenBundlePage,
  onOpenSuperPage,
}: TodaysDealsSectionProps) {
  const showBundles = viewMode === 'both' || viewMode === 'bundle-only';
  const showSupers = viewMode === 'both' || viewMode === 'super-only';

  return (
    <section
      id="todays-deals"
      className={`bg-[#FAF4DF] py-8 sm:py-10 scroll-mt-40 transition-all overflow-x-clip ${
        highlightedTargetId === 'todays-deals' ? 'ring-4 ring-[#064E2B] ring-inset' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center gap-4 mb-6">
          <motion.span
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.55, ease: EASE_PRO }}
            className="hidden sm:block h-[2px] w-36 bg-[#E5C143] origin-right"
          />
          <KineticHeading
            text={
              viewMode === 'bundle-only'
                ? 'Bundle Deals'
                : viewMode === 'super-only'
                ? 'SuperDeals'
                : "Today's Deals"
            }
            as="h2"
            className="text-xl sm:text-2xl font-bold text-center text-[#16241B] whitespace-nowrap"
          />
          <motion.span
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: 0.55, ease: EASE_PRO }}
            className="hidden sm:block h-[2px] w-36 bg-[#E5C143] origin-left"
          />
        </div>

        <div
          className={`grid grid-cols-1 gap-5 sm:gap-6 ${
            viewMode === 'both' ? 'lg:grid-cols-2' : 'max-w-3xl mx-auto'
          }`}
        >
          {showBundles && (
            <RevealBlock x={-28} y={14} delay={0.04}>
              <KineticBorderCard innerClassName="bg-white p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-4">
                <button
                  type="button"
                  data-cursor="OPEN"
                  onClick={onOpenBundlePage}
                  className="text-lg sm:text-xl font-bold text-[#16241B] hover:text-[#064E2B] text-left transition-colors cursor-pointer"
                >
                  Bundle Deals
                </button>
                <MagneticButton
                  onClick={onGoToBaskets}
                  strength={4}
                  dataCursor="BUILD"
                  className="px-3.5 py-1 rounded-full bg-[#F6CA3D] hover:bg-[#E5C143] text-[#16241B] text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                >
                  <span>Pick Any 3 from Rs. 1,499</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </MagneticButton>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {bundleProducts.map((bundle, idx) => {
                  const targetId = `search-target-prod-${bundle.id}`;
                  const isMatched = highlightedTargetId === targetId;
                  return (
                    <motion.div
                      key={bundle.id}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: 0.42, delay: idx * 0.06, ease: EASE_PRO }}
                    >
                      <TiltCard
                        id={targetId}
                        maxTilt={8}
                        lift={-8}
                        className={`group flex flex-col items-start text-left scroll-mt-44 rounded-xl p-1 transition-all duration-300 ${
                          isMatched ? 'ring-4 ring-[#E5C143] bg-[#FAF4DF]/60 shadow-lg scale-[1.02]' : 'hover:shadow-[0_16px_32px_-10px_rgba(6,78,43,0.26)]'
                        }`}
                      >
                        <button
                          type="button"
                          data-cursor="VIEW"
                          onClick={() => onSelectProduct(bundle)}
                          className="w-full aspect-[16/10] rounded-xl bg-[#F5F5F5] overflow-hidden flex items-center justify-center hover:ring-1 hover:ring-[#064E2B]/40 transition-all cursor-pointer relative"
                        >
                          <FrostRevealImage
                            src={bundle.image}
                            alt={bundle.name}
                            variant="card"
                            delay={0.05 + idx * 0.06}
                            duration={1.0}
                            hoverZoom
                            className="w-full h-full rounded-xl"
                            imgClassName="w-full h-full object-cover"
                          />
                        </button>
                        <div className="flex items-center gap-0.5 mt-2 text-amber-400">
                          {[...Array(5)].map((_, sIdx) => (
                            <Star key={sIdx} className="w-3 h-3 fill-current" />
                          ))}
                          <span className="text-[11px] text-stone-600 ml-1 tabular-nums">
                            {bundle.subtitle}
                          </span>
                        </div>
                        <motion.button
                          type="button"
                          data-cursor="ADD"
                          whileHover={{ x: 2 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={(e) => {
                            triggerCartFlyEvent(e.currentTarget, bundle.image);
                            onAddToCart(bundle, 1);
                          }}
                          className="mt-0.5 text-sm sm:text-base font-extrabold text-[#16241B] hover:text-[#064E2B] tabular-nums cursor-pointer"
                          title="Click to add bundle to cart"
                        >
                          PKR {bundle.price.toLocaleString()}
                        </motion.button>
                      </TiltCard>
                    </motion.div>
                  );
                })}
              </div>
              </KineticBorderCard>
            </RevealBlock>
          )}

          {showSupers && (
            <RevealBlock x={28} y={14} delay={0.08}>
              <KineticBorderCard innerClassName="bg-white p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-4">
                <button
                  type="button"
                  data-cursor="OPEN"
                  onClick={onOpenSuperPage}
                  className="text-lg sm:text-xl font-bold text-[#16241B] hover:text-[#064E2B] text-left transition-colors cursor-pointer"
                >
                  SuperDeals
                </button>
                <MagneticButton
                  onClick={onGoToBestsellers}
                  strength={4}
                  dataCursor="DEALS"
                  className="px-3.5 py-1 rounded-full bg-[#E02424] hover:bg-[#C81E1E] text-white text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                >
                  <span>Up to 50% off</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </MagneticButton>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {superDealProducts.map((deal, idx) => {
                  const targetId = `search-target-prod-${deal.id}`;
                  const isMatched = highlightedTargetId === targetId;
                  return (
                    <motion.div
                      key={deal.id}
                      initial={{ opacity: 0, y: 18 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: 0.42, delay: idx * 0.06, ease: EASE_PRO }}
                    >
                      <TiltCard
                        id={targetId}
                        maxTilt={8}
                        lift={-8}
                        className={`group flex flex-col items-start text-left scroll-mt-44 rounded-xl p-1 transition-all duration-300 ${
                          isMatched ? 'ring-4 ring-[#E5C143] bg-[#FAF4DF]/60 shadow-lg scale-[1.02]' : 'hover:shadow-[0_16px_32px_-10px_rgba(6,78,43,0.26)]'
                        }`}
                      >
                        <button
                          type="button"
                          data-cursor="VIEW"
                          onClick={() => onSelectProduct(deal)}
                          className="w-full aspect-[16/10] rounded-xl bg-[#F5F5F5] overflow-hidden flex items-center justify-center hover:ring-1 hover:ring-[#064E2B]/40 transition-all cursor-pointer"
                        >
                          <FrostRevealImage
                            src={deal.image}
                            alt={deal.name}
                            variant="card"
                            delay={0.05 + idx * 0.06}
                            duration={1.0}
                            hoverZoom
                            className="w-full h-full rounded-xl"
                            imgClassName="w-full h-full object-cover"
                          />
                        </button>
                        <motion.button
                          type="button"
                          data-cursor="ADD"
                          whileHover={{ x: 2 }}
                          whileTap={{ scale: 0.94 }}
                          onClick={(e) => {
                            triggerCartFlyEvent(e.currentTarget, deal.image);
                            onAddToCart(deal, 1);
                          }}
                          className="mt-2.5 flex flex-wrap items-baseline gap-1.5 cursor-pointer"
                          title="Click to add SuperDeal to cart"
                        >
                          <span className="text-sm sm:text-base font-extrabold text-[#16241B] hover:text-[#064E2B] tabular-nums">
                            Rs. {deal.price.toLocaleString()}
                          </span>
                          {deal.originalPrice && (
                            <span className="text-xs text-stone-500 line-through tabular-nums">
                              PKR {deal.originalPrice.toLocaleString()}
                            </span>
                          )}
                        </motion.button>
                      </TiltCard>
                    </motion.div>
                  );
                })}
              </div>
              </KineticBorderCard>
            </RevealBlock>
          )}
        </div>
      </div>
    </section>
  );
}
