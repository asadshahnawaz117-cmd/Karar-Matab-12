import { motion, useReducedMotion } from 'motion/react';
import { UPCOMING_PRODUCTS, UpcomingProduct } from '../../data/catalog';
import {
  KineticHeading,
  KineticHoverText,
  MagneticButton,
  StaggerGrid,
  StaggerItem,
  TiltCard,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';
import { KineticBorderCard, ScrambleLabel } from '../AnimorioFX';

interface UpcomingSectionProps {
  highlightedTargetId: string | null;
  onSelectUpcoming: (item: UpcomingProduct) => void;
}

export function UpcomingSection({
  highlightedTargetId,
  onSelectUpcoming,
}: UpcomingSectionProps) {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="upcoming-section"
      className={`bg-[#EFE1B4] py-9 sm:py-10 scroll-mt-40 transition-all ${
        highlightedTargetId === 'upcoming-section' ? 'ring-4 ring-[#064E2B] ring-inset' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6">
          <KineticHeading
            text="Upcoming Herbal Formulations"
            as="h2"
            className="text-xl sm:text-2xl font-bold text-[#16241B]"
          />
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#064E2B] mt-1">
            <ScrambleLabel text="(Coming Soon · Small Batch)" />
          </p>
        </div>

        <StaggerGrid stagger={0.08} className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {UPCOMING_PRODUCTS.map((item, idx) => {
            const targetId = `search-target-upcoming-${item.id}`;
            const isMatched = highlightedTargetId === targetId;
            return (
              <StaggerItem key={item.id}>
                <TiltCard
                  id={targetId}
                  maxTilt={7}
                  lift={-6}
                  glareColor="rgba(6, 78, 43, 0.14)"
                  className={`group rounded-2xl scroll-mt-44 transition-shadow ${
                    isMatched
                      ? 'ring-4 ring-[#064E2B] shadow-xl scale-[1.02]'
                      : 'hover:shadow-xl'
                  }`}
                >
                  <KineticBorderCard innerClassName="bg-[#E5CE8B] p-3.5 flex items-center gap-4">
                    <motion.div
                      animate={prefersReduced ? undefined : { y: [0, -3, 0] }}
                      transition={
                        prefersReduced
                          ? undefined
                          : { repeat: Infinity, duration: 3.4 + idx * 0.4, ease: 'easeInOut' }
                      }
                      data-cursor="PREVIEW"
                      onClick={() => onSelectUpcoming(item)}
                      className="w-24 h-24 rounded-lg bg-white p-2 flex items-center justify-center shrink-0 overflow-hidden shadow-xs cursor-pointer"
                    >
                      <FrostRevealImage
                        src={item.image}
                        alt={item.name}
                        variant="card"
                        delay={0.06 + idx * 0.06}
                        duration={0.95}
                        hoverZoom
                        className="w-full h-full flex items-center justify-center rounded-md"
                        imgClassName="max-h-full max-w-full object-contain"
                      />
                    </motion.div>
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <h3 className="text-sm font-bold text-[#16241B] leading-snug">
                        {item.name}
                      </h3>
                      <MagneticButton
                        onClick={() => onSelectUpcoming(item)}
                        strength={4}
                        dataCursor="PREVIEW"
                        className="w-full sm:w-auto px-6 py-2 rounded-lg bg-[#064E2B] hover:bg-[#054424] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer shadow-xs"
                      >
                        <KineticHoverText text="Know More" />
                      </MagneticButton>
                    </div>
                  </KineticBorderCard>
                </TiltCard>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </div>
    </section>
  );
}
