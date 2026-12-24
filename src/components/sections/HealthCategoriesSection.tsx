import { motion } from 'motion/react';
import {
  HEALTH_CATEGORIES,
  HealthCategoryId,
  getCategoryTargetId,
} from '../../data/catalog';
import {
  EASE_PRO,
  KineticHeading,
  KineticHoverText,
  SPRING_BOUNCY,
  StaggerGrid,
  StaggerItem,
  TiltCard,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';

interface HealthCategoriesSectionProps {
  selectedCategory: HealthCategoryId;
  highlightedTargetId: string | null;
  onSelectCategory: (catId: Exclude<HealthCategoryId, 'all'>) => void;
  onOpenSeparatePage?: () => void;
  isStandalone?: boolean;
}

export function HealthCategoriesSection({
  selectedCategory,
  highlightedTargetId,
  onSelectCategory,
  onOpenSeparatePage,
  isStandalone = false,
}: HealthCategoriesSectionProps) {
  return (
    <section
      id="categories-section"
      className={`bg-white py-8 sm:py-10 scroll-mt-40 transition-all ${
        highlightedTargetId === 'categories-section' ? 'ring-4 ring-[#E5C143] ring-inset' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center relative mb-7">
          <KineticHeading
            text="Shop by Health Category"
            as="h2"
            className="text-xl sm:text-2xl font-bold text-center text-[#16241B]"
          />
          {!isStandalone && onOpenSeparatePage && (
            <motion.button
              type="button"
              data-cursor="OPEN"
              whileHover={{ x: 4 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_BOUNCY}
              onClick={onOpenSeparatePage}
              className="anim-button-cycle inline-flex items-center px-3 py-1 rounded-full border text-xs font-bold absolute right-0 cursor-pointer shadow-xs"
            >
              <KineticHoverText text="Open Page" /> &rarr;
            </motion.button>
          )}
        </div>

        <StaggerGrid stagger={0.07} className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-5">
          {HEALTH_CATEGORIES.map((cat, idx) => {
            const isSelected = selectedCategory === cat.id;
            const targetId = getCategoryTargetId(cat.id);
            const isSearchHighlighted = highlightedTargetId === targetId;
            return (
              <StaggerItem key={cat.id}>
                <TiltCard
                  id={targetId}
                  maxTilt={11}
                  lift={-7}
                  glareColor="rgba(6, 78, 43, 0.14)"
                  className={`rounded-2xl transition-shadow ${
                    isSearchHighlighted ? 'ring-4 ring-[#E5C143] bg-[#FAF4DF]/60 shadow-lg scale-105' : ''
                  }`}
                >
                  <button
                    type="button"
                    data-cursor="OPEN"
                    onClick={() => onSelectCategory(cat.id)}
                    className="w-full group flex flex-col items-center gap-2.5 focus:outline-none cursor-pointer scroll-mt-44 rounded-2xl p-2"
                  >
                    <div className="relative">
                      {/* Animorio hover-triggered spinning dashed orbit ring */}
                      <span
                        aria-hidden="true"
                        className="animorio-orbit-ring pointer-events-none absolute -inset-2 rounded-full opacity-0 z-0"
                      />
                      {isSelected && (
                        <motion.span
                          layoutId="active-category-ring"
                          transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                          className="absolute -inset-1.5 rounded-full border-2 border-[#E5C143] bg-[#FAF4DF]/45 z-0"
                        />
                      )}
                      <motion.div
                        whileHover={{ rotate: 4, scale: 1.08 }}
                        whileTap={{ scale: 0.93 }}
                        transition={{ duration: 0.22, ease: EASE_PRO }}
                        className={`relative z-10 w-18 h-18 sm:w-20 sm:h-20 rounded-full overflow-hidden flex items-center justify-center transition-all ${
                          isSelected
                            ? 'ring-2 ring-[#064E2B] shadow-md bg-white'
                            : 'group-hover:ring-2 group-hover:ring-[#E5C143] group-hover:shadow-md bg-white'
                        }`}
                      >
                        <FrostRevealImage
                          src={cat.image}
                          alt={cat.label}
                          variant="circle"
                          delay={0.04 + idx * 0.05}
                          duration={0.95}
                          hoverZoom
                          className="w-full h-full"
                          imgClassName="w-full h-full object-contain rounded-full"
                        />
                      </motion.div>
                    </div>
                    <span
                      className={`text-xs sm:text-[13px] font-semibold text-center leading-tight transition-colors ${
                        isSelected
                          ? 'text-[#064E2B] underline underline-offset-4'
                          : 'text-[#16241B] group-hover:text-[#064E2B]'
                      }`}
                    >
                      <KineticHoverText text={cat.label} />
                    </span>
                  </button>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
