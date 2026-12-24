import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Star,
  MessageCircle,
  ShieldCheck,
  Leaf,
  Sparkles,
  ArrowRight,
  AlertCircle,
  Utensils,
  XCircle,
  Plus,
  Eye,
} from 'lucide-react';
import {
  HealthCategoryId,
  HEALTH_CATEGORIES,
  ProductItem,
} from '../../data/catalog';
import {
  EASE_PRO,
  KineticHeading,
  SPRING_BOUNCY,
  TiltCard,
  StaggerGrid,
  StaggerItem,
} from '../MotionPrimitives';
import { FrostRevealImage } from '../FrostRevealImage';
import {
  AnimorioAmbientCanvas,
  KineticBorderCard,
  LiquidRippleButton,
  ScrambleLabel,
  triggerCartFlyEvent,
} from '../AnimorioFX';

interface CategoryDetailPageProps {
  selectedCategory: HealthCategoryId;
  products: ProductItem[];
  highlightedTargetId: string | null;
  onSelectCategory: (catId: HealthCategoryId) => void;
  onSelectProduct: (product: ProductItem) => void;
  onAddToCart: (product: ProductItem, qty?: number) => void;
  onConsultHakeem: (topic?: string) => void;
}

interface CategoryInfo {
  englishTitle: string;
  urduTitle: string;
  tagline: string;
  mizaj: string;
  targetOrgan: string;
  keySymptoms: string[];
  classicalHerbs: string[];
  beneficialFoods: string[];
  harmfulFoods: string[];
  usageGuideline: string;
  badgeLabel: string;
  whatsappPrompt: string;
}

