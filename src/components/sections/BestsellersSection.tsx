import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Star } from 'lucide-react';
import { ProductItem, HealthCategoryId, HEALTH_CATEGORIES } from '../../data/catalog';
import {
  EASE_PRO,
  KineticHeading,
  KineticHoverText,
  SPRING_BOUNCY,
  TiltCard,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';

interface BestsellersSectionProps {
  products: ProductItem[];
  selectedCategory: HealthCategoryId;
  highlightedTargetId: string | null;
  onSelectCategory: (cat: HealthCategoryId) => void;
  onSelectProduct: (product: ProductItem) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
  onResetFilters: () => void;
  showCategoryFilterBar?: boolean;
}

export function BestsellersSection({
  products,
  selectedCategory,
  highlightedTargetId,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onResetFilters,
  showCategoryFilterBar = false,
}: BestsellersSectionProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const handleAdd = (product: ProductItem) => {
    onAddToCart(product, 1);
    setRecentlyAddedId(product.id);
    setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 900);
  };

  return (
    <section
      id="bestsellers-section"
      className={`bg-white py-9 sm:py-11 scroll-mt-40 transition-all ${
        highlightedTargetId === 'bestsellers-section' ? 'ring-4 ring-[#E5C143] ring-inset' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center mb-6 gap-2">
          <KineticHeading
            text="Bestselling Herbal Products & Flash Offers"
            as="h2"
            className="text-xl sm:text-2xl font-bold text-center text-[#16241B]"
          />

          {showCategoryFilterBar && (
            <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className={`anim-button-cycle relative px-3 py-1 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === 'all' ? 'ring-2 ring-[#064E2B]' : ''
                }`}
              >
                <span className="relative z-10">All Remedies</span>
              </button>
              {HEALTH_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className={`anim-button-cycle relative px-3 py-1 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                      active ? 'ring-2 ring-[#064E2B]' : ''
                    }`}
                  >
                    <span className="relative z-10">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedCategory !== 'all' && (
            <div className="flex items-center gap-2 text-xs text-stone-600">
              <span>
                Showing <strong className="text-[#064E2B]">{selectedCategory}</strong> ({products.length})
              </span>
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className="anim-button-cycle px-2.5 py-0.5 rounded border font-semibold cursor-pointer"
              >
                Show All
              </button>
            </div>
          )}
        </div>

        {products.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE_PRO }}
            className="py-12 text-center bg-stone-50 rounded-2xl border border-stone-200"
          >
            <p className="text-sm font-semibold text-stone-700">
              No herbal formulations matched your filter.
            </p>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onResetFilters}
              className="anim-button-cycle mt-3 px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
            >
              Reset Filters
            </motion.button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
            <AnimatePresence mode="popLayout">
              {products.map((product, index) => {
                const targetId =
                  product.section === 'bestseller'
                    ? `search-target-prod-${product.id}`
                    : `search-target-filtered-${product.id}`;
                const isMatched = highlightedTargetId === targetId;
                const isAdded = recentlyAddedId === product.id;

                return (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, y: 26, scale: 0.94 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    viewport={{ once: true, amount: 0.08 }}
                    transition={{
                      duration: 0.46,
                      delay: Math.min(index * 0.055, 0.34),
                      ease: EASE_PRO,
                    }}
                  >
                    <TiltCard
                      id={targetId}
                      maxTilt={9}
                      lift={-8}
                      className={`group h-full bg-white rounded-xl border p-2.5 flex flex-col justify-between transition-all duration-300 scroll-mt-44 ${
                        isMatched
                          ? 'border-[#E5C143] ring-4 ring-[#E5C143] shadow-xl scale-[1.03]'
                          : 'border-stone-200/90 hover:border-[#064E2B]/40 hover:shadow-[0_18px_36px_-10px_rgba(6,78,43,0.28)]'
                      }`}
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="relative w-full h-28 flex items-center justify-center rounded-lg bg-[#F6F6F6] overflow-hidden mb-2.5 cursor-pointer"
                        >
                          {product.discountBadge && (
                            <motion.span
                              initial={{ scale: 0.75, rotate: -6 }}
                              whileInView={{ scale: 1, rotate: 0 }}
                              viewport={{ once: true }}
                              transition={SPRING_BOUNCY}
                              className="absolute top-1.5 left-1.5 z-20 px-2 py-0.5 rounded-full bg-[#E45753] text-white text-[10px] font-bold tracking-tight shadow-xs"
                            >
                              {product.discountBadge}
                            </motion.span>
                          )}
                          <FrostRevealImage
                            src={product.image}
                            alt={product.name}
                            variant="card"
                            delay={0.04 + (index % 6) * 0.045}
                            duration={0.95}
                            className="w-full h-full flex items-center justify-center rounded-lg"
                            imgClassName="max-h-full max-w-full object-contain transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-1"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left w-full cursor-pointer"
                        >
                          <h3 className="text-xs sm:text-[13px] font-bold text-[#16241B] leading-snug line-clamp-2 min-h-[2.3em] hover:text-[#064E2B] transition-colors">
                            {product.name}
                          </h3>
                        </button>

                        <div className="flex items-center gap-0.5 text-amber-400 my-1.5">
                          {[...Array(5)].map((_, idx) => (
                            <Star key={idx} className="w-3 h-3 fill-current" />
                          ))}
                        </div>

                        <div className="flex flex-wrap items-baseline gap-1.5 mb-2.5">
                          <span className="text-sm font-extrabold text-[#16241B] tabular-nums">
                            Rs. {product.price.toLocaleString()}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] text-stone-400 line-through tabular-nums">
                              PKR {product.originalPrice.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <motion.button
                        type="button"
                        animate={isAdded ? { scale: [1, 0.9, 1.07, 1] } : { scale: 1 }}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.91 }}
                        transition={SPRING_BOUNCY}
                        onClick={() => handleAdd(product)}
                        className={`anim-sheen-btn w-full py-2 rounded-lg text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                          isAdded
                            ? 'bg-[#16A34A]'
                            : 'bg-[#064E2B] hover:bg-[#054424]'
                        }`}
                      >
                        <AnimatePresence mode="wait">
                          {isAdded ? (
                            <motion.span
                              key="added"
                              initial={{ scale: 0.65, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              exit={{ scale: 0.65, opacity: 0 }}
                              transition={SPRING_BOUNCY}
                              className="inline-flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Added!</span>
                            </motion.span>
                          ) : (
                            <motion.span
                              key="idle"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.14 }}
                            >
                              <KineticHoverText text="Add to Cart" />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.button>
                    </TiltCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}
