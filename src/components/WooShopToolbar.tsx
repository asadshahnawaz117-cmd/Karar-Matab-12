import { ArrowUpDown, Grid3X3, List, RotateCcw, SlidersHorizontal, Tag, CheckCircle2, Globe } from 'lucide-react';
import { CURRENCIES, CurrencyCode } from '../lib/woocommerce';

export type WooSortOption =
  | 'featured'
  | 'price-asc'
  | 'price-desc'
  | 'rating-desc'
  | 'discount-desc'
  | 'reviews-desc';

export type WooPriceRange = 'all' | 'under-1000' | '1000-2500' | 'over-2500';

export type WooViewMode = 'grid' | 'list';

interface WooShopToolbarProps {
  totalCount: number;
  filteredCount: number;
  sortBy: WooSortOption;
  onSortChange: (sort: WooSortOption) => void;
  priceRange: WooPriceRange;
  onPriceRangeChange: (range: WooPriceRange) => void;
  onSaleOnly: boolean;
  onToggleSaleOnly: () => void;
  inStockOnly: boolean;
  onToggleInStockOnly: () => void;
  viewMode: WooViewMode;
  onViewModeChange: (mode: WooViewMode) => void;
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onResetAll: () => void;
}

export function WooShopToolbar({
  totalCount,
  filteredCount,
  sortBy,
  onSortChange,
  priceRange,
  onPriceRangeChange,
  onSaleOnly,
  onToggleSaleOnly,
  inStockOnly,
  onToggleInStockOnly,
  viewMode,
  onViewModeChange,
  currency,
  onCurrencyChange,
  onResetAll,
}: WooShopToolbarProps) {
  const hasActiveFilter =
    sortBy !== 'featured' || priceRange !== 'all' || onSaleOnly || inStockOnly;

  return (
    <div className="mb-5 rounded-2xl border border-stone-200/90 bg-[#FAF7EE]/85 p-3 sm:p-3.5 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Left: Result Count + Quick Woo Filter Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#064E2B] pr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="tabular-nums">
              Showing {filteredCount} of {totalCount}
            </span>
          </span>

          <button
            type="button"
            onClick={onToggleSaleOnly}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
              onSaleOnly
                ? 'bg-[#E45753] text-white border-[#E45753] shadow-xs'
                : 'bg-white text-stone-700 border-stone-200 hover:border-[#064E2B]/40'
            }`}
          >
            <Tag className="w-3 h-3" />
            <span>On Sale</span>
          </button>

          <button
            type="button"
            onClick={onToggleInStockOnly}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
              inStockOnly
                ? 'bg-[#064E2B] text-white border-[#064E2B] shadow-xs'
                : 'bg-white text-stone-700 border-stone-200 hover:border-[#064E2B]/40'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>In Stock</span>
          </button>

          {/* Price Range Select */}
          <select
            aria-label="Filter by price range"
            value={priceRange}
            onChange={(e) => onPriceRangeChange(e.target.value as WooPriceRange)}
            className="h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-[11px] font-semibold text-stone-700 focus:outline-none focus:border-[#064E2B] cursor-pointer"
          >
            <option value="all">All Prices</option>
            <option value="under-1000">Under Rs. 1,000</option>
            <option value="1000-2500">Rs. 1,000 – 2,500</option>
            <option value="over-2500">Over Rs. 2,500</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#064E2B] hover:bg-[#DCEEE1]/60 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {/* Right: Currency + Sort + Grid/List Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 h-8 px-2 rounded-lg border border-stone-200 bg-white text-[11px] font-semibold text-stone-700">
            <Globe className="w-3 h-3 text-[#064E2B]" />
            <select
              aria-label="Select store currency"
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
              className="bg-transparent focus:outline-none font-bold text-[#064E2B] cursor-pointer"
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-stone-200 bg-white text-[11px] font-semibold text-stone-700">
            <ArrowUpDown className="w-3 h-3 text-[#064E2B]" />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as WooSortOption)}
              className="bg-transparent focus:outline-none font-semibold text-stone-800 cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Top Rated</option>
              <option value="discount-desc">Biggest Discount</option>
              <option value="reviews-desc">Most Reviewed</option>
            </select>
          </div>

          <div
            role="group"
            aria-label="Product layout view"
            className="inline-flex items-center rounded-lg border border-stone-200 bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label="Grid view"
              title="Grid View"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#064E2B] text-[#E5C143]'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label="List view"
              title="List View"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#064E2B] text-[#E5C143]'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