export const CATEGORY_DETAILS: Record<Exclude<HealthCategoryId, 'all'>, CategoryInfo> = {
  'Piles & Gut Care': {
    englishTitle: 'Piles, Hemorrhoids & Gastrointestinal Relief',
    urduTitle: 'بواسیر (خونی و بادی)، معدہ اور آنتوں کی سوزش کا شافی علاج',
    tagline:
      'Time-honored classical Unani remedies formulated to relieve hemorrhoidal inflammation, stop bleeding, soothe anal burning, and restore natural bowel motility without harsh chemical stimulants.',
    mizaj: 'بارد و مرطب (Cooling, Soothing & Anti-Inflammatory) • Sauda & Safra Balance',
    targetOrgan: 'Digestive tract, liver function & rectal venous circulation',
    keySymptoms: [
      'Bleeding Piles (خونی بواسیر)',
      'Painful External Piles (بادی بواسیر)',
      'Chronic Constipation (دائمی قبض)',
      'Anal Fissures & Severe Burning (سوزش و مقعد کا درد)',
      'Gastric Acidity & Bloating (تیزابیت و اپھارہ)',
      'Sluggish Digestion & IBS Discomfort',
    ],
    classicalHerbs: [
      'Rasaut Zard (Barberry Extract)',
      'Halela Siyah (Chebulic Myrobalan)',
      'Neem Bark (Azadirachta Indica)',
      'Reetha Extract',
      'Bael Giri',
      'Organic Ispaghol Husk',
    ],
    beneficialFoods: [
      'Fresh ripe Papaya, Guava & sweet figs (Injeer)',
      'Lukewarm milk with 1 tsp Ispaghol husk at bedtime',
      'Hydrating bottle gourd (Lauki), Tinda & Zucchini',
      '2.5 to 3 liters of fresh room-temperature water daily',
    ],
    harmfulFoods: [
      'Red meat (Beef/Mutton) and processed barbecue',
      'Excessive green and red chili powders',
      'Fried snacks, pakoras, samosas & naan bread',
      'Excessive commercial tea, coffee & carbonated drinks',
    ],
    usageGuideline:
      'Take prescribed classical tablets twice daily with lukewarm water after meals. Maintain a 21 to 40 day continuous course for complete vascular and mucosal healing.',
    badgeLabel: '100% Herbal Active • No Steroids • Discreet Packing',
    whatsappPrompt:
      'Assalam-o-Alaikum Hakeem Sahab, I want personalized advice regarding Piles & Gut Care remedies.',
  },
  'Joint & Pain Relief': {
    englishTitle: 'Joint, Knee & Muscular Pain Relief',
    urduTitle: 'جوڑوں، گھٹنوں، مہروں اور پٹھوں کے درد کا مستقل علاج',
    tagline:
      'Classical herbal oils and warming Unani formulations formulated to dissolve uric acid crystals, restore synovial joint fluid, reduce swelling, and soothe sciatic and spinal nerve soreness.',
    mizaj: 'حار و یابس (Warming, Deep Penetrating & Circulatory) • Balgham & Riyah Dissolution',
    targetOrgan: 'Joint cartilage, synovial capsules, spinal vertebrae & muscular tissues',
    keySymptoms: [
      'Knee Joint Friction & Cracking (گھٹنوں کی رگڑ)',
      'Sciatica & L4-L5 Nerve Pain (عرق النساء)',
      'Cervical & Upper Spine Stiffness (گردن و مہروں کا کھچاؤ)',
      'Uric Acid Swelling & Gout Discomfort',
      'Muscular Spasms & Winter Soreness',
      'Morning Joint Stiffness & Mobility Loss',
    ],
    classicalHerbs: [
      'Suranjan Shireen (Colchicum Luteum)',
      'Asgand Nagori (Ashwagandha Root)',
      'Cold-Pressed Til Oil Base',
      'Wintergreen & Clove Essential Oil',
      'Gond Phulai & Salai Guggul',
      'Wild Turmeric (High Curcumin)',
    ],
    beneficialFoods: [
      'Warm milk infused with half tsp pure turmeric & almond oil',
      'Bone broth (Mutton Yakhni) prepared with ginger & garlic',
      'Soaked walnuts (Akhroot) and dates in the morning',
      'Sunlight exposure for 20 minutes daily for natural vitamin D',
    ],
    harmfulFoods: [
      'Cold refrigerated water and iced sodas',
      'Uric-acid heavy lentils (Daal Mash, Daal Chana)',
      'Cauliflower, cabbage, sour yogurt & pickles (Achaar)',
      'Sleeping immediately after heavy dinner',
    ],
    usageGuideline:
      'Warm the herbal oil bottle gently in warm water; massage with soft circular strokes over joints twice daily. Take classical tablets with warm milk after breakfast.',
    badgeLabel: 'Fast Deep Penetration • Non-Greasy • Zero Side Effects',
    whatsappPrompt:
      'Assalam-o-Alaikum Hakeem Sahab, I want advice regarding Joint & Knee Pain relief remedies.',
  },
  "Men's Vitality": {
    englishTitle: "Men's Vitality, Stamina & Nervous Rejuvenation",
    urduTitle: 'مردانہ طاقت، اعصابی قوت اور مہروں و پٹھوں کی تقویت',
    tagline:
      'Time-tested classical Unani electuaries (Majoon) prepared with pure wildflower honey, Kashmiri saffron, date pulp, and restorative raw botanicals to rebuild core physical endurance and mental vigor.',
    mizaj: 'حار و رطب (Nourishing, Tonifying & Rejuvenating) • Asabi & Muqawwi Quwat',
    targetOrgan: 'Nervous system, vitality organs & musculoskeletal stamina',
    keySymptoms: [
      'Physical & Muscular Exhaustion (جسمانی و اعصابی کمزوری)',
      'General Lack of Daily Stamina & Drive',
      'Post-Work Exhaustion & Midday Fatigue',
      'Mental Fog & Stress-Induced Lethargy',
      'Weakness of Spinal Nerves & Lower Back',
      'Post-Illness Depleted Energy Levels',
    ],
    classicalHerbs: [
      'Safed Musli (Chlorophytum Borivilianum)',
      'Zafran (Grade-A Kashmiri Saffron)',
      'Khurma Pulp & Raw Wild Sidr Honey',
      'Salab Misri & Asgand Nagori',
      'Mastagi Romi (Chios Mastic)',
      'Almond & Pistachio Herbal Extracts',
    ],
    beneficialFoods: [
      'Lukewarm cow milk with 1 tsp Majoon on an empty stomach',
      '7 soaked almonds & 2 peeled dates every morning',
      'Fresh pomegranate juice, apples & seasonal figs',
      'Healthy sleep schedule of 7 to 8 hours nightly',
    ],
    harmfulFoods: [
      'Smoking, vaping & high-caffeine energy drinks',
      'Deep-fried junk foods, stale reheated meals',
      'Late night heavy eating and sleep deprivation',
      'Excessive mental stress without relaxation',
    ],
    usageGuideline:
      'Take 1 teaspoon of classical Majoon every morning on an empty stomach with a cup of warm milk. Continue consistently for 40 days for foundational vitality.',
    badgeLabel: '100% Classical Hikmat • Zero Chemicals • Lab Verified',
    whatsappPrompt:
      "Assalam-o-Alaikum Hakeem Sahab, I want confidential advice regarding Men's Vitality and stamina remedies.",
  },
  'Immunity & Stamina': {
    englishTitle: 'Immunity Defense, Respiratory Health & Daily Energy',
    urduTitle: 'قوتِ مدافعت، پھیپھڑوں کی صفائی اور بھرپور قدرتی توانائی',
    tagline:
      'Classical herbal elixirs, antioxidant distillates, and black seed formulations that empower Tabi’at-e-Mudabbira (the body’s innate healing mechanism) to shield against seasonal ailments.',
    mizaj: 'معتدل (Harmonizing, Blood Purifying & Cellular Vitality)',
    targetOrgan: 'Respiratory tract, lymphatic defense & cellular metabolism',
    keySymptoms: [
      'Frequent Seasonal Colds & Flu (بار بار نزلہ زکام)',
      'Chest Congestion & Persistent Dry Cough',
      'Low Energy & Afternoon Sluggishness',
      'Weak Digestive Resilience & Bloating',
      'Skin Dullness & Toxin Accumulation',
      'Environmental Allergy Susceptibility',
    ],
    classicalHerbs: [
      'Khamira Marwareed (Pearl Ash Herbal Compound)',
      'Kalonji Seeds (Nigella Sativa)',
      'Pure Sidr Wild Honey',
      'Unnab (Jujube Berries)',
      'Mulethi Root (Glycyrrhiza Glabra)',
      'Arq-e-Gulab (Pure Rose Distillate)',
    ],
    beneficialFoods: [
      'Morning drink: warm water with 1 tsp Sidr honey & 7 Kalonji seeds',
      'Fresh vegetable soups with black pepper and fresh ginger',
      'Citrus fruits (Oranges, Kinnow, Lemon) and seasonal berries',
      'Green tea infused with fresh mint and tulsi leaves',
    ],
    harmfulFoods: [
      'Excess refined sugar, artificial sweets & sugary sodas',
      'Cold ice creams and chilled tap water',
      'Commercial bakery biscuits & trans-fat snacks',
      'Sedentary lifestyle without morning physical walk',
    ],
    usageGuideline:
      'Consume half a teaspoon of Khamira or herbal honey paste each morning before breakfast. Safe for daily household consumption year-round.',
    badgeLabel: 'All-Season Family Safe • Natural Bio-Active Herbs',
    whatsappPrompt:
      'Assalam-o-Alaikum Hakeem Sahab, I want advice regarding Immunity and Stamina formulations for my family.',
  },
  'Pure Raw Herbs': {
    englishTitle: '100% Pure, Stone-Ground & Graded Classical Herbs',
    urduTitle: 'خالص و معیاری دیسی جڑی بوٹیاں — پتھر کی چکی سے تیار شدہ',
    tagline:
      'Grade-A single botanicals harvested directly from trusted herbal farms, cleaned under hygienic protocols, shade-dried, and stone-ground to preserve volatile therapeutic essences.',
    mizaj: 'مفرد ادویہ (Single Botanical Formulations) • 100% Raw Standard',
    targetOrgan: 'Multipurpose targeted herbal preparations & household decoctions',
    keySymptoms: [
      'Custom Home Decoctions & Joshanda Preparation',
      'Natural Daily Herbal Supplementation',
      'Gentle Detoxification & Blood Purification',
      'Traditional Ayurvedic & Unani Prescriptions',
      'Metabolic & Weight Management Herbal Drinks',
      'Skin Cleansing & Hair Treatment Preparations',
    ],
    classicalHerbs: [
      'Kalonji Black Seed (Whole & Finely Milled)',
      'Organic Moringa Oleifera Leaf Powder',
      'Asgand Nagori Root (Stone Ground)',
      'Wild Turmeric (Curcuma Longa)',
      'Senna Makki Leaves (Carefully De-stemmed)',
      'Classical Triphala Blend (Amla, Haritaki, Bibhitaki)',
    ],
    beneficialFoods: [
      'Brewing herbal powders as mild morning teas with honey',
      'Mixing with warm water or yogurt for metabolic support',
      'Storing in cool, dry, dark glass containers to protect essential oils',
      'Pairing raw herb powders with healthy organic diet',
    ],
    harmfulFoods: [
      'Using unverified commercial powdered herbs with starch fillers',
      'Overboiling volatile aromatic herbs like mint and fennel',
      'Exposure to moisture or direct sunlight in open bags',
      'Consuming expired or dusty bazaar herbs',
    ],
    usageGuideline:
      'Take half to 1 teaspoon once or twice daily as instructed by Hakeem. Excellent for boiling as decoction or stirring directly into lukewarm water.',
    badgeLabel: 'Zero Adulteration • No Fillers • 80-Mesh Micro Milled',
    whatsappPrompt:
      'Assalam-o-Alaikum Hakeem Sahab, I want information regarding Pure Raw Herbs quality and ordering.',
  },
  'Herbal Oils': {
    englishTitle: 'Artisanal Herbal Oils & Traditional Roghaniyat',
    urduTitle: 'خالص روغنیات و کشیدہ تیل — درد، مالش اور بالوں کیلئے',
    tagline:
      'Classical Unani oils prepared through slow low-heat botanical distillation into pure cold-pressed sesame and almond bases, ensuring deep transdermal delivery and immediate soothing.',
    mizaj: 'روغنیات نافذہ (Penetrating & Soothing) • Fast Tissue Absorption',
    targetOrgan: 'Musculoskeletal joints, spinal cord nerves & hair follicles',
    keySymptoms: [
      'Joint, Knee & Muscular Pain Massage',
      'Lower Back & Lumbar Stiffness Relief',
      'Sciatic Nerve Discomfort & Leg Cramps',
      'Cervical Spasms & Shoulder Tension',
      'Hair Fall & Weak Root Nourishment',
      'Bedtime Calming Foot & Temple Massage',
    ],
    classicalHerbs: [
      'Cold-Pressed Sesame (Til) Base Oil',
      'Clove Essential Oil (Roghan-e-Qaranfal)',
      'Wintergreen Botanical Extract',
      'Natural Camphor (Kafoor)',
      'Eucalyptus Distillate (Roghan-e-Safeda)',
      'Pure Black Seed Extract (Roghan Kalonji)',
    ],
    beneficialFoods: [
      'Keeping treated areas warm and protected from cold drafts',
      'Drinking warm herbal green tea with ginger after massage',
      'Taking hot towel fomentation after oil application for deep relief',
      'Light gentle stretching after oil has been absorbed',
    ],
    harmfulFoods: [
      'Cold drafts from AC or fan immediately after oil massage',
      'Harsh or violent rubbing that causes skin abrasion',
      'Applying cold oils directly onto inflamed joints without warming',
      'Using commercial synthetic petroleum-based oils',
    ],
    usageGuideline:
      'Gently warm the bottle by immersing in hot water for 3 minutes. Apply 5–10 drops to the affected area and massage with gentle circular strokes twice daily.',
    badgeLabel: 'Cold-Pressed Base • 100% Herbal • No Mineral Oil',
    whatsappPrompt:
      'Assalam-o-Alaikum Hakeem Sahab, I want advice regarding Classical Herbal Oils and massage usage.',
  },
};

