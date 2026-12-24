import { useState, useRef, useEffect, FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Heart, LayoutDashboard, LogIn, LogOut, Package, Search, ShoppingCart, User as UserIcon, X, Sun, Moon, Mic } from 'lucide-react';
import {
  NAV_ITEMS,
  NavCategoryItem,
  ProductItem,
  SearchResultEntry,
  searchSiteItems,
} from '../data/catalog';
import { KararLeafMark } from './Icons';
import { PWAInstallButton } from './PWAInstallButton';
import {
  EASE_PRO,
  KineticHoverText,
  MagneticButton,
  ScrollProgressHairline,
  SPRING_BOUNCY,
} from './MotionPrimitives';
import { speakPhrase, speakSignInGuide, stopSpeaking } from '../lib/speech';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  activeNavId: string;
  onSelectNav: (item: NavCategoryItem) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenWhatsApp: () => void;
  onOpenTrack?: () => void;
  onResetHome: () => void;
  onJumpToResult: (entry: SearchResultEntry, index: number) => void;
  onSubmitSearch: (explicitQuery?: string) => void;
  onSelectNavFromSearch?: (item: NavCategoryItem) => void;
  onOpenBackend?: () => void;
  announcementText?: string;
  products?: ProductItem[];
  userEmail?: string | null;
  userName?: string | null;
  signingIn?: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  isLightsOn?: boolean;
  onOpenLampModal?: () => void;
  onOpenVoiceSearch?: () => void;
  wishlistCount?: number;
  onOpenWishlist?: () => void;
  onOpenMyAccount?: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  activeNavId,
  onSelectNav,
  cartCount,
  onOpenCart,
  onOpenWhatsApp,
  onOpenTrack,
  onResetHome,
  onJumpToResult,
  onSubmitSearch,
  onSelectNavFromSearch,
  onOpenBackend,
  announcementText,
  products,
  userEmail,
  userName,
  signingIn = false,
  onSignIn,
  onSignOut,
  isLightsOn = true,
  onOpenLampModal,
  onOpenVoiceSearch,
  wishlistCount = 0,
  onOpenWishlist,
  onOpenMyAccount,
}: HeaderProps) {
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!userEmail) {
      setAccountMenuOpen(false);
    }
  }, [userEmail]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target);
      const inMobile = mobileSearchRef.current?.contains(target);
      const inAccount = accountMenuRef.current?.contains(target);
      if (!inDesktop && !inMobile) {
        setSearchOpen(false);
      }
      if (!inAccount) {
        setAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAccountMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const allMatches = searchSiteItems(searchQuery, products);
  const dropdownMatches = allMatches.slice(0, 20);

  const handleSelectEntry = (entry: SearchResultEntry, index: number) => {
    setSearchOpen(false);
    if (entry.id === 'page-backend' && onOpenBackend) {
      speakPhrase('Page name is Admin Backend Portal');
      onOpenBackend();
      return;
    }
    if (entry.kind === 'page') {
      speakPhrase(`Page name is ${entry.title}`);
    } else {
      speakPhrase(`Searching for ${entry.title}`);
    }
    onJumpToResult(entry, index);
  };

  const handleInputChange = (val: string) => {
    onSearchChange(val);
    const clean = val.trim().toLowerCase();
    if (
      (clean === 'backand' ||
        clean === 'back and' ||
        clean === 'back-and' ||
        clean === 'backend' ||
        clean === 'back-end' ||
        clean === 'admin' ||
        clean === 'dashboard') &&
      onOpenBackend
    ) {
      setSearchOpen(false);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      onOpenBackend();
      return;
    }

    setSearchOpen(true);
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = searchQuery.trim().toLowerCase();
    if (!clean) return;
    setSearchOpen(false);

    if (
      (clean === 'backand' ||
        clean === 'backend' ||
        clean === 'back and' ||
        clean === 'back-and' ||
        clean === 'back-end' ||
        clean === 'admin' ||
        clean === 'dashboard') &&
      onOpenBackend
    ) {
      speakPhrase('Page name is Admin Backend Portal');
      onSubmitSearch(searchQuery);
      return;
    }

    if (allMatches.length > 0) {
      const top = allMatches[0];
      if (top.kind === 'page') {
        speakPhrase(`Page name is ${top.title}`);
      } else {
        speakPhrase(`Searching for ${top.title}`);
      }
    }

    onSubmitSearch(searchQuery);
  };

  const handleSearchButtonClick = () => {
    if (!searchExpanded) {
      setSearchExpanded(true);
      setSearchOpen(true);
      speakPhrase('Hello sir, I can help you');
    } else {
      setSearchOpen((prev) => !prev);
    }
  };

  const renderDropdown = (isOpen: boolean = searchOpen) => {
    const popularSearches = [
      'Herbal Capsules',
      'Pure Shilajit',
      'Amla Powder',
      'Neem Powder',
      'Moringa Powder',
      'Majoon e Ajeeb',
      'Piles Care',
      'Pain Relief Oil',
    ];

    const quickPages = [
      { label: 'Home Storefront', id: 'home' },
      { label: 'Shop by Health Category', id: 'categories' },
      { label: 'Herbal Remedies & Bestsellers', id: 'bestsellers' },
      { label: 'Jari Bootiyan (Bulk Herbs)', id: 'bulk-herbs' },
      { label: 'Custom Herbal Baskets', id: 'custom-baskets' },
      { label: "Today's Deals", id: 'todays-deals' },
      { label: 'Bundle Deals', id: 'bundle-deals' },
      { label: 'SuperDeals', id: 'super-deals' },
      { label: 'Buy Again / Monthly Refills', id: 'monthly-refills' },
      { label: 'Upcoming Formulations', id: 'upcoming' },
      { label: 'Book Hakeem Consultation', id: 'hakeem-consult' },
      { label: 'Hikmat Journal (Blog)', id: 'blog' },
      { label: 'Track Order Status', id: 'track' },
      { label: 'About Us', id: 'about' },
      { label: 'Our Policies', id: 'policies' },
      { label: 'Contact Us', id: 'contact' },
    ];

    return (
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.16, ease: EASE_PRO }}
            className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-stone-200 rounded-2xl shadow-2xl overflow-hidden z-50 p-4"
          >
            {searchQuery.trim().length > 0 ? (
              dropdownMatches.length > 0 ? (
                <>
                  <ul className="divide-y divide-stone-100 max-h-80 overflow-y-auto">
                    {dropdownMatches.map((entry, idx) => (
                      <li key={entry.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectEntry(entry, idx)}
                          className="w-full px-3.5 py-2.5 flex items-center gap-3 hover:bg-[#FAF4DF]/75 text-left transition-colors cursor-pointer"
                        >
                          <img
                            src={entry.image}
                            alt={entry.title}
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 object-contain rounded-lg bg-[#F6F6F6] border border-stone-100 p-0.5 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-stone-900 truncate">{entry.title}</p>
                            <p className="text-xs text-[#064E2B] font-medium truncate">
                              {entry.displaySection}
                            </p>
                          </div>
                          {'price' in entry && entry.price !== undefined ? (
                            <span className="text-sm font-bold text-[#064E2B] tabular-nums shrink-0">
                              Rs. {entry.price.toLocaleString()}
                            </span>
                          ) : (
                            <span className="anim-button-cycle text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0">
                              Go &rarr;
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      const top = allMatches[0];
                      if (top) {
                        speakPhrase(
                          top.kind === 'page'
                            ? `Page name is ${top.title}`
                            : `Searching for ${top.title}`
                        );
                      }
                      onSubmitSearch();
                    }}
                    className="anim-button-cycle w-full mt-2 px-4 py-2 text-xs font-bold text-center rounded-xl border transition-colors cursor-pointer"
                  >
                    Jump to item on page ({allMatches.length} {allMatches.length === 1 ? 'match' : 'matches'}) &rarr;
                  </button>
                </>
              ) : (
                <div className="px-4 py-4 text-sm text-stone-500 text-center">
                  No items found for &ldquo;{searchQuery}&rdquo;
                </div>
              )
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2.5">
                    Popular Searches
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {popularSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          speakPhrase(`Searching for ${term}`);
                          onSearchChange(term);
                          onSubmitSearch(term);
                        }}
                        className="anim-button-cycle px-3 py-1.5 rounded-full border text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100">
                  <div className="text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-2">
                    Quick Storefront Pages
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-52 overflow-y-auto no-scrollbar">
                    {quickPages.map((page) => (
                      <button
                        key={page.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          onSearchChange('');
                          const matchedNav = NAV_ITEMS.find((n) => n.pageId === page.id || n.id === page.id);
                          const targetNav: NavCategoryItem = matchedNav || {
                            id: page.id,
                            label: page.label,
                            pageId: page.id as any,
                          };
                          if (onSelectNavFromSearch) {
                            onSelectNavFromSearch(targetNav);
                          } else {
                            onSelectNav(targetNav);
                          }
                        }}
                        className="anim-button-cycle flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-bold text-left transition-colors cursor-pointer group"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current group-hover:scale-125 transition-transform shrink-0" />
                        <span className="truncate">{page.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    );
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
        isScrolled
          ? 'bg-white shadow-md border-b border-stone-200'
          : 'bg-white/75 backdrop-blur-md shadow-none border-b border-stone-200/40'
      }`}
    >
      <ScrollProgressHairline />
      {/* Top Green Announcement Strip with Shimmer */}
      <div className="relative w-full bg-[#064E2B] text-white text-[11px] sm:text-xs font-medium py-1.5 px-4 text-center overflow-hidden">
        <span
          aria-hidden="true"
          className="anim-ribbon-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#E5C143]/22 to-transparent"
        />
        <span className="relative z-10">
          {announcementText || 'Free Delivery Over Rs. 2000 | 100% Pure Unani Herbal Care'}
        </span>
      </div>

      {/* Main White Header Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2.5 sm:gap-5">
        {/* Brand Wordmark matching Karar Matab logo */}
        <motion.button
          type="button"
          onClick={onResetHome}
          whileHover={{ scale: 1.025 }}
          whileTap={{ scale: 0.975 }}
          transition={{ duration: 0.16, ease: EASE_PRO }}
          className="flex items-center gap-2 shrink-0 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#064E2B] rounded-md cursor-pointer"
        >
          <KararLeafMark className="w-11 h-11 sm:w-12 sm:h-12 shrink-0" />
          <div className="leading-[1.02]">
            <span className="block text-base sm:text-xl font-extrabold text-[#0B4620] tracking-tight whitespace-nowrap">
              Karar
            </span>
            <span className="block text-base sm:text-xl font-extrabold text-[#0B4620] tracking-tight whitespace-nowrap">
              Matab
            </span>
          </div>
        </motion.button>

        {/* Collapsible Search Button matching video reference (Click to expand into search bar) */}
        <div ref={desktopSearchRef} className="relative flex-1 max-w-xl hidden md:flex items-center justify-center">
          {!searchExpanded ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_BOUNCY}
              onClick={handleSearchButtonClick}
              aria-label="Open search"
              className="anim-button-cycle w-11 h-11 rounded-full flex items-center justify-center shadow-md cursor-pointer border-2"
            >
              <Search className="w-5 h-5" />
            </motion.button>
          ) : (
            <motion.form
              initial={{ width: 44, opacity: 0 }}
              animate={{ width: '100%', opacity: 1 }}
              transition={{ duration: 0.32, ease: EASE_PRO }}
              onSubmit={handleFormSubmit}
              className="relative flex items-center w-full"
            >
              <div className="absolute left-3 w-7 h-7 rounded-full bg-[#064E2B]/10 flex items-center justify-center pointer-events-none shrink-0">
                <KararLeafMark className="w-5 h-5 text-[#064E2B]" />
              </div>
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchOpen(false);
                    setSearchExpanded(false);
                  }
                }}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Search remedies, pages, herbs (e.g. a, b, Pure Shilajit)..."
                aria-label="Search herbal products"
                className="w-full h-11 pl-12 pr-32 rounded-full border border-[#064E2B]/40 bg-white text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/20 transition-all shadow-md"
              />

              <div className="absolute right-2 flex items-center gap-1">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  title="Search"
                  aria-label="Submit search"
                  className="anim-button-cycle w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onOpenVoiceSearch) {
                      setSearchOpen(false);
                      onOpenVoiceSearch();
                    } else {
                      stopSpeaking();
                      onSearchChange('Pure Shilajit');
                      setSearchOpen(true);
                    }
                  }}
                  title="Search by voice"
                  aria-label="Voice search"
                  className="anim-button-cycle w-8 h-8 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchExpanded(false);
                  }}
                  title="Close search"
                  aria-label="Close search"
                  className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.form>
          )}

          {renderDropdown(searchOpen && searchExpanded)}
        </div>

        {/* Right Actions: Account + Cart + Track + Lamp + Install App + Order on WhatsApp */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-end gap-1.5 sm:gap-2.5 shrink-0">
          {userEmail ? (
            <div ref={accountMenuRef} className="relative">
              <motion.button
                type="button"
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.15, ease: EASE_PRO }}
                aria-expanded={accountMenuOpen}
                aria-haspopup="menu"
                aria-label="Account and Sign Out options"
                title={`Signed in as ${userEmail} — click for Sign Out`}
                className="anim-button-cycle inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <UserIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[88px] sm:max-w-[120px] truncate">
                  {userName || userEmail.split('@')[0]}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </motion.button>

              <AnimatePresence>
                {accountMenuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: -6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.97 }}
                    transition={{ duration: 0.15, ease: EASE_PRO }}
                    className="absolute right-0 top-full mt-2 w-64 bg-white border border-stone-200 rounded-2xl shadow-2xl p-3 z-50 space-y-2"
                  >
                    <div className="px-2.5 py-2 rounded-xl bg-[#F4F8F5] border border-[#064E2B]/15">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#064E2B]">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span>Signed In</span>
                      </div>
                      <p className="text-xs font-bold text-stone-900 truncate mt-0.5">
                        {userName || userEmail.split('@')[0]}
                      </p>
                      <p className="text-[11px] text-stone-600 truncate">{userEmail}</p>
                    </div>

                    {onOpenMyAccount && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          onOpenMyAccount();
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#064E2B]/20 bg-[#DCEEE1]/50 hover:bg-[#DCEEE1] text-[#064E2B] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>My Account &amp; Orders</span>
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignOut();
                      }}
                      className="anim-button-cycle w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      disabled={signingIn}
                      onMouseEnter={() => speakSignInGuide()}
                      onFocus={() => speakSignInGuide()}
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignIn();
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 disabled:opacity-60 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 text-[#064E2B]" />
                      <span>{signingIn ? 'Signing in...' : 'Sign In Another Email'}</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <motion.button
              type="button"
              disabled={signingIn}
              onMouseEnter={() => speakSignInGuide()}
              onFocus={() => speakSignInGuide()}
              onClick={onSignIn}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.15, ease: EASE_PRO }}
              className="anim-button-cycle inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border disabled:opacity-60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{signingIn ? 'Signing in...' : 'Sign In'}</span>
            </motion.button>
          )}

          {onOpenWishlist && (
            <motion.button
              type="button"
              data-cursor="OPEN"
              onClick={onOpenWishlist}
              whileHover={{ scale: 1.09, y: -1 }}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_BOUNCY}
              aria-label={`Open wishlist with ${wishlistCount} saved items`}
              title="Saved Wishlist"
              className="relative p-2 rounded-lg text-stone-700 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
            >
              <Heart className={`w-5 h-5 ${wishlistCount > 0 ? 'fill-rose-500 text-rose-500' : ''}`} />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistCount}
                </span>
              )}
            </motion.button>
          )}

          <motion.button
            type="button"
            data-cart-target="true"
            data-cursor="CART"
            onClick={onOpenCart}
            whileHover={{ scale: 1.09, y: -1 }}
            whileTap={{ scale: 0.92 }}
            transition={SPRING_BOUNCY}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="anim-button-cycle relative p-2 border transition-colors rounded-lg focus-visible:ring-2 focus-visible:ring-[#064E2B] cursor-pointer"
          >
            <motion.span
              key={`cart-icon-${cartCount}`}
              initial={cartCount > 0 ? { rotate: -14, scale: 1.24 } : false}
              animate={{ rotate: 0, scale: 1 }}
              transition={SPRING_BOUNCY}
              className="inline-flex"
            >
              <ShoppingCart className="w-6 h-6" />
            </motion.span>
            <motion.span
              key={cartCount}
              initial={{ scale: 0.45, y: -5 }}
              animate={{ scale: [0.45, 1.38, 0.94, 1], y: 0 }}
              transition={{ duration: 0.38, ease: EASE_PRO }}
              className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-[#064E2B] text-white text-[11px] font-bold flex items-center justify-center tabular-nums shadow-xs border border-[#E5C143]"
            >
              {cartCount}
            </motion.span>
          </motion.button>

          {onOpenTrack && (
            <motion.button
              type="button"
              onClick={onOpenTrack}
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={SPRING_BOUNCY}
              className="anim-button-cycle hidden sm:inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
            >
              <Package className="w-4 h-4" />
              <span>Track Package</span>
            </motion.button>
          )}

          {/* Hanging Lamp / Theme Toggle Button with Sun and Moon */}
          {onOpenLampModal && (
            <motion.button
              type="button"
              onClick={onOpenLampModal}
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_BOUNCY}
              title={
                isLightsOn
                  ? 'Lights on (Day Mode) - Click to open hanging lamp'
                  : 'Lights off (Night Mode) - Click to open hanging lamp'
              }
              aria-label="Toggle hanging lamp theme"
              className="anim-button-cycle hidden sm:inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg border text-xs sm:text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <span className="relative flex items-center justify-center">
                {isLightsOn ? (
                  <Sun className="w-4 h-4 animate-spin-slow" />
                ) : (
                  <Moon className="w-4 h-4 fill-current" />
                )}
              </span>
              <span>{isLightsOn ? 'Lights on' : 'Lights off'}</span>
            </motion.button>
          )}

          <div className="hidden sm:inline-flex">
            <PWAInstallButton />
          </div>

          <MagneticButton
            onClick={onOpenWhatsApp}
            strength={4}
            dataCursor="CHAT"
            className="hidden sm:inline-flex items-center px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border text-xs sm:text-sm font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Order on WhatsApp
          </MagneticButton>

          {/* Animated Mobile Hamburger-to-X Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="anim-button-cycle md:hidden w-10 h-10 rounded-lg border flex flex-col items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <motion.span
              animate={mobileMenuOpen ? { rotate: 45, y: 7 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_PRO }}
              className="w-5 h-0.5 bg-white rounded-full block origin-center"
            />
            <motion.span
              animate={mobileMenuOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.16, ease: EASE_PRO }}
              className="w-5 h-0.5 bg-white rounded-full block"
            />
            <motion.span
              animate={mobileMenuOpen ? { rotate: -45, y: -7 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_PRO }}
              className="w-5 h-0.5 bg-white rounded-full block origin-center"
            />
          </button>
        </div>
      </div>

      {/* Mobile Search Bar with Live Dropdown */}
      <div ref={mobileSearchRef} className="relative px-4 pb-2.5 md:hidden">
        <form onSubmit={handleFormSubmit} className="relative flex items-center">
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => handleInputChange(e.target.value)}
            placeholder="Search herbs, pages, baskets..."
            aria-label="Search herbal products"
            className="w-full h-9 pl-3.5 pr-24 rounded-lg border border-stone-300 bg-white text-sm text-stone-800 placeholder:text-stone-400 focus:outline-none focus:border-[#064E2B]"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-16 text-stone-400 hover:text-stone-700 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {onOpenVoiceSearch && (
            <button
              type="button"
              onClick={() => {
                onOpenVoiceSearch();
              }}
              aria-label="Voice search"
              className="anim-button-cycle absolute right-9 w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="submit"
            aria-label="Submit search"
            className="anim-button-cycle absolute right-1 w-7 h-7 rounded-md border flex items-center justify-center cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>

        {renderDropdown(searchOpen)}
      </div>

      {/* Sub-navigation Green Strip (Desktop / Tablet) */}
      <nav
        aria-label="Herbal formulations navigation"
        className={`hidden md:block w-full border-b-2 border-[#D6B038] py-1 transition-colors duration-300 ${
          isScrolled ? 'bg-[#064E2B]' : 'bg-[#064E2B]/92 backdrop-blur-sm'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-start lg:justify-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNavId === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.14 }}
                onClick={() => {
                  onSelectNav(item);
                }}
                className={`anim-button-cycle nav-underline-hover group relative px-3.5 py-1.5 rounded-lg border text-xs sm:text-[13px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'font-extrabold ring-2 ring-white/80' : 'font-semibold'
                }`}
              >
                <span className="relative z-10">
                  <KineticHoverText text={item.label} />
                </span>
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Slide-In Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] md:hidden"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Mobile Navigation"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="ml-auto h-full w-80 max-w-[85vw] bg-white shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-4 bg-[#054626] text-white flex items-center justify-between border-b border-[#E5C143]/50">
                <div className="flex items-center gap-2">
                  <KararLeafMark className="w-7 h-7" darkBg />
                  <span className="font-extrabold text-sm tracking-wide">Karar Matab</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close mobile menu"
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <nav className="space-y-1.5" aria-label="Mobile pages">
                  {NAV_ITEMS.map((item, idx) => {
                    const isActive = activeNavId === item.id;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.22, delay: idx * 0.03, ease: EASE_PRO }}
                        onClick={() => {
                          setMobileMenuOpen(false);
                          onSelectNav(item);
                        }}
                        className={`anim-button-cycle nav-underline-hover w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          isActive ? 'ring-2 ring-[#E5C143]' : ''
                        }`}
                      >
                        {item.label}
                      </motion.button>
                    );
                  })}
                </nav>

                <div className="pt-3 border-t border-stone-200 space-y-2">
                  {onOpenTrack && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenTrack();
                      }}
                      className="anim-button-cycle w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    >
                      <Package className="w-4 h-4" />
                      <span>Track Package</span>
                    </button>
                  )}

                  {onOpenLampModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenLampModal();
                      }}
                      className="anim-button-cycle w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    >
                      {isLightsOn ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                      <span>{isLightsOn ? 'Lights on' : 'Lights off'}</span>
                    </button>
                  )}

                  <div className="flex justify-center">
                    <PWAInstallButton />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenWhatsApp();
                    }}
                    className="anim-button-cycle w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                  >
                    <span>Order on WhatsApp</span>
                  </button>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
