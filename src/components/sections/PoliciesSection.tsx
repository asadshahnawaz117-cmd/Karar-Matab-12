import { ShieldCheck, Truck, RotateCcw, Lock, ArrowRight } from 'lucide-react';
import {
  KineticHeading,
  MagneticButton,
  RevealBlock,
  StaggerGrid,
  StaggerItem,
  TiltCard,
} from '../MotionPrimitives';

interface PoliciesSectionProps {
  highlightedTargetId?: string | null;
  onBrowseRemedies: () => void;
  onOpenContact: () => void;
}

export function PoliciesSection({
  highlightedTargetId,
  onBrowseRemedies,
  onOpenContact,
}: PoliciesSectionProps) {
  return (
    <section
      id="policies-section"
      className={`bg-[#F6F4EF] py-12 sm:py-16 border-b border-stone-200 scroll-mt-40 transition-all ${
        highlightedTargetId === 'policies-section' ? 'ring-4 ring-[#E5C143] ring-inset' : ''
      }`}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <RevealBlock className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden p-6 sm:p-10 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#064E2B] text-[#E5C143] flex items-center justify-center shadow-md">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#064E2B]">
                Quality &amp; Privacy Guarantee
              </span>
              <KineticHeading
                text="Our Policies & Terms"
                as="h1"
                className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight"
              />
            </div>
          </div>

          <StaggerGrid className="space-y-6 text-sm text-stone-700 leading-relaxed">
            <StaggerItem>
              <TiltCard maxTilt={5} lift={-4} className="rounded-xl">
                <div className="p-5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 text-[#064E2B] font-bold">
                    <Truck className="w-5 h-5 text-[#E5C143]" />
                    <h2>1. Cash on Delivery &amp; Shipping</h2>
                  </div>
                  <p>
                    All orders are securely packaged in opaque, hygienic tamper-evident containers and dispatched within 24 hours. We offer nationwide Cash on Delivery across Pakistan. Orders above Rs. 2,000 qualify for free nationwide delivery within 2–4 working days.
                  </p>
                </div>
              </TiltCard>
            </StaggerItem>

            <StaggerItem>
              <TiltCard maxTilt={5} lift={-4} className="rounded-xl">
                <div className="p-5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 text-[#064E2B] font-bold">
                    <RotateCcw className="w-5 h-5 text-[#E5C143]" />
                    <h2>2. 7-Day Easy Replacement Policy</h2>
                  </div>
                  <p>
                    If your parcel arrives with any transit damage or incorrect items, you are protected by our 7-day replacement guarantee. Simply reach out to our Customer Support desk or WhatsApp team for prompt exchange.
                  </p>
                </div>
              </TiltCard>
            </StaggerItem>

            <StaggerItem>
              <TiltCard maxTilt={5} lift={-4} className="rounded-xl">
                <div className="p-5 rounded-xl bg-stone-50 border border-stone-200 space-y-2">
                  <div className="flex items-center gap-2 text-[#064E2B] font-bold">
                    <Lock className="w-5 h-5 text-[#E5C143]" />
                    <h2>3. Patient Confidentiality &amp; Privacy</h2>
                  </div>
                  <p>
                    We maintain strict medical confidentiality regarding all Hakeem remedy session notes, health concerns, and personal contact details. Your data is securely encrypted and never shared with third parties.
                  </p>
                </div>
              </TiltCard>
            </StaggerItem>
          </StaggerGrid>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <MagneticButton
              onClick={onBrowseRemedies}
              strength={4}
              className="flex-1 py-3 rounded-xl bg-[#064E2B] hover:bg-[#054424] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Explore Remedies</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
            <MagneticButton
              onClick={onOpenContact}
              strength={4}
              className="flex-1 py-3 rounded-xl border border-stone-300 hover:border-[#064E2B] text-stone-700 hover:text-[#064E2B] text-sm font-bold flex items-center justify-center transition-colors cursor-pointer"
            >
              <span>Contact Support</span>
            </MagneticButton>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}
