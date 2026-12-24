import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { HEALTH_CATEGORIES, HealthCategoryId } from '../../data/catalog';
import { KararLeafMark } from '../Icons';
import { EASE_PRO, KineticHoverText, StaggerGrid, StaggerItem } from '../MotionPrimitives';
import { AnimorioAmbientCanvas } from '../AnimorioFX';

interface FooterSectionProps {
  highlightedTargetId: string | null;
  newsletterEmail: string;
  newsletterDone: boolean;
  onChangeNewsletterEmail: (val: string) => void;
  onSubmitNewsletter: () => void;
  onGoHome: () => void;
  onOpenAbout: () => void;
  onOpenContact: () => void;
  onOpenPolicies: () => void;
  onOpenTrack?: () => void;
  onOpenFaqs: () => void;
  onOpenShipping: () => void;
  onOpenBackend?: () => void;
  onSelectCategory: (catId: Exclude<HealthCategoryId, 'all'>) => void;
}

export function FooterSection({
  highlightedTargetId,
  newsletterEmail,
  newsletterDone,
  onChangeNewsletterEmail,
  onSubmitNewsletter,
  onGoHome,
  onOpenAbout,
  onOpenContact,
  onOpenPolicies,
  onOpenTrack,
  onOpenFaqs,
  onOpenShipping,
  onSelectCategory,
}: FooterSectionProps) {
  return (
    <footer
      id="footer-section"
      className={`relative bg-[#064E2B] text-white py-9 scroll-mt-40 overflow-hidden transition-all ${
        highlightedTargetId === 'footer-section' ? 'ring-4 ring-[#E5C143] ring-inset' : ''
      }`}
    >
      <AnimorioAmbientCanvas density={16} />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 items-start">
          <StaggerItem className="lg:col-span-3 flex items-center gap-2.5">
            <KararLeafMark className="w-12 h-12 shrink-0" darkBg />
            <div className="leading-[1.05]">
              <span className="block text-xl font-extrabold text-white whitespace-nowrap">
                Karar Matab
              </span>
              <span className="block text-xs italic text-[#D2F0DA] whitespace-nowrap">
                Pure Hikmat
              </span>
            </div>
          </StaggerItem>

          <StaggerItem className="lg:col-span-2 space-y-2">
            <h3 className="text-sm font-bold text-white">Quick Links</h3>
            <ul className="space-y-1.5 text-xs text-emerald-100/90">
              {[
                { label: 'Home', action: onGoHome },
                { label: 'About Us', action: onOpenAbout },
                { label: 'Contact Us', action: onOpenContact },
                ...(onOpenTrack ? [{ label: 'Track Order', action: onOpenTrack }] : []),
                { label: 'Our Policies', action: onOpenPolicies },
              ].map((item) => (
                <li key={item.label}>
                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    transition={{ duration: 0.14, ease: EASE_PRO }}
                    onClick={item.action}
                    className="hover:text-[#E5C143] transition-colors cursor-pointer"
                  >
                    <KineticHoverText text={item.label} />
                  </motion.button>
                </li>
              ))}
            </ul>
          </StaggerItem>

          <StaggerItem className="lg:col-span-2 space-y-2">
            <h3 className="text-sm font-bold text-white">Health Categories</h3>
            <ul className="space-y-1.5 text-xs text-emerald-100/90">
              {HEALTH_CATEGORIES.slice(0, 4).map((cat) => (
                <li key={cat.id}>
                  <motion.button
                    type="button"
                    whileHover={{ x: 2 }}
                    transition={{ duration: 0.14, ease: EASE_PRO }}
                    onClick={() => onSelectCategory(cat.id)}
                    className="hover:text-[#E5C143] transition-colors cursor-pointer text-left"
                  >
                    <KineticHoverText text={cat.label} />
                  </motion.button>
                </li>
              ))}
            </ul>
          </StaggerItem>

          <StaggerItem className="lg:col-span-2 space-y-2.5">
            <h3 className="text-sm font-bold text-white">Customer Support</h3>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-emerald-100/90">
              <motion.button
                type="button"
                whileHover={{ x: 2 }}
                onClick={onOpenFaqs}
                className="hover:text-[#E5C143] transition-colors cursor-pointer"
              >
                FAQs
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ x: 2 }}
                onClick={onOpenShipping}
                className="hover:text-[#E5C143] transition-colors cursor-pointer"
              >
                Shipping &amp; Returns
              </motion.button>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="px-2 py-1 rounded bg-white text-[#1A1F71] text-[10px] font-extrabold tracking-tight">
                VISA
              </span>
              <span className="px-2 py-1 rounded bg-white text-[#EB001B] text-[10px] font-extrabold tracking-tight flex items-center gap-0.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EB001B] inline-block" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#F79E1B] -ml-1 inline-block" />
              </span>
              <span className="px-2 py-1 rounded bg-[#006FCF] text-white text-[9px] font-extrabold tracking-tight">
                AMEX
              </span>
            </div>
          </StaggerItem>

          <StaggerItem className="lg:col-span-3 space-y-2.5">
            <h3 className="text-sm font-bold text-white">Newsletter</h3>
            <AnimatePresence mode="wait">
              {newsletterDone ? (
                <motion.div
                  key="newsletter-done"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: EASE_PRO }}
                  className="p-2.5 rounded-lg bg-white/10 text-xs text-[#E5C143] flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Subscribed to Karar Matab updates!</span>
                </motion.div>
              ) : (
                <motion.form
                  key="newsletter-form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newsletterEmail.trim()) {
                      onSubmitNewsletter();
                    }
                  }}
                  className="flex items-stretch h-10 rounded-lg overflow-hidden bg-white"
                >
                  <input
                    required
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => onChangeNewsletterEmail(e.target.value)}
                    placeholder="Sign up newsletter"
                    aria-label="Email address for newsletter"
                    className="flex-1 min-w-0 px-3 text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none"
                  />
                  <motion.button
                    type="submit"
                    whileHover={{ x: 2, scale: 1.05 }}
                    whileTap={{ scale: 0.92 }}
                    aria-label="Subscribe to newsletter"
                    className="anim-sheen-btn w-10 bg-[#E5C143] hover:bg-[#D8B135] text-[#112A1B] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </StaggerItem>
        </StaggerGrid>
      </div>
    </footer>
  );
}
