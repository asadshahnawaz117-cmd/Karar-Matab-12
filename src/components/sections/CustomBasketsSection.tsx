import { BASKET_PRESETS, BasketPreset } from '../../data/catalog';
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

interface CustomBasketsSectionProps {
  highlightedTargetId: string | null;
  onSelectBasket: (basket: BasketPreset) => void;
}

export function CustomBasketsSection({
  highlightedTargetId,
  onSelectBasket,
}: CustomBasketsSectionProps) {
  return (
    <section
      id="custom-baskets"
      className={`bg-[#C3E7D0] py-8 sm:py-10 scroll-mt-40 transition-all ${
        highlightedTargetId === 'custom-baskets' ? 'ring-4 ring-[#064E2B] ring-inset' : ''
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#064E2B] mb-1">
            <ScrambleLabel text="Mix & Match Herbal Bundles" />
          </p>
          <KineticHeading
            text="Build Your Custom Herbal Basket — Pick Any 3 & Save 30%"
            as="h2"
            className="text-xl sm:text-2xl font-bold text-center text-[#0F3822] text-balance"
          />
        </div>

        <StaggerGrid stagger={0.09} className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {BASKET_PRESETS.map((basket, idx) => {
            const targetId = `search-target-basket-${basket.id}`;
            const isMatched = highlightedTargetId === targetId;
            return (
              <StaggerItem key={basket.id}>
                <TiltCard
                  id={targetId}
                  maxTilt={7}
                  lift={-8}
                  glareColor="rgba(6, 78, 43, 0.16)"
                  className={`group h-full rounded-2xl shadow-md hover:shadow-2xl transition-shadow scroll-mt-44 ${
                    isMatched ? 'ring-4 ring-[#E5C143] shadow-xl scale-[1.02]' : ''
                  }`}
                >
                  <KineticBorderCard
                    innerClassName="bg-white p-1 flex flex-col"
                    className="h-full"
                  >
                    <div className="rounded-xl overflow-hidden bg-[#FAF7F0] flex flex-col flex-1">
                      <div
                        data-cursor="BUILD"
                        onClick={() => onSelectBasket(basket)}
                        className="w-full aspect-[678/320] overflow-hidden bg-[#FAF3E3] cursor-pointer"
                      >
                        <FrostRevealImage
                          src={basket.image}
                          alt={basket.title}
                          variant="card"
                          delay={0.06 + idx * 0.07}
                          duration={1.05}
                          className="w-full h-full"
                          imgClassName="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
                        />
                      </div>
                      <div className="px-4 pt-3 pb-4 text-center flex flex-col items-center justify-between flex-1">
                        <h3 className="text-sm sm:text-[15px] font-bold text-[#143D28] leading-snug">
                          {basket.title}
                        </h3>
                        <p className="text-lg sm:text-xl font-extrabold text-[#064E2B] mt-1 mb-2.5 tabular-nums">
                          Rs. {basket.price.toLocaleString()}
                        </p>
                        <MagneticButton
                          onClick={() => onSelectBasket(basket)}
                          strength={5}
                          dataCursor="BUILD"
                          className="px-8 py-2.5 rounded-xl bg-[#04522E] hover:bg-[#034224] text-white text-sm font-bold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <KineticHoverText text="Customize Basket" />
                        </MagneticButton>
                      </div>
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
