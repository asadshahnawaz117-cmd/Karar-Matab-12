import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Package,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { KararLeafMark } from '../Icons';
import { EASE_PRO, SPRING_BOUNCY } from '../MotionPrimitives';

interface TrackOrderSectionProps {
  onGoHome: () => void;
  onContinueShopping: () => void;
  initialOrderId?: string;
}

export function TrackOrderSection({
  onGoHome,
  onContinueShopping,
  initialOrderId = 'KM-3487',
}: TrackOrderSectionProps) {
  const [orderQuery, setOrderQuery] = useState(initialOrderId);
  const lookupRealOrder = (idRaw: string) => {
    const clean = idRaw.trim().toUpperCase();
    if (!clean) return null;
    try {
      const raw = localStorage.getItem('mrherbal_admin_all_orders');
      if (!raw) return null;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return null;
      return list.find((o: Record<string, unknown>) => {
        const oid = String(o.orderId || '').toUpperCase();
        return oid === clean || oid === `KM-${clean}`;
      }) as Record<string, unknown> | undefined;
    } catch {
      return null;
    }
  };

  const [trackedOrder, setTrackedOrder] = useState(() => {
    const real = lookupRealOrder(initialOrderId);
    if (real) {
      const amt = Number(real.totalAmount || 0);
      const statusStr = String(real.status || 'pending');
      const statusLabel =
        statusStr === 'confirmed'
          ? 'Packed & Confirmed'
          : statusStr === 'dispatched'
            ? 'Out for delivery'
            : statusStr === 'cancelled'
              ? 'Cancelled'
              : 'Order Received';
      return {
        id: String(real.orderId || initialOrderId),
        title: String(real.itemsSummary || 'Karar Matab Herbal Order'),
        courier: 'TCS Courier',
        trackingNumber: `TCS-${String(real.orderId || '9028').slice(-6)}`,
        city: String(real.city || 'Pakistan'),
        address: String(real.address || ''),
        status: statusLabel,
        statusNote:
          statusStr === 'confirmed'
            ? 'Tamper-sealed parcel packed & ready for courier pickup'
            : statusStr === 'dispatched'
              ? 'Courier rider on the way'
              : statusStr === 'cancelled'
                ? 'This order was cancelled'
                : 'Awaiting dispenser confirmation & packing',
        items: [{ name: String(real.itemsSummary || 'Herbal Remedies'), qty: Number(real.itemsCount || 1), price: amt }],
        subtotal: amt,
        deliveryFee: 0,
        total: amt,
        date: real.createdAt ? new Date(String(real.createdAt)).toLocaleString('en-GB') : new Date().toLocaleString('en-GB'),
      };
    }
    return {
      id: initialOrderId,
      title: 'Family Wellness & Syrup Bundle',
      courier: 'TCS Courier',
      trackingNumber: 'TCS-902814829',
      city: 'Lahore',
      address: 'Gulberg III, Lahore, Pakistan',
      status: 'Out for delivery',
      statusNote: '1 stop away · arriving today',
      items: [
        { name: 'Family Wellness & Syrup Bundle', qty: 1, price: 2450 },
      ],
      subtotal: 2450,
      deliveryFee: 0,
      total: 2450,
      date: '03-Dec-2026, 05:04 PM',
    };
  });

  const [printState, setPrintState] = useState<'idle' | 'printing' | 'printed'>('idle');
  const [searchFeedback, setSearchFeedback] = useState<string | null>(null);
  const receiptContainerRef = useRef<HTMLDivElement>(null);

  const handleSearchOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = orderQuery.trim().toUpperCase();
    if (!clean) return;

    const real = lookupRealOrder(clean);
    if (real) {
      const amt = Number(real.totalAmount || 0);
      const statusStr = String(real.status || 'pending');
      const statusLabel =
        statusStr === 'confirmed'
          ? 'Packed & Confirmed'
          : statusStr === 'dispatched'
            ? 'Out for delivery'
            : statusStr === 'cancelled'
              ? 'Cancelled'
              : 'Order Received';
      setTrackedOrder({
        id: String(real.orderId),
        title: String(real.itemsSummary || 'Karar Matab Herbal Order'),
        courier: 'TCS Courier',
        trackingNumber: `TCS-${String(real.orderId).slice(-6)}`,
        city: String(real.city || 'Pakistan'),
        address: String(real.address || ''),
        status: statusLabel,
        statusNote:
          statusStr === 'confirmed'
            ? 'Tamper-sealed parcel packed & ready for courier pickup'
            : statusStr === 'dispatched'
              ? 'Courier rider on the way'
              : statusStr === 'cancelled'
                ? 'This order was cancelled'
                : 'Awaiting dispenser confirmation & packing',
        items: [{ name: String(real.itemsSummary || 'Herbal Remedies'), qty: Number(real.itemsCount || 1), price: amt }],
        subtotal: amt,
        deliveryFee: 0,
        total: amt,
        date: real.createdAt ? new Date(String(real.createdAt)).toLocaleString('en-GB') : new Date().toLocaleString('en-GB'),
      });
      setSearchFeedback(`Live order #${String(real.orderId)} loaded from your store records!`);
      setTimeout(() => setSearchFeedback(null), 3500);
      return;
    }

    const formattedId = clean.startsWith('KM-') ? clean : `KM-${clean}`;
    setTrackedOrder((prev) => ({
      ...prev,
      id: formattedId,
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    }));
    setSearchFeedback(`Order #${formattedId} preview loaded!`);
    setTimeout(() => setSearchFeedback(null), 3000);
  };

  const handleStartPrint = () => {
    if (printState === 'printing') return;
    setPrintState('printing');

    // Simulate thermal paper feed delay and then trigger browser print dialog
    setTimeout(() => {
      setPrintState('printed');
      try {
        if (typeof window !== 'undefined') {
          window.print();
        }
      } catch {
        // ignore iframe print restrictions
      }
    }, 1400);
  };

  const handlePrintAgain = () => {
    setPrintState('printing');
    setTimeout(() => {
      setPrintState('printed');
      try {
        if (typeof window !== 'undefined') {
          window.print();
        }
      } catch {
        // ignore
      }
    }, 1100);
  };

  return (
    <section className="bg-[#FAF7EE] py-6 sm:py-10 min-h-screen text-[#16241B]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Breadcrumb Row */}
        <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 font-bold text-[#064E2B] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>
            <span className="text-stone-400">|</span>
            <span className="font-semibold text-stone-700">Track Your Order</span>
          </div>

          <button
            type="button"
            onClick={onContinueShopping}
            className="inline-flex items-center gap-1 font-bold text-[#064E2B] hover:underline cursor-pointer"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Search Order ID Box */}
        <div className="bg-white rounded-2xl border border-stone-200 shadow-xs p-5 sm:p-7 space-y-3">
          <p className="text-xs sm:text-sm font-semibold text-stone-700 text-center sm:text-left">
            Enter your Order ID (e.g. <span className="font-bold text-[#064E2B]">KM-3487</span>) to check live packing and Cash on Delivery dispatch status.
          </p>

          <form onSubmit={handleSearchOrder} className="flex flex-col sm:flex-row gap-2.5 max-w-2xl">
            <div className="relative flex-1">
              <input
                type="text"
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="Enter your Order ID (e.g. KM-3487)..."
                className="w-full h-11 pl-4 pr-10 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:border-[#064E2B] focus:ring-2 focus:ring-[#064E2B]/15 transition-all"
              />
              <Search className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <motion.button
              type="submit"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_BOUNCY}
              className="anim-sheen-btn h-11 px-6 rounded-xl bg-[#064E2B] hover:bg-[#054424] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <Truck className="w-4 h-4 text-[#E5C143]" />
              <span>Track Order</span>
            </motion.button>
          </form>

          {searchFeedback && (
            <p className="text-xs font-bold text-[#16A34A]">{searchFeedback}</p>
          )}

          <p className="text-[11px] sm:text-xs text-stone-500 italic">
            Enter your Order ID above to view your order, or preview how the Cash on Delivery tracking works below:
          </p>
        </div>

        {/* Dual Panel Tracking & Receipt Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Order Delivery Status */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-sm p-6 sm:p-7 space-y-6">
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <KararLeafMark className="w-6 h-6 shrink-0" />
                  <span className="text-xs font-bold text-[#064E2B] uppercase tracking-wide">
                    Karar Matab · Order ID: #{trackedOrder.id}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-stone-900 leading-tight">
                  {trackedOrder.title}
                </h2>
                <p className="text-xs text-stone-500">
                  Ships via <strong className="text-stone-700">{trackedOrder.courier}</strong> ({trackedOrder.trackingNumber})
                </p>
              </div>

              <span className="px-3 py-1 rounded-full bg-[#DCEEE1] text-[#064E2B] text-xs font-extrabold shrink-0 border border-[#A5D6B7]">
                COD Verified
              </span>
            </div>

            {/* Status Highlight Banner */}
            <div className="p-4 rounded-xl bg-[#FAF4DF] border border-[#E5CE8B] flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Current Status
                </p>
                <h3 className="text-xl sm:text-2xl font-black text-[#064E2B] mt-0.5">
                  {trackedOrder.status}
                </h3>
                <p className="text-xs text-stone-600 mt-0.5 font-medium">
                  {trackedOrder.statusNote}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-[#064E2B] text-[#E5C143] flex items-center justify-center shrink-0 shadow-xs">
                <Truck className="w-6 h-6 animate-pulse" />
              </div>
            </div>

            {/* 4-Step Interactive Timeline */}
            <div className="space-y-2 pt-2">
              <div className="relative flex items-center justify-between">
                {/* Connecting Line */}
                <div className="absolute top-1/2 left-4 right-4 -translate-y-1/2 h-[3px] bg-stone-200 z-0">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: '75%' }}
                    transition={{ duration: 0.9, ease: EASE_PRO }}
                    className="h-full bg-[#16A34A]"
                  />
                </div>

                {/* Step 1: Ordered */}
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-full bg-[#16A34A] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-stone-900 mt-2">Ordered</span>
                  <span className="text-[10px] text-stone-500">Verified</span>
                </div>

                {/* Step 2: Packed */}
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-full bg-[#16A34A] text-white flex items-center justify-center text-xs font-bold shadow-xs">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-stone-900 mt-2">Packed</span>
                  <span className="text-[10px] text-stone-500">Tamper Sealed</span>
                </div>

                {/* Step 3: Out for delivery */}
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="w-9 h-9 rounded-full bg-[#064E2B] border-2 border-[#E5C143] text-[#E5C143] flex items-center justify-center text-xs font-bold shadow-md animate-bounce">
                    <Truck className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-[#064E2B] mt-1.5">Out for delivery</span>
                  <span className="text-[10px] text-[#16A34A] font-semibold">In Transit</span>
                </div>

                {/* Step 4: Delivered */}
                <div className="relative z-10 flex flex-col items-center text-center opacity-65">
                  <div className="w-8 h-8 rounded-full bg-stone-200 text-stone-500 flex items-center justify-center text-xs font-bold">
                    <Clock className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-medium text-stone-600 mt-2">Delivered</span>
                  <span className="text-[10px] text-stone-400">At Doorstep</span>
                </div>
              </div>
            </div>

            {/* Courier Rider Notice & Track Button */}
            <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#DCEEE1] flex items-center justify-center text-[#064E2B] shrink-0">
                  <Truck className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="font-bold text-stone-800">
                    Courier rider is on the way ({trackedOrder.city})
                  </p>
                  <p className="text-stone-500 text-[11px]">
                    Expected today between 12:00 PM – 06:00 PM
                  </p>
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#16A34A] shrink-0" />
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_BOUNCY}
              onClick={() => {
                setSearchFeedback('Live GPS signal refreshed. Courier is 1 stop away.');
                setTimeout(() => setSearchFeedback(null), 3000);
              }}
              className="anim-button-cycle w-full py-3 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-xs"
            >
              <Package className="w-4 h-4" />
              <span>Track package</span>
            </motion.button>
          </div>

          {/* Right Column: Thermal Receipt Printer Box */}
          <div className="lg:col-span-5 bg-[#141C17] rounded-2xl border border-stone-800 shadow-xl p-5 sm:p-6 flex flex-col items-center justify-between min-h-[540px]">
            {/* Printer Top Slot Texture */}
            <div className="w-full">
              <div className="flex items-center justify-between text-[11px] text-stone-400 font-bold mb-2 uppercase tracking-wider">
                <span className="flex items-center gap-1.5 text-[#E5C143]">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-ping" />
                  Thermal COD Printer
                </span>
                <span>ESC/POS Ready</span>
              </div>

              {/* Machine Feed Slot */}
              <div className="w-full h-3 bg-black/90 rounded-t-lg border-x border-t border-stone-700 shadow-inner" />
            </div>

            {/* Emerging Thermal Paper with Animation */}
            <div
              ref={receiptContainerRef}
              className="w-full overflow-hidden flex justify-center py-2 relative"
            >
              <motion.div
                initial={{ y: 50, opacity: 0.4 }}
                animate={
                  printState === 'idle'
                    ? { y: 28, opacity: 0.7 }
                    : { y: 0, opacity: 1 }
                }
                transition={{ duration: 0.8, ease: EASE_PRO }}
                className="printable-thermal-receipt w-full max-w-[340px] bg-white text-stone-900 rounded-b-xl shadow-2xl p-5 text-xs font-mono border-t-4 border-dashed border-stone-300 relative select-text"
              >
                {/* Serrated Zigzag Edge Simulation */}
                <div
                  aria-hidden="true"
                  className="absolute -top-2 left-0 right-0 h-2 bg-white [mask-image:repeating-linear-gradient(45deg,#000,#000_4px,transparent_4px,transparent_8px)]"
                />

                {/* Receipt Header */}
                <div className="text-center space-y-0.5 border-b border-dashed border-stone-400 pb-3">
                  <h4 className="text-base font-extrabold tracking-wider text-stone-950 font-sans">
                    KARAR MATAB
                  </h4>
                  <p className="text-[11px] font-bold text-stone-600">Pure Hikmat · Dispensary</p>
                  <p className="text-[10px] text-stone-500">
                    ORDER: #{trackedOrder.id} AUTONOMOUS RETAIL COD
                  </p>
                  <p className="text-[10px] text-stone-500">{trackedOrder.date}</p>
                </div>

                {/* Items Section */}
                <div className="py-3 border-b border-dashed border-stone-400 space-y-2">
                  <div className="flex items-start justify-between gap-2 font-bold text-[11px]">
                    <span className="flex-1">1. {trackedOrder.title}</span>
                    <span className="shrink-0">Rs. {trackedOrder.total.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-stone-500 pl-3">
                    <span>1 Unit · Complete Bundle</span>
                    <span>COD</span>
                  </div>
                </div>

                {/* Totals Section */}
                <div className="py-2.5 border-b border-dashed border-stone-400 space-y-1 text-[11px]">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span>Rs. {trackedOrder.subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Nationwide Delivery</span>
                    <span className="text-[#16A34A] font-bold">FREE</span>
                  </div>
                  <div className="flex justify-between font-extrabold text-sm text-stone-950 pt-1 border-t border-dotted border-stone-300">
                    <span>TOTAL DUE</span>
                    <span>Rs. {trackedOrder.total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-stone-500 pt-0.5">
                    <span>Payment Method</span>
                    <span className="font-bold text-stone-800">Cash on Delivery</span>
                  </div>
                </div>

                {/* Simulated Barcode */}
                <div className="py-3 text-center space-y-1">
                  <div className="h-8 w-44 mx-auto flex items-stretch justify-center gap-[2px]">
                    {[
                      2, 1, 3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 4, 2, 1, 3,
                      1, 2, 1, 4, 2, 1, 3, 1, 2,
                    ].map((w, idx) => (
                      <span
                        key={idx}
                        style={{ width: `${w}px` }}
                        className="h-full bg-stone-900 inline-block"
                      />
                    ))}
                  </div>
                  <p className="text-[10px] tracking-widest font-mono text-stone-600">
                    *{trackedOrder.id}-COD*
                  </p>
                </div>

                {/* Footer Note */}
                <div className="text-center text-[9px] text-stone-500 pt-1 border-t border-dashed border-stone-300">
                  <p>Authentic classical Unani formulations</p>
                  <p>Helpline: +92 300 4829104 (Mon–Sat 10AM–8PM)</p>
                </div>
              </motion.div>
            </div>

            {/* Printer Buttons matching user video */}
            <div className="w-full pt-3">
              <AnimatePresence mode="wait">
                {printState === 'idle' && (
                  <motion.button
                    key="idle-btn"
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    transition={SPRING_BOUNCY}
                    onClick={handleStartPrint}
                    className="anim-sheen-btn w-full py-3 rounded-xl bg-black hover:bg-stone-900 border border-stone-700 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    <Printer className="w-4 h-4 text-[#E5C143]" />
                    <span>Print receipt</span>
                  </motion.button>
                )}

                {printState === 'printing' && (
                  <motion.button
                    key="printing-btn"
                    type="button"
                    disabled
                    className="w-full py-3 rounded-xl bg-stone-800 border border-stone-700 text-[#E5C143] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-wait"
                  >
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Printing...</span>
                  </motion.button>
                )}

                {printState === 'printed' && (
                  <motion.div
                    key="printed-btns"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SPRING_BOUNCY}
                    className="grid grid-cols-2 gap-2.5"
                  >
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BOUNCY}
                      onClick={handlePrintAgain}
                      className="anim-button-cycle py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Print again</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      transition={SPRING_BOUNCY}
                      onClick={() => {
                        try {
                          if (typeof window !== 'undefined') {
                            window.print();
                          }
                        } catch {
                          // ignore
                        }
                      }}
                      className="anim-sheen-btn py-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Save / Print</span>
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