export function CategoryDetailPage({
  selectedCategory,
  products,
  highlightedTargetId,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onConsultHakeem,
}: CategoryDetailPageProps) {
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const activeCategoryKey =
    selectedCategory === 'all' ? 'Piles & Gut Care' : selectedCategory;
  const categoryInfo = CATEGORY_DETAILS[activeCategoryKey];

  // Filter products for this category
  const filteredProducts =
    selectedCategory === 'all'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  const handleAdd = (product: ProductItem) => {
    onAddToCart(product, 1);
    setRecentlyAddedId(product.id);
    setTimeout(() => {
      setRecentlyAddedId((prev) => (prev === product.id ? null : prev));
    }, 900);
  };

  return (
    <div className="bg-[#FCFBF7] min-h-screen pb-16">
      {/* 1. TOP CATEGORY SWITCHER CAROUSEL / STRIP */}
      <div className="bg-white border-b border-stone-200 sticky top-16 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between gap-3 overflow-x-auto no-scrollbar scroll-smooth">
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`anim-button-cycle relative px-4 py-2 rounded-full border text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                selectedCategory === 'all' ? 'ring-2 ring-[#064E2B] shadow-sm' : ''
              }`}
            >
              <Leaf className="w-3.5 h-3.5" />
              <span>All 6 Categories</span>
            </button>

            {HEALTH_CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`anim-button-cycle relative px-3.5 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 shrink-0 ${
                    isActive ? 'ring-2 ring-[#064E2B] shadow-sm font-bold' : ''
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.label}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-contain bg-white"
                  />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. DEDICATED CATEGORY HERO BANNER */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#064E2B] via-[#095E35] to-[#04361E] text-white py-10 sm:py-14 border-b-4 border-[#E5C143]">
        <AnimorioAmbientCanvas density={28} />
        {/* Decorative background glow */}
        <div className="animorio-aurora-blob absolute top-0 right-0 w-96 h-96 bg-[#E5C143]/14 rounded-full blur-3xl pointer-events-none" />
        <div
          style={{ animationDelay: '-5s' }}
          className="animorio-aurora-blob absolute bottom-0 left-0 w-80 h-80 bg-emerald-400/14 rounded-full blur-2xl pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-3xl">
              {/* Badge & Urdu subtitle */}
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-[#E5C143] text-[#16241B] shadow-sm uppercase tracking-wide">
                  <Sparkles className="w-3 h-3" />
                  {categoryInfo.badgeLabel}
                </span>
                <span className="text-xs text-emerald-200 font-medium">
                  Karar Matab Classical Unani Specialized Clinic
                </span>
              </div>

              {/* Urdu Headline */}
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#FAF4DF] leading-snug tracking-tight mb-1 font-serif">
                {categoryInfo.urduTitle}
              </h1>

              {/* English Headline */}
              <h2 className="text-lg sm:text-xl font-bold text-emerald-100 mb-3">
                {categoryInfo.englishTitle}
              </h2>

              <p className="text-sm sm:text-base text-stone-200 leading-relaxed mb-5">
                {categoryInfo.tagline}
              </p>

              {/* Mizaj & Target Specs Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6 p-4 rounded-xl bg-black/25 backdrop-blur-xs border border-white/10">
                <div>
                  <div className="text-[11px] font-semibold text-[#E5C143] uppercase tracking-wider">
                    Unani Mizaj (مزاج طبی)
                  </div>
                  <div className="text-xs sm:text-sm font-medium text-white mt-0.5">
                    {categoryInfo.mizaj}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-[#E5C143] uppercase tracking-wider">
                    Targeted Action (ہدف اعضاء)
                  </div>
                  <div className="text-xs sm:text-sm font-medium text-white mt-0.5">
                    {categoryInfo.targetOrgan}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING_BOUNCY}
                  onClick={() => onConsultHakeem(categoryInfo.whatsappPrompt)}
                  className="anim-button-cycle inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold shadow-md cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Free Hakeem Consultation on WhatsApp</span>
                </motion.button>

                <a
                  href="#category-products"
                  className="anim-button-cycle inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-colors"
                >
                  <span>View All Remedies ({filteredProducts.length})</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Right Side: Key Symptoms Checklist */}
            <div className="lg:w-88 shrink-0 bg-white/95 text-stone-800 rounded-2xl p-5 shadow-xl border border-stone-200/50">
              <div className="flex items-center gap-2 mb-3 pb-2 border-b border-stone-100">
                <ShieldCheck className="w-5 h-5 text-[#064E2B]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#064E2B]">
                  Symptoms Treated with Karar Matab
                </h3>
              </div>
              <ul className="space-y-2 text-xs">
                {categoryInfo.keySymptoms.map((symptom, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-stone-700">
                    <span className="w-4 h-4 rounded-full bg-emerald-100 text-[#064E2B] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                    </span>
                    <span>{symptom}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 pt-3 border-t border-stone-100 text-[11px] text-stone-500">
                <span className="font-semibold text-stone-700">Key Botanicals: </span>
                {categoryInfo.classicalHerbs.slice(0, 4).join(', ')}...
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PRODUCTS GRID FOR THIS CATEGORY */}
      <section id="category-products" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#064E2B]">
              Formulations & Dosage Regimens
            </div>
            <KineticHeading
              text={
                selectedCategory === 'all'
                  ? 'All Classical Remedies Across 6 Categories'
                  : `${selectedCategory} Classical Remedies`
              }
              as="h2"
              className="text-xl sm:text-2xl font-bold text-[#16241B]"
            />
          </div>
          <div className="text-xs text-stone-500 font-medium">
            Showing <strong className="text-[#064E2B]">{filteredProducts.length}</strong> classical items
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="py-12 text-center bg-white rounded-2xl border border-stone-200">
            <AlertCircle className="w-10 h-10 text-stone-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-stone-700">
              No remedies found in this category filter.
            </p>
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="anim-button-cycle mt-3 px-4 py-2 rounded-lg border text-xs font-semibold cursor-pointer"
            >
              Show All Remedies
            </button>
          </div>
        ) : (
          <StaggerGrid
            stagger={0.06}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5"
          >
            {filteredProducts.map((product, idx) => {
              const isAdded = recentlyAddedId === product.id;
              const targetId = `search-target-prod-${product.id}`;
              const isMatched = highlightedTargetId === targetId;

              return (
                <StaggerItem key={product.id}>
                  <TiltCard
                    id={targetId}
                    maxTilt={9}
                    lift={-8}
                    glareColor="rgba(6, 78, 43, 0.12)"
                    className={`h-full flex flex-col bg-white rounded-2xl overflow-hidden border transition-all duration-300 ${
                      isMatched
                        ? 'ring-4 ring-[#E5C143] border-transparent shadow-xl'
                        : 'border-stone-200 hover:border-[#064E2B]/35 hover:shadow-[0_18px_36px_-10px_rgba(6,78,43,0.28)]'
                    }`}
                  >
                    {/* Image Area */}
                    <div className="relative aspect-square bg-[#FAF8F2] flex items-center justify-center p-3 sm:p-4 overflow-hidden group">
                      {product.discountBadge && (
                        <span className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#D43424] text-white shadow-xs">
                          {product.discountBadge}
                        </span>
                      )}
                      <span className="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/90 text-[#064E2B] border border-stone-200 backdrop-blur-xs">
                        {product.category}
                      </span>
                      <FrostRevealImage
                        src={product.image}
                        alt={product.name}
                        variant="card"
                        delay={0.04 + (idx % 4) * 0.05}
                        duration={0.95}
                        hoverZoom
                        className="w-full h-full flex items-center justify-center rounded-xl"
                        imgClassName="w-full h-full object-contain drop-shadow-sm"
                      />

                      {/* Quick view overlay button */}
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="absolute inset-0 z-20 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-semibold text-xs gap-1.5 cursor-pointer backdrop-blur-2xs"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Quick View</span>
                      </button>
                    </div>

                    {/* Card Content */}
                    <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between">
                      <div>
                        {/* Rating row */}
                        <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1">
                          <div className="flex items-center text-[#E5C143]">
                            <Star className="w-3.5 h-3.5 fill-current" />
                            <span className="font-bold text-stone-800 ml-1 text-xs">
                              {product.rating}
                            </span>
                          </div>
                          <span>({product.reviewsCount})</span>
                          {product.weight && (
                            <>
                              <span>•</span>
                              <span className="text-[11px] text-stone-600">{product.weight}</span>
                            </>
                          )}
                        </div>

                        {/* Title */}
                        <h4
                          onClick={() => onSelectProduct(product)}
                          className="font-bold text-xs sm:text-sm text-[#16241B] hover:text-[#064E2B] line-clamp-2 cursor-pointer transition-colors"
                        >
                          {product.name}
                        </h4>

                        {/* Description excerpt */}
                        <p className="text-[11px] text-stone-500 line-clamp-2 mt-1 leading-snug">
                          {product.description}
                        </p>

                        {/* Ingredients Tag */}
                        {product.ingredients && product.ingredients.length > 0 && (
                          <div className="mt-2 text-[10px] text-emerald-800 bg-[#FAF4DF] px-2 py-1 rounded line-clamp-1">
                            <span className="font-bold">Active: </span>
                            {product.ingredients.join(', ')}
                          </div>
                        )}
                      </div>

                      {/* Price & Add to Cart */}
                      <div className="mt-3 pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs sm:text-sm font-bold text-[#064E2B]">
                            PKR {product.price.toLocaleString()}
                          </div>
                          {product.originalPrice && (
                            <div className="text-[10px] text-stone-400 line-through">
                              PKR {product.originalPrice.toLocaleString()}
                            </div>
                          )}
                        </div>

                        <LiquidRippleButton
                          dataCursor="ADD"
                          onClick={(e) => {
                            triggerCartFlyEvent(e.currentTarget, product.image);
                            handleAdd(product);
                          }}
                          className="anim-button-cycle px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors shadow-xs"
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add</span>
                            </>
                          )}
                        </LiquidRippleButton>
                      </div>
                    </div>
                  </TiltCard>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}
      </section>

      {/* 4. HAKEEM'S DIETARY & LIFESTYLE PROTOCOL (PARHEZ & GHIZA) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-stone-100">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#064E2B]">
                Hikmat Diet & Lifestyle Protocols (پرہیز و غذا)
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#16241B]">
                Hakeem's Specific Dietary Guide for {activeCategoryKey}
              </h3>
            </div>
            <div className="text-xs font-semibold text-stone-500 bg-stone-100 px-3 py-1.5 rounded-full self-start">
              Karar Matab Holistic Care
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* Beneficial Foods */}
            <div className="rounded-2xl p-5 bg-[#F0F8F3] border border-emerald-200">
              <div className="flex items-center gap-2 mb-3 text-[#064E2B]">
                <Utensils className="w-4 h-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Recommended Foods (مفید غذائیں)
                </h4>
              </div>
              <ul className="space-y-2 text-xs text-stone-700">
                {categoryInfo.beneficialFoods.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#064E2B] text-white flex items-center justify-center shrink-0 mt-0.5 text-[9px] font-bold">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Strict Parhez */}
            <div className="rounded-2xl p-5 bg-[#FFF5F4] border border-rose-200">
              <div className="flex items-center gap-2 mb-3 text-[#D43424]">
                <XCircle className="w-4 h-4" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Strict Parhez / Foods to Avoid (پرہیز)
                </h4>
              </div>
              <ul className="space-y-2 text-xs text-stone-700">
                {categoryInfo.harmfulFoods.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-[#D43424] text-white flex items-center justify-center shrink-0 mt-0.5 text-[9px] font-bold">
                      ✕
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Dosage & Course Guideline */}
            <div className="rounded-2xl p-5 bg-[#FAF6EA] border border-[#E5C143]/60 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3 text-[#9A7B1C]">
                  <Sparkles className="w-4 h-4" />
                  <h4 className="text-xs font-bold uppercase tracking-wider">
                    Course Duration & Regimen (طریقہ استعمال)
                  </h4>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">
                  {categoryInfo.usageGuideline}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-stone-200/60">
                <button
                  type="button"
                  onClick={() => onConsultHakeem(categoryInfo.whatsappPrompt)}
                  className="anim-button-cycle w-full py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer text-center"
                >
                  Ask Hakeem About Your Diet Plan
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHATSAPP DIRECT CONSULTATION FOOTER BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
        <KineticBorderCard
          className="rounded-3xl"
          innerClassName="bg-gradient-to-r from-[#064E2B] to-[#126B3E] rounded-[22px] p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-lg"
        >
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[10px] font-bold bg-[#E5C143] text-[#16241B] mb-2 uppercase tracking-wide">
              <ScrambleLabel text="Certified Hikmat Consultation" />
            </div>
            <h3 className="text-xl sm:text-2xl font-bold font-serif text-[#FAF4DF]">
              Need Personal Guidance for {activeCategoryKey}?
            </h3>
            <p className="text-xs sm:text-sm text-stone-200 mt-1 max-w-xl">
              Talk directly with Karar Matab senior Tabib to receive a tailored herbal dosage
              recommendation and custom dietary regimen.
            </p>
          </div>

          <motion.button
            type="button"
            data-cursor="CHAT"
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_BOUNCY}
            onClick={() => onConsultHakeem(categoryInfo.whatsappPrompt)}
            className="anim-button-cycle inline-flex items-center gap-2.5 px-6 py-3 rounded-2xl border font-bold text-sm shadow-md cursor-pointer shrink-0"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Chat with Hakeem on WhatsApp</span>
          </motion.button>
        </KineticBorderCard>
      </section>
    </div>
  );
}
