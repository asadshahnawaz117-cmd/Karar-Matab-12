import { motion } from 'motion/react';
import { ShieldCheck, Sprout, Users, Headset } from 'lucide-react';
import { ProductItem } from '../../data/catalog';
import {
  AnimatedCounter,
  EASE_PRO,
  RevealBlock,
  SPRING_BOUNCY,
  StaggerGrid,
  StaggerItem,
  TiltCard,
  VIEWPORT_ONCE,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';
import { AnimorioAmbientCanvas } from '../AnimorioFX';

interface BulkAndRefillsSectionProps {
  bulkProducts: ProductItem[];
  refillProducts: ProductItem[];
  highlightedTargetId: string | null;
  onSelectProduct: (product: ProductItem) => void;
  viewMode?: 'both' | 'bulk-only' | 'refill-only';
  onOpenBulkPage?: () => void;
  onOpenRefillPage?: () => void;
}

export function BulkAndRefillsSection({
  bulkProducts,
  refillProducts,
  highlightedTargetId,
  onSelectProduct,
  viewMode = 'both',
  onOpenBulkPage,
  onOpenRefillPage,
}: BulkAndRefillsSectionProps) {
  const showBulk = viewMode === 'both' || viewMode === 'bulk-only';
  const showRefills = viewMode === 'both' || viewMode === 'refill-only';

  return (
    <section className="relative bg-[#0C3B23] py-7 sm:py-9 text-white overflow-x-clip">
      <AnimorioAmbientCanvas density={20} />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <StaggerGrid
          stagger={0.075}
          className="grid grid-cols-2 lg:grid-cols-4 gap-y-4 lg:gap-0 max-w-5xl mx-auto lg:divide-x lg:divide-white/25"
        >
          <StaggerItem>
            <motion.div
              whileHover={{ y: -3, scale: 1.03 }}
              transition={SPRING_BOUNCY}
              className="group flex items-center justify-center gap-3 px-4 cursor-default"
            >
              <motion.div
                whileHover={{ rotate: [-6, 6, 0] }}
                transition={{ duration: 0.35 }}
                className="shrink-0"
              >
                <Users className="w-8 h-8 text-[#F2B729]" strokeWidth={2} />
              </motion.div>
              <div className="leading-tight">
                <p className="text-base sm:text-lg font-extrabold text-[#F5CE3A]">
                  <AnimatedCounter to={1000} suffix="+" formatLocale duration={1.45} />
                </p>
                <p className="text-xs text-emerald-50">Satisfied Customers</p>
              </div>
            </motion.div>
          </StaggerItem>
          <StaggerItem>
            <motion.div
              whileHover={{ y: -3, scale: 1.03 }}
              transition={SPRING_BOUNCY}
              className="group flex items-center justify-center gap-3 px-4 cursor-default"
            >
              <motion.div
                whileHover={{ rotate: [0, -10, 8, 0] }}
                transition={{ duration: 0.4 }}
                className="shrink-0"
              >
                <Sprout className="w-8 h-8 text-[#F2B729]" strokeWidth={2} />
              </motion.div>
              <div className="leading-tight">
                <p className="text-base sm:text-lg font-extrabold text-[#F5CE3A]">
                  <AnimatedCounter to={500} suffix="+" duration={1.35} />
                </p>
                <p className="text-xs text-emerald-50">Herbal Formulations</p>
              </div>
            </motion.div>
          </StaggerItem>
          <StaggerItem>
            <motion.div
              whileHover={{ y: -3, scale: 1.03 }}
              transition={SPRING_BOUNCY}
              className="group flex items-center justify-center gap-3 px-4 cursor-default"
            >
              <motion.div
                whileHover={{ rotate: [-6, 6, 0] }}
                transition={{ duration: 0.35 }}
                className="shrink-0"
              >
                <ShieldCheck className="w-8 h-8 text-[#F2B729]" strokeWidth={2} />
              </motion.div>
              <div className="leading-tight">
                <p className="text-base sm:text-lg font-extrabold text-[#F5CE3A]">
                  <AnimatedCounter to={100} suffix="%" duration={1.15} />
                </p>
                <p className="text-xs text-emerald-50">Pure Jari Bootiyan</p>
              </div>
            </motion.div>
          </StaggerItem>
          <StaggerItem>
            <motion.div
              whileHover={{ y: -3, scale: 1.03 }}
              transition={SPRING_BOUNCY}
              className="group flex items-center justify-center gap-3 px-4 cursor-default"
            >
              <motion.div
                whileHover={{ rotate: [0, -12, 12, 0] }}
                transition={{ duration: 0.4 }}
                className="shrink-0"
              >
                <Headset className="w-8 h-8 text-[#F2B729]" strokeWidth={2} />
              </motion.div>
              <div className="leading-tight">
                <p className="text-base sm:text-lg font-extrabold text-[#F5CE3A]">
                  <AnimatedCounter to={24} suffix="H" duration={0.95} />
                </p>
                <p className="text-xs text-emerald-50">Hakeem Support</p>
              </div>
            </motion.div>
          </StaggerItem>
        </StaggerGrid>

        <div
          className={`grid grid-cols-1 gap-5 sm:gap-6 text-[#16241B] ${
            viewMode === 'both' ? 'lg:grid-cols-2' : 'max-w-3xl mx-auto'
          }`}
        >
          {showBulk && (
            <RevealBlock
              x={-26}
              y={14}
              delay={0.04}
              className="bg-white rounded-2xl p-4 sm:p-5 shadow-md"
            >
              <div
                id="bulk-herbs-hub"
                className={`scroll-mt-40 rounded-xl transition-all ${
                  highlightedTargetId === 'bulk-herbs-hub' ? 'ring-4 ring-[#E5C143]' : ''
                }`}
              >
                <div className="mb-3.5 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#0C3B23]">
                      Bulk Saver Herbs Hub
                    </h3>
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: 0.5, ease: EASE_PRO }}
                      className="w-16 h-1 rounded-full bg-[#68B030] mt-1 origin-left"
                    />
                  </div>
                  {viewMode === 'both' && onOpenBulkPage && (
                    <motion.button
                      type="button"
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BOUNCY}
                      onClick={onOpenBulkPage}
                      className="anim-button-cycle px-3 py-1 rounded-full border text-xs font-bold cursor-pointer shrink-0 shadow-xs"
                    >
                      Open Page &rarr;
                    </motion.button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {bulkProducts.map((pack, idx) => {
                    const targetId = `search-target-prod-${pack.id}`;
                    const isMatched = highlightedTargetId === targetId;
                    return (
                      <motion.div
                        key={pack.id}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={VIEWPORT_ONCE}
                        transition={{ duration: 0.4, delay: idx * 0.06, ease: EASE_PRO }}
                      >
                        <TiltCard
                          id={targetId}
                          maxTilt={9}
                          lift={-8}
                          className={`group scroll-mt-44 rounded-xl p-1 transition-all duration-300 ${
                            isMatched ? 'ring-4 ring-[#E5C143] bg-[#FAF4DF] shadow-lg scale-105' : 'hover:shadow-[0_16px_32px_-10px_rgba(6,78,43,0.26)]'
                          }`}
                        >
                          <button
                            type="button"
                            data-cursor="VIEW"
                            onClick={() => onSelectProduct(pack)}
                            className="w-full flex flex-col items-center text-center cursor-pointer"
                          >
                            <div className="w-full aspect-square rounded-xl border border-stone-100 bg-[#F3F3F3] overflow-hidden flex items-center justify-center group-hover:border-[#064E2B]/40 transition-colors">
                              <FrostRevealImage
                                src={pack.image}
                                alt={pack.name}
                                variant="card"
                                delay={0.05 + idx * 0.05}
                                duration={0.95}
                                hoverZoom
                                className="w-full h-full rounded-xl"
                                imgClassName="w-full h-full object-cover"
                              />
                            </div>
                            <span className="mt-2 text-xs font-extrabold text-[#16241B] group-hover:text-[#064E2B] tabular-nums transition-colors">
                              PKR {pack.price.toLocaleString()}
                            </span>
                          </button>
                        </TiltCard>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </RevealBlock>
          )}

          {showRefills && (
            <RevealBlock
              x={26}
              y={14}
              delay={0.08}
              className="bg-white rounded-2xl p-4 sm:p-5 shadow-md"
            >
              <div
                id="monthly-refills"
                className={`scroll-mt-40 rounded-xl transition-all ${
                  highlightedTargetId === 'monthly-refills' ? 'ring-4 ring-[#E5C143]' : ''
                }`}
              >
                <div className="mb-3.5 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#0C3B23]">
                      Buy Again / Monthly Refills
                    </h3>
                    <motion.div
                      initial={{ scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: 0.5, ease: EASE_PRO }}
                      className="w-16 h-1 rounded-full bg-[#68B030] mt-1 origin-left"
                    />
                  </div>
                  {viewMode === 'both' && onOpenRefillPage && (
                    <motion.button
                      type="button"
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BOUNCY}
                      onClick={onOpenRefillPage}
                      className="anim-button-cycle px-3 py-1 rounded-full border text-xs font-bold cursor-pointer shrink-0 shadow-xs"
                    >
                      Open Page &rarr;
                    </motion.button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {refillProducts.map((item, idx) => {
                    const targetId = `search-target-prod-${item.id}`;
                    const isMatched = highlightedTargetId === targetId;
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={VIEWPORT_ONCE}
                        transition={{ duration: 0.4, delay: idx * 0.06, ease: EASE_PRO }}
                      >
                        <TiltCard
                          id={targetId}
                          maxTilt={9}
                          lift={-8}
                          className={`group scroll-mt-44 rounded-xl p-1 transition-all duration-300 ${
                            isMatched ? 'ring-4 ring-[#E5C143] bg-[#FAF4DF] shadow-lg scale-105' : 'hover:shadow-[0_16px_32px_-10px_rgba(6,78,43,0.26)]'
                          }`}
                        >
                          <button
                            type="button"
                            data-cursor="VIEW"
                            onClick={() => onSelectProduct(item)}
                            className="w-full flex flex-col items-center text-center cursor-pointer"
                          >
                            <div className="w-full aspect-square rounded-xl border border-stone-100 bg-[#F3F3F3] overflow-hidden flex items-center justify-center group-hover:border-[#064E2B]/40 transition-colors">
                              <FrostRevealImage
                                src={item.image}
                                alt={item.name}
                                variant="card"
                                delay={0.05 + idx * 0.05}
                                duration={0.95}
                                hoverZoom
                                className="w-full h-full rounded-xl"
                                imgClassName="w-full h-full object-cover"
                              />
                            </div>
                            <span className="mt-2 text-[11px] font-bold text-[#16241B] group-hover:text-[#064E2B] leading-tight line-clamp-1 tabular-nums transition-colors">
                              {item.badgeLabel || item.name}
                            </span>
                          </button>
                        </TiltCard>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </RevealBlock>
          )}
        </div>
      </div>
    </section>
  );
}
