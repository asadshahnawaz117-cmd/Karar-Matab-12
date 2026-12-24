import { FormEvent, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar, CheckCircle2, Clock, Leaf, PhoneCall, ShieldCheck, ArrowRight } from 'lucide-react';
import { ConsultationRecord } from '../../lib/db';
import { AnimatedCheckmark, EASE_PRO, KineticHeading, MagneticButton, RevealBlock, SPRING_BOUNCY, StaggerGrid, StaggerItem } from '../MotionPrimitives';
import { KineticBorderCard, ScrambleLabel } from '../AnimorioFX';

interface HakeemConsultSectionProps {
  highlightedTargetId?: string | null;
  onBrowseRemedies: () => void;
  onOpenBlog: () => void;
  isSignedIn?: boolean;
  savedConsultations?: ConsultationRecord[];
  onSignIn?: () => void;
  onBookConsultation?: (payload: {
    patientName: string;
    phone: string;
    concern: string;
    slot: string;
    notes?: string;
  }) => Promise<string | null>;
}

export function HakeemConsultSection({
  highlightedTargetId,
  onBrowseRemedies,
  onOpenBlog,
  isSignedIn = false,
  savedConsultations = [],
  onSignIn,
  onBookConsultation,
}: HakeemConsultSectionProps) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    concern: 'Piles & Gut Care',
    slot: 'Evening (5:00 PM - 8:00 PM)',
    notes: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      if (onBookConsultation) {
        await onBookConsultation({
          patientName: form.name,
          phone: form.phone,
          concern: form.concern,
          slot: form.slot,
          notes: form.notes,
        });
      }
      setSubmitted(true);
    } catch (err) {
      console.warn('Consultation cloud save fallback:', err);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setForm({
      name: '',
      phone: '',
      concern: 'Piles & Gut Care',
      slot: 'Evening (5:00 PM - 8:00 PM)',
      notes: '',
    });
  };

  return (
    <section
      id="hakeem-consult-section"
      className={`bg-[#F6F4EF] py-8 sm:py-12 border-b border-stone-200 scroll-mt-40 transition-all ${
        highlightedTargetId === 'hakeem-consult-section' ? 'ring-4 ring-[#E5C143] ring-inset' : ''
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCEEE1] text-[#064E2B] text-xs font-bold mb-2.5">
              <Leaf className="w-3.5 h-3.5" />
              <ScrambleLabel text="FREE Unani Consultation" />
            </span>
            <KineticHeading
              text="Book Your Remedy Session"
              as="h1"
              className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight"
            />
            <p className="text-sm text-stone-600 mt-1 max-w-2xl">
              Speak directly with a certified Unani Hakeem for a personalized Mizaj assessment and classical herbal formulation plan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={onOpenBlog}
              className="anim-button-cycle px-4 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
            >
              Read Hikmat Journal
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={onBrowseRemedies}
              className="anim-button-cycle inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Browse Remedies</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Info Panel */}
          <RevealBlock x={-24} y={14} delay={0.05} className="lg:col-span-5 space-y-4">
            <div className="bg-[#064E2B] text-white rounded-2xl p-6 shadow-md space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5 text-[#E5C143]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#E5C143] uppercase tracking-wide">
                    Karar Matab Patient Desk
                  </p>
                  <h2 className="text-lg font-bold">1-on-1 Hakeem Guidance</h2>
                </div>
              </div>

              <ul className="space-y-3 text-sm text-emerald-50/95">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#E5C143] mt-0.5 shrink-0" />
                  <span>Full Mizaj (temperament) review based on symptoms &amp; daily routine</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#E5C143] mt-0.5 shrink-0" />
                  <span>Exact dosage &amp; Badrqa (milk, water, or honey) instructions</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#E5C143] mt-0.5 shrink-0" />
                  <span>100% confidential phone or WhatsApp session at zero fee</span>
                </li>
              </ul>

              <div className="p-3.5 rounded-xl bg-white/10 border border-white/15 flex items-center gap-3 text-xs">
                <ShieldCheck className="w-5 h-5 text-[#E5C143] shrink-0" />
                <span>
                  Clinic Helpline: <strong className="text-white">+92 300 4829104</strong> (Mon–Sat, 10 AM – 8 PM)
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-2">
              <h3 className="text-sm font-bold text-stone-900">Specialties Covered</h3>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {[
                  'Piles & Gut Care',
                  'Joint & Pain Relief',
                  "Men's Vitality",
                  'Immunity & Stamina',
                  'Skin & Liver Detox',
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 rounded-full bg-[#FAF4DF] border border-[#E5CE8B] text-[#112A1B] text-[11px] font-semibold"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </RevealBlock>

          {/* Booking Form Card */}
          <RevealBlock x={24} y={14} delay={0.1} className="lg:col-span-7">
            <KineticBorderCard innerClassName="bg-white rounded-[14px] overflow-hidden shadow-sm">
            <div className="px-6 py-4 bg-[#064E2B] text-white flex items-center gap-2">
              <Leaf className="w-5 h-5 text-[#E5C143]" />
              <h2 className="text-base font-bold">Book Your Remedy Session</h2>
            </div>

            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="consult-submitted"
                  initial={{ opacity: 0, scale: 0.97, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: EASE_PRO }}
                  className="p-8 text-center space-y-4"
                >
                  <motion.div
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={SPRING_BOUNCY}
                    className="w-16 h-16 mx-auto rounded-full bg-[#DCEEE1] text-[#064E2B] flex items-center justify-center shadow-sm border border-[#064E2B]/20"
                  >
                    <AnimatedCheckmark className="w-10 h-10" />
                  </motion.div>
                  <h3 className="text-xl font-bold text-stone-900">Remedy Session Scheduled</h3>
                  <p className="text-sm text-stone-600 max-w-md mx-auto">
                    Thank you, <span className="font-semibold text-stone-900">{form.name}</span>. Our senior Hakeem will contact{' '}
                    <span className="font-semibold text-stone-900">{form.phone}</span> during{' '}
                    <span className="font-semibold text-stone-900">{form.slot}</span> regarding{' '}
                    <span className="font-semibold text-[#064E2B]">{form.concern}</span>.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={resetForm}
                      className="anim-button-cycle px-5 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
                    >
                      Book Another Session
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={onBrowseRemedies}
                      className="anim-button-cycle px-5 py-2.5 rounded-lg border text-sm font-semibold cursor-pointer"
                    >
                      Explore Herbal Remedies
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="consult-form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleSubmit}
                  className="p-6 space-y-4"
                >
                  <p className="text-xs sm:text-sm text-stone-600">
                    Fill in your details below and our senior Unani Hakeem will call or message you during your chosen time slot.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Patient Name
                      </label>
                      <input
                        required
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="Enter full name"
                        className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/30 focus:bg-[#F4FAF6]/55 transition-all duration-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1">
                        Phone / WhatsApp
                      </label>
                      <input
                        required
                        type="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="03XX-XXXXXXX"
                        className="w-full h-10 px-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/30 focus:bg-[#F4FAF6]/55 transition-all duration-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> Health Concern
                      </label>
                      <select
                        value={form.concern}
                        onChange={(e) => setForm({ ...form, concern: e.target.value })}
                        className="w-full h-10 px-2.5 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/30 focus:bg-[#F4FAF6]/55 transition-all duration-200"
                      >
                        <option>Piles &amp; Gut Care</option>
                        <option>Joint &amp; Pain Relief</option>
                        <option>Men&apos;s Vitality</option>
                        <option>Immunity &amp; Stamina</option>
                        <option>Skin &amp; Blood Purification</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> Preferred Slot
                      </label>
                      <select
                        value={form.slot}
                        onChange={(e) => setForm({ ...form, slot: e.target.value })}
                        className="w-full h-10 px-2.5 rounded-lg border border-stone-300 text-sm bg-white focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/30 focus:bg-[#F4FAF6]/55 transition-all duration-200"
                      >
                        <option>Morning (10:00 AM - 1:00 PM)</option>
                        <option>Afternoon (2:00 PM - 5:00 PM)</option>
                        <option>Evening (5:00 PM - 8:00 PM)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Symptoms or Notes (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="Briefly describe your symptoms..."
                      className="w-full p-3 rounded-lg border border-stone-300 text-sm focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/30 focus:bg-[#F4FAF6]/55 transition-all duration-200"
                    />
                  </div>

                  <MagneticButton
                    type="submit"
                    disabled={submitting}
                    strength={4}
                    className="w-full py-3 rounded-lg bg-[#064E2B] hover:bg-[#054424] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    {submitting ? 'Scheduling Session...' : 'Confirm Remedy Session'}
                  </MagneticButton>

                  {!isSignedIn && onSignIn && (
                    <p className="text-center text-xs text-stone-500">
                      Want to track your sessions?{' '}
                      <button
                        type="button"
                        onClick={onSignIn}
                        className="font-bold text-[#064E2B] underline underline-offset-2 cursor-pointer"
                      >
                        Sign in to your account
                      </button>
                    </p>
                  )}
                </motion.form>
              )}
            </AnimatePresence>
            </KineticBorderCard>
          </RevealBlock>
        </div>

        {isSignedIn && savedConsultations.length > 0 && (
          <RevealBlock className="mt-8 bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#064E2B] uppercase tracking-wide">
              Your Scheduled Remedy Sessions
            </h3>
            <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {savedConsultations.map((item) => (
                <StaggerItem key={item.consultId}>
                  <div className="p-3.5 rounded-xl border border-stone-200 bg-[#FAF4DF]/40 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2 font-bold text-stone-900">
                      <span>{item.concern}</span>
                      <span className="px-2 py-0.5 rounded bg-[#DCEEE1] text-[#064E2B] text-[10px] uppercase">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-stone-700 font-medium">{item.patientName} · {item.phone}</p>
                    <p className="text-stone-500">{item.slot}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </RevealBlock>
        )}
      </div>
    </section>
  );
}
