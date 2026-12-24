import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Eye, GitCompareArrows, Heart, Star } from 'lucide-react';
import { ProductItem, HealthCategoryId, HEALTH_CATEGORIES } from '../../data/catalog';
import {
  EASE_PRO,
  KineticHeading,
  KineticHoverText,
  SPRING_BOUNCY,
  TiltCard,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';
import { LiquidRippleButton, triggerCartFlyEvent } from '../AnimorioFX';
import {
  CurrencyCode,
  InventoryEntry,
  formatMoney,
  getProductInventory,
} from '../../lib/woocommerce';
import {
  WooPriceRange,
  WooShopToolbar,
  WooSortOption,
  WooViewMode,
} from '../WooShopToolbar';

interface BestsellersSectionProps {
  products: ProductItem[];
  selectedCategory: HealthCategoryId;
  highlightedTargetId: string | null;
  onSelectCategory: (cat: HealthCategoryId) => void;
  onSelectProduct: (product: ProductItem) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
  onResetFilters: () => void;
  showCategoryFilterBar?: boolean;
  // WooCommerce enhancements (optional with clean defaults)
  wishlistIds?: string[];
  onToggleWishlist?: (productId: string) => void;
  compareIds?: string[];
  onToggleCompare?: (productId: string) => void;
  inventoryMap?: Record<string, InventoryEntry>;
  currency?: CurrencyCode;
  onCurrencyChange?: (currency: CurrencyCode) => void;
  recentProducts?: ProductItem[];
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
  wishlistIds = [],
  onToggleWishlist,
  compareIds = [],
  onToggleCompare,
  inventoryMap = {},
  currency = 'PKR',
  onCurrencyChange,
  recentProducts = [],
}: BestsellersSectionProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<WooSortOption>('featured');
  const [priceRange, setPriceRange] = useState<WooPriceRange>('all');
  const [onSaleOnly, setOnSaleOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [viewMode, setViewMode] = useState<WooViewMode>('grid');

  const handleAdd = (product: ProductItem) => {
    onAddToCart(product, 1);
    setRecentlyAddedId(product.id);
    setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 900);
  };

  const displayProducts = useMemo(() => {
    let list = [...products];

    if (onSaleOnly) {
      list = list.filter((p) => Boolean(p.discountBadge || (p.originalPrice && p.originalPrice > p.price)));
    }
    if (inStockOnly) {
      list = list.filter((p) => getProductInventory(p, inventoryMap).status !== 'outofstock');
    }
    if (priceRange === 'under-1000') {
      list = list.filter((p) => p.price < 1000);
    } else if (priceRange === '1000-2500') {
      list = list.filter((p) => p.price >= 1000 && p.price <= 2500);
    } else if (priceRange === 'over-2500') {
      list = list.filter((p) => p.price > 2500);
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating-desc') {
      list.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
    } else if (sortBy === 'reviews-desc') {
      list.sort((a, b) => b.reviewsCount - a.reviewsCount);
    } else if (sortBy === 'discount-desc') {
      const pct = (p: ProductItem) =>
        p.originalPrice && p.originalPrice > p.price
          ? ((p.originalPrice - p.price) / p.originalPrice) * 100
          : 0;
      list.sort((a, b) => pct(b) - pct(a));
    }

    return list;
  }, [products, onSaleOnly, inStockOnly, priceRange, sortBy, inventoryMap]);

  const handleResetToolbar = () => {
    setSortBy('featured');
    setPriceRange('all');
    setOnSaleOnly(false);
    setInStockOnly(false);
  };

  return (
    <section
      id="bestsellers-section"
      className={`bg-white py-9 sm:py-11 scroll-mt-40 transition-all ${
        highlightedTargetId === 'bestsellers-section' ? 'ring-4 ring-[#E5C143] ring-inset' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center mb-5 gap-2">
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
                Showing <strong className="text-[#064E2B]">{selectedCategory}</strong> ({displayProducts.length})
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

        {/* WooCommerce Catalog Toolbar */}
        <WooShopToolbar
          totalCount={products.length}
          filteredCount={displayProducts.length}
          sortBy={sortBy}
          onSortChange={setSortBy}
          priceRange={priceRange}
          onPriceRangeChange={setPriceRange}
          onSaleOnly={onSaleOnly}
          onToggleSaleOnly={() => setOnSaleOnly((v) => !v)}
          inStockOnly={inStockOnly}
          onToggleInStockOnly={() => setInStockOnly((v) => !v)}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          currency={currency}
          onCurrencyChange={(c) => onCurrencyChange?.(c)}
          onResetAll={handleResetToolbar}
        />

        {displayProducts.length === 0 ? (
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
              onClick={() => {
                handleResetToolbar();
                onResetFilters();
              }}
              className="anim-button-cycle mt-3 px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
            >
              Reset All Filters
            </motion.button>
          </motion.div>
        ) : viewMode === 'list' ? (
          /* ================= WOOCOMMERCE LIST VIEW ================= */
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {displayProducts.map((product, index) => {
                const inv = getProductInventory(product, inventoryMap);
                const isWish = wishlistIds.includes(product.id);
                const isCmp = compareIds.includes(product.id);
                const isAdded = recentlyAddedId === product.id;

                return (
                  <motion.div
                    key={product.id}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.2), ease: EASE_PRO }}
                    className="flex flex-col sm:flex-row gap-4 p-3.5 rounded-2xl border border-stone-200 bg-white hover:border-[#064E2B]/40 hover:shadow-md transition-all"
                  >
                    <button
                      type="button"
                      data-cursor="VIEW"
                      onClick={() => onSelectProduct(product)}
                      className="relative w-full sm:w-36 h-36 rounded-xl bg-[#F6F6F6] p-2 shrink-0 flex items-center justify-center overflow-hidden cursor-pointer"
                    >
                      {product.discountBadge && (
                        <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full bg-[#E45753] text-white text-[10px] font-bold">
                          {product.discountBadge}
                        </span>
                      )}
                      <FrostRevealImage
                        src={product.image}
                        alt={product.name}
                        variant="card"
                        replayOnScroll={false}
                        className="w-full h-full flex items-center justify-center"
                        imgClassName="max-h-full max-w-full object-contain"
                      />
                    </button>

                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] mb-1">
                          <span className="font-bold uppercase tracking-wider text-[#064E2B]">
                            {product.category}
                          </span>
                          <span className="text-stone-300">•</span>
                          <span className="font-mono text-stone-400">SKU: {inv.sku}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold ${
                              inv.status === 'outofstock'
                                ? 'bg-red-100 text-red-700'
                                : inv.status === 'lowstock'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {inv.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left cursor-pointer"
                        >
                          <h3 className="text-sm sm:text-base font-extrabold text-[#16241B] hover:text-[#064E2B] transition-colors">
                            {product.name}
                          </h3>
                        </button>
                        <p className="text-xs text-stone-600 line-clamp-2 mt-1">
                          {product.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-3">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-base font-black text-[#064E2B] tabular-nums">
                              {formatMoney(product.price, currency)}
                            </span>
                            {product.originalPrice && (
                              <span className="text-xs text-stone-400 line-through tabular-nums">
                                {formatMoney(product.originalPrice, currency)}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-xs text-stone-600">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span className="font-bold">{product.rating}</span>
                            <span className="text-stone-400">({product.reviewsCount})</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {onToggleWishlist && (
                            <button
                              type="button"
                              onClick={() => onToggleWishlist(product.id)}
                              aria-label={isWish ? 'Remove from wishlist' : 'Add to wishlist'}
                              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                                isWish
                                  ? 'bg-rose-50 border-rose-300 text-rose-600'
                                  : 'border-stone-200 text-stone-500 hover:text-rose-600 hover:border-rose-200'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${isWish ? 'fill-current' : ''}`} />
                            </button>
                          )}
                          {onToggleCompare && (
                            <button
                              type="button"
                              onClick={() => onToggleCompare(product.id)}
                              aria-label={isCmp ? 'Remove from compare' : 'Compare product'}
                              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                                isCmp
                                  ? 'bg-[#DCEEE1] border-[#064E2B] text-[#064E2B]'
                                  : 'border-stone-200 text-stone-500 hover:text-[#064E2B]'
                              }`}
                            >
                              <GitCompareArrows className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            aria-label="Quick view"
                            className="p-2 rounded-lg border border-stone-200 text-stone-500 hover:text-[#064E2B] cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <LiquidRippleButton
                            dataCursor="ADD"
                            disabled={inv.status === 'outofstock'}
                            onClick={(e) => {
                              triggerCartFlyEvent(e.currentTarget, product.image);
                              handleAdd(product);
                            }}
                            className={`anim-sheen-btn px-4 py-2 rounded-lg text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                              isAdded ? 'bg-[#16A34A]' : 'bg-[#064E2B] hover:bg-[#054424]'
                            }`}
                          >
                            {inv.status === 'outofstock'
                              ? 'Out of Stock'
                              : isAdded
                                ? 'Added!'
                                : 'Add to Cart'}
                          </LiquidRippleButton>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        ) : (
          /* ================= WOOCOMMERCE GRID VIEW ================= */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
            <AnimatePresence mode="popLayout">
              {displayProducts.map((product, index) => {
                const targetId =
                  product.section === 'bestseller'
                    ? `search-target-prod-${product.id}`
                    : `search-target-filtered-${product.id}`;
                const isMatched = highlightedTargetId === targetId;
                const isAdded = recentlyAddedId === product.id;
                const inv = getProductInventory(product, inventoryMap);
                const isWish = wishlistIds.includes(product.id);
                const isCmp = compareIds.includes(product.id);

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
                        <div className="relative w-full h-28 flex items-center justify-center rounded-lg bg-[#F6F6F6] overflow-hidden mb-2.5">
                          <button
                            type="button"
                            data-cursor="VIEW"
                            onClick={() => onSelectProduct(product)}
                            className="w-full h-full flex items-center justify-center cursor-pointer"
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

                          {/* WooCommerce Corner Quick Actions (Wishlist & Compare) */}
                          {(onToggleWishlist || onToggleCompare) && (
                            <div className="absolute top-1.5 right-1.5 z-20 flex flex-col gap-1">
                              {onToggleWishlist && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleWishlist(product.id);
                                  }}
                                  aria-label={isWish ? 'Remove from wishlist' : 'Add to wishlist'}
                                  title={isWish ? 'Saved in Wishlist' : 'Add to Wishlist'}
                                  className={`w-6 h-6 rounded-full flex items-center justify-center border shadow-xs transition-all cursor-pointer ${
                                    isWish
                                      ? 'bg-rose-500 border-rose-500 text-white opacity-100'
                                      : 'bg-white/95 border-stone-200 text-stone-500 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 hover:text-rose-500'
                                  }`}
                                >
                                  <Heart className={`w-3 h-3 ${isWish ? 'fill-current' : ''}`} />
                                </button>
                              )}
                              {onToggleCompare && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleCompare(product.id);
                                  }}
                                  aria-label={isCmp ? 'Remove from compare' : 'Add to compare'}
                                  title={isCmp ? 'In Compare List' : 'Compare'}
                                  className={`w-6 h-6 rounded-full flex items-center justify-center border shadow-xs transition-all cursor-pointer ${
                                    isCmp
                                      ? 'bg-[#064E2B] border-[#064E2B] text-[#E5C143] opacity-100'
                                      : 'bg-white/95 border-stone-200 text-stone-500 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 hover:text-[#064E2B]'
                                  }`}
                                >
                                  <GitCompareArrows className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}

                          {/* Subtle Low/Out Stock Indicator */}
                          {inv.status !== 'instock' && (
                            <span
                              className={`absolute bottom-1 left-1.5 z-20 px-1.5 py-0.5 rounded text-[9px] font-bold shadow-xs ${
                                inv.status === 'outofstock'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-amber-500 text-white'
                              }`}
                            >
                              {inv.label}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left w-full cursor-pointer"
                        >
                          <h3 className="text-xs sm:text-[13px] font-bold text-[#16241B] leading-snug line-clamp-2 min-h-[2.3em] hover:text-[#064E2B] transition-colors">
                            {product.name}
                          </h3>
                        </button>

                        <div className="flex items-center justify-between gap-1 my-1">
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[...Array(5)].map((_, idx) => (
                              <Star key={idx} className="w-3 h-3 fill-current" />
                            ))}
                          </div>
                          <span className="text-[9px] font-mono text-stone-400 truncate">
                            {inv.sku.slice(-7)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-1.5 mb-2.5">
                          <span className="text-sm font-extrabold text-[#16241B] tabular-nums">
                            {formatMoney(product.price, currency)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] text-stone-400 line-through tabular-nums">
                              {formatMoney(product.originalPrice, currency)}
                            </span>
                          )}
                        </div>
                      </div>

                      <LiquidRippleButton
                        dataCursor="ADD"
                        disabled={inv.status === 'outofstock'}
                        onClick={(e) => {
                          triggerCartFlyEvent(e.currentTarget, product.image);
                          handleAdd(product);
                        }}
                        className={`anim-sheen-btn w-full py-2 rounded-lg text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                          isAdded
                            ? 'bg-[#16A34A]'
                            : 'bg-[#064E2B] hover:bg-[#054424]'
                        }`}
                      >
                        <AnimatePresence mode="wait">
                          {inv.status === 'outofstock' ? (
                            <span key="oos">Out of Stock</span>
                          ) : isAdded ? (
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
                      </LiquidRippleButton>
                    </TiltCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Recently Viewed Products Strip */}
        {recentProducts.length > 0 && (
          <div className="mt-8 pt-6 border-t border-stone-200">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#064E2B] mb-3">
              Recently Viewed Remedies
            </h3>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {recentProducts.slice(0, 6).map((rp) => (
                <button
                  key={rp.id}
                  type="button"
                  onClick={() => onSelectProduct(rp)}
                  className="shrink-0 w-44 flex items-center gap-2.5 p-2 rounded-xl border border-stone-200 bg-[#FAF7EE]/60 hover:border-[#064E2B]/40 transition-colors cursor-pointer text-left"
                >
                  <img
                    src={rp.image}
                    alt={rp.name}
                    className="w-11 h-11 rounded-lg bg-white p-1 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-stone-900 truncate">{rp.name}</p>
                    <p className="text-[11px] font-extrabold text-[#064E2B] tabular-nums">
                      {formatMoney(rp.price, currency)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
