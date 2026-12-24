import heroBottlesImg from '../assets/images/karar_hero_bottles_1796301176209.jpg';
import heroProductsImg from '../assets/images/karar_matab_hero_products_1796120003402.jpg';

export type HealthCategoryId =
  | 'all'
  | 'Piles & Gut Care'
  | 'Joint & Pain Relief'
  | "Men's Vitality"
  | 'Immunity & Stamina'
  | 'Pure Raw Herbs'
  | 'Herbal Oils';

export interface ProductItem {
  id: string;
  name: string;
  subtitle?: string;
  price: number;
  originalPrice?: number;
  discountBadge?: string;
  rating: number;
  reviewsCount: number;
  image: string;
  category: Exclude<HealthCategoryId, 'all'>;
  section: 'bestseller' | 'bundle' | 'superdeal' | 'bulk' | 'refill';
  badgeLabel?: string;
  description: string;
  ingredients: string[];
  dosage: string;
  weight: string;
}

export interface BasketPreset {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  originalPrice: number;
  itemCount?: number;
  image: string;
  defaultProductIds: string[];
  category: Exclude<HealthCategoryId, 'all'>;
}

export interface UpcomingProduct {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  expectedRelease: string;
  ingredients: string[];
  benefits: string;
}

export type SectionPageId =
  | 'home'
  | 'categories'
  | 'todays-deals'
  | 'bundle-deals'
  | 'super-deals'
  | 'custom-baskets'
  | 'bulk-herbs'
  | 'monthly-refills'
  | 'bestsellers'
  | 'upcoming'
  | 'hakeem-consult'
  | 'blog'
  | 'contact'
  | 'about'
  | 'policies'
  | 'track'
  | 'backend';

export interface StoreSettings {
  announcementText: string;
  whatsappNumber: string;
  brandTagline: string;
  freeDeliveryThreshold: number;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  announcementText: 'Free Delivery Over Rs. 2000 | 100% Pure Unani Herbal Care',
  whatsappNumber: '+92 300 4829104',
  brandTagline: 'Pure Hikmat',
  freeDeliveryThreshold: 2000,
};


export interface NavCategoryItem {
  id: string;
  label: string;
  tag?: string;
  tagColor?: 'red' | 'gold';
  categoryFilter?: HealthCategoryId;
  pageId?: SectionPageId;
  sectionId?: string;
  action?: 'blog' | 'consult';
}

export interface BlogArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  excerpt: string;
  points: string[];
}

export interface HeroSlideItem {
  id: string;
  signature?: string;
  headline: string;
  badgeTop: string;
  badgeValue: string;
  badgeBottom: string;
  primaryCta: string;
  secondaryCta: string;
  image: string;
  caption: string;
}

export const HERO_SLIDES: HeroSlideItem[] = [
  {
    id: 'slide-1',
    signature: 'Herbs',
    headline: 'Pure Hikmat, Proven Relief',
    badgeTop: 'FLAT',
    badgeValue: '25%',
    badgeBottom: 'OFF',
    primaryCta: 'Shop Herbal Deals',
    secondaryCta: 'Book Your Remedy Today!',
    image: heroBottlesImg,
    caption: '360+ classical Unani formulations prepared with pure botanicals.',
  },
  {
    id: 'slide-2',
    signature: 'Unani',
    headline: '100% Pure Unani, Daily Vitality',
    badgeTop: 'SAVE',
    badgeValue: '30%',
    badgeBottom: 'NOW',
    primaryCta: 'Shop Herbal Deals',
    secondaryCta: 'Book Your Remedy Today!',
    image: heroBottlesImg,
    caption: 'Classical Unani remedies prepared with laboratory-tested raw botanicals.',
  },
  {
    id: 'slide-3',
    signature: 'Hikmat',
    headline: 'Traditional Herbs, Modern Care',
    badgeTop: 'FREE',
    badgeValue: 'COD',
    badgeBottom: 'OVER RS. 2000',
    primaryCta: 'Shop Herbal Deals',
    secondaryCta: 'Book Your Remedy Today!',
    image: heroProductsImg,
    caption: 'Pick any 3 classical remedies for gut, immunity, or daily vitality.',
  },
];

export const NAV_ITEMS: NavCategoryItem[] = [
  { id: 'home', label: 'Home', pageId: 'home' },
  { id: 'herbal-remedies', label: 'Herbal Remedies', tag: 'HOT', tagColor: 'red', categoryFilter: 'all', pageId: 'bestsellers' },
  { id: 'jari-bootiyan', label: 'Jari Bootiyan', tag: 'NEW', tagColor: 'gold', pageId: 'bulk-herbs' },
  { id: 'custom-baskets', label: 'Custom Baskets', tag: 'BUILD YOURS', tagColor: 'gold', pageId: 'custom-baskets' },
  { id: 'combo-deals', label: 'Combo Deals', tag: 'SAVE 30%', tagColor: 'gold', pageId: 'todays-deals' },
  { id: 'hakeem-consult', label: 'Hakeem Consult', tag: 'FREE', tagColor: 'gold', pageId: 'hakeem-consult' },
  { id: 'blog', label: 'Blog', pageId: 'blog' },
  { id: 'contact', label: 'Contact', pageId: 'contact' },
];

export const HEALTH_CATEGORIES: { id: Exclude<HealthCategoryId, 'all'>; label: string; image: string }[] = [
  { id: 'Piles & Gut Care', label: 'Piles & Gut Care', image: '/assets/extracted/cat_1.png' },
  { id: 'Joint & Pain Relief', label: 'Joint & Pain Relief', image: '/assets/extracted/cat_2.png' },
  { id: "Men's Vitality", label: "Men's Vitality", image: '/assets/extracted/cat_3.png' },
  { id: 'Immunity & Stamina', label: 'Immunity & Stamina', image: '/assets/extracted/cat_4.png' },
  { id: 'Pure Raw Herbs', label: 'Pure Raw Herbs', image: '/assets/extracted/cat_5.png' },
  { id: 'Herbal Oils', label: 'Herbal Oils', image: '/assets/extracted/cat_6.png' },
];

export const CATALOG_PRODUCTS: ProductItem[] = [
  // Bestselling Herbal Products & Flash Offers (6 cards)
  {
    id: 'com-fasionate-care',
    name: 'Qurs Bawaseer Kires (50 Tabs)',
    price: 850,
    originalPrice: 1150,
    discountBadge: '-25% OFF',
    rating: 4.8,
    reviewsCount: 142,
    image: '/assets/extracted/best_1.png',
    category: 'Piles & Gut Care',
    section: 'bestseller',
    weight: '50 Tablets',
    description:
      'Classical Unani tablet formulation crafted to soothe digestive inflammation, hemorrhoidal discomfort, and daily gut comfort.',
    ingredients: ['Rasaut', 'Neem Bark', 'Halela Siyah', 'Reetha Extract'],
    dosage: '1 tablet twice daily with lukewarm water after meals.',
  },
  {
    id: 'majoon-e-aziz',
    name: 'Majoon-e-Arad Khurma (250g)',
    price: 1450,
    originalPrice: 1950,
    discountBadge: '-25% OFF',
    rating: 4.9,
    reviewsCount: 218,
    image: '/assets/extracted/best_2.png',
    category: "Men's Vitality",
    section: 'bestseller',
    weight: '250g Jar',
    description:
      'Traditional restorative herbal electuary prepared with date pulp and wildflower honey to replenish stamina, strength, and nervous vigor.',
    ingredients: ['Khurma (Dates)', 'Safed Musli', 'Saffron', 'Almond', 'Wild Honey'],
    dosage: '1 teaspoon every morning on an empty stomach with warm milk.',
  },
  {
    id: 'jujubid-reri-relief',
    name: 'Roghani Pain Relief Oil (100ml)',
    price: 990,
    originalPrice: 1410,
    discountBadge: '-30% OFF',
    rating: 4.8,
    reviewsCount: 96,
    image: '/assets/extracted/best_3.png',
    category: 'Joint & Pain Relief',
    section: 'bestseller',
    weight: '100ml Bottle + Box',
    description:
      'Fast-absorbing Unani massage oil formulated with warming aromatic botanical oils to ease joint stiffness and muscular soreness.',
    ingredients: ['Til Oil', 'Clove Oil', 'Wintergreen', 'Eucalyptus', 'Camphor'],
    dosage: 'Massage gently onto affected joints twice daily.',
  },
  {
    id: 'arq-e-kabiduler',
    name: 'Arq-e-Kasni Liver Tonic (500ml)',
    price: 750,
    originalPrice: 1150,
    discountBadge: '-35% OFF',
    rating: 4.9,
    reviewsCount: 184,
    image: '/assets/extracted/best_4.png',
    category: 'Piles & Gut Care',
    section: 'bestseller',
    weight: '500ml Bottle',
    description:
      'Steam-distilled chicory and rose herbal essence designed to cool liver heat, settle acidity, and restore healthy digestive rhythm.',
    ingredients: ['Kasni Seeds', 'Mako', 'Rose Petals', 'Fennel Distillate'],
    dosage: '30ml diluted in half a glass of fresh water before breakfast.',
  },
  {
    id: 'qurs-e-maslget',
    name: 'Organic Ispaghol Husk Pack',
    price: 550,
    originalPrice: 850,
    discountBadge: '-35% OFF',
    rating: 4.8,
    reviewsCount: 129,
    image: '/assets/extracted/best_5.png',
    category: 'Immunity & Stamina',
    section: 'bestseller',
    weight: '200g Jar Set',
    description:
      'Pure psyllium fiber paired with black seed honey botanicals for gentle bowel regularity, gut soothing, and metabolic balance.',
    ingredients: ['Organic Ispaghol', 'Kalonji Seeds', 'Raw Honey', 'Fennel'],
    dosage: '1 teaspoon stirred in warm water or milk at bedtime.',
  },
  {
    id: 'jazib-e-dilshaan',
    name: 'Jawarish Jalinoos Stomach Care',
    price: 1150,
    originalPrice: 1770,
    discountBadge: '-35% OFF',
    rating: 4.9,
    reviewsCount: 165,
    image: '/assets/extracted/best_6.png',
    category: 'Piles & Gut Care',
    section: 'bestseller',
    weight: '250g Jar',
    description:
      'Time-honored Unani gastric tonic rich in aromatic herbs and digestive spices for appetite, acidity relief, and sustained energy.',
    ingredients: ['Mastagi', 'Cinnamon', 'Cardamom', 'Ginger', 'Date Honey'],
    dosage: 'Half teaspoon after meals twice daily.',
  },

  // Bundle Deals (3 items)
  {
    id: 'bundle-gut-care',
    name: 'Gut & Digestion 3-Item Bundle',
    subtitle: 'Sold 3',
    price: 1499,
    originalPrice: 2400,
    rating: 4.9,
    reviewsCount: 89,
    image: '/assets/extracted/bundle_1.png',
    category: 'Piles & Gut Care',
    section: 'bundle',
    weight: '3 Formulations',
    description:
      'Complete 3-jar digestive reset combining cooling majoon, carminative churna, and soothing stomach elixir.',
    ingredients: ['Triphala', 'Fennel', 'Ajwain', 'Mint Extract'],
    dosage: 'Follow included Karar Matab dosage chart inside the bundle.',
  },
  {
    id: 'bundle-family-care',
    name: 'Family Wellness 4-Item Bundle',
    subtitle: 'Sold 3',
    price: 1499,
    originalPrice: 2600,
    rating: 4.8,
    reviewsCount: 114,
    image: '/assets/extracted/bundle_2.png',
    category: 'Immunity & Stamina',
    section: 'bundle',
    weight: '4 Formulations',
    description:
      'All-season household herbal kit with daily immunity syrup, throat relief drops, and raw botanicals.',
    ingredients: ['Unnab', 'Mulethi', 'Kalonji', 'Wild Honey'],
    dosage: 'Suitable for adults and children over 12 as instructed.',
  },
  {
    id: 'bundle-vitality-pack',
    name: 'Joint & Vitality 3-Item Bundle',
    subtitle: 'Sold 1',
    price: 1499,
    originalPrice: 2300,
    rating: 4.9,
    reviewsCount: 77,
    image: '/assets/extracted/bundle_3.png',
    category: 'Joint & Pain Relief',
    section: 'bundle',
    weight: '3 Formulations',
    description:
      'Synergistic herbal jars and raw herb pouch supporting joint flexibility, muscle recovery, and stamina.',
    ingredients: ['Suranjan', 'Ashwagandha', 'Turmeric', 'Black Seed'],
    dosage: 'Morning & evening regimen included on package insert.',
  },

  // SuperDeals (3 items)
  {
    id: 'super-arq-shifa',
    name: 'Arq-e-Shifa Herbal Tonic',
    price: 750,
    originalPrice: 880,
    discountBadge: '25% Off',
    rating: 4.8,
    reviewsCount: 64,
    image: '/assets/extracted/super_1.png',
    category: 'Piles & Gut Care',
    section: 'superdeal',
    weight: '250ml Bottle',
    description:
      'Refreshing herbal distillate formulated to relieve bloating, sluggish digestion, and post-meal heaviness.',
    ingredients: ['Pudina', 'Sonf', 'Ajwain', 'Rose Water'],
    dosage: '2 tablespoons after heavy meals.',
  },
  {
    id: 'super-majoon-honey',
    name: 'Pure Honey & Herbal Paste',
    price: 550,
    originalPrice: 850,
    discountBadge: '35% Off',
    rating: 4.7,
    reviewsCount: 92,
    image: '/assets/extracted/super_2.png',
    category: 'Immunity & Stamina',
    section: 'superdeal',
    weight: '200g Jar',
    description:
      'Rich raw Sidr honey infused with warming botanicals for daily respiratory defense and natural vitality.',
    ingredients: ['Sidr Honey', 'Ginger', 'Cinnamon', 'Cardamom'],
    dosage: '1 teaspoon every morning.',
  },
  {
    id: 'super-khamira-gold',
    name: 'Khamira Marwareed Special',
    price: 1150,
    originalPrice: 1920,
    discountBadge: '40% Off',
    rating: 4.9,
    reviewsCount: 151,
    image: '/assets/extracted/super_3.png',
    category: 'Immunity & Stamina',
    section: 'superdeal',
    weight: '250g Jar',
    description:
      'Heritage cardiac and nervous tonic blended with pearl ash and cooling botanical distillates.',
    ingredients: ['Marwareed', 'Arq-e-Gulab', 'Sandalwood', 'Tabasheer'],
    dosage: '5g every morning with water or milk.',
  },

  // Bulk Saver Herbs Hub (4 items)
  {
    id: 'bulk-kalonji-pack',
    name: 'Kalonji Black Seed Pack',
    price: 1490,
    originalPrice: 2100,
    rating: 4.9,
    reviewsCount: 58,
    image: '/assets/extracted/bulk_1.png',
    category: 'Pure Raw Herbs',
    section: 'bulk',
    weight: '500g Value Pouch',
    description: 'Finely milled roasted black seed powder sealed fresh for daily metabolic and immune support.',
    ingredients: ['100% Pure Nigella Sativa'],
    dosage: 'Half teaspoon daily with honey.',
  },
  {
    id: 'bulk-moringa-pack',
    name: 'Moringa & Senna Leaf Pack',
    price: 1490,
    originalPrice: 2050,
    rating: 4.8,
    reviewsCount: 44,
    image: '/assets/extracted/bulk_2.png',
    category: 'Pure Raw Herbs',
    section: 'bulk',
    weight: '500g Value Pouch',
    description: 'Shade-dried green moringa and cleansing leaf powder for natural detox and energy.',
    ingredients: ['Organic Moringa Leaf', 'Senna Makki'],
    dosage: '1 teaspoon in warm water before sleep.',
  },
  {
    id: 'bulk-turmeric-pack',
    name: 'Haldi & Triphala Bulk Pack',
    price: 1450,
    originalPrice: 1990,
    rating: 4.8,
    reviewsCount: 63,
    image: '/assets/extracted/bulk_3.png',
    category: 'Joint & Pain Relief',
    section: 'bulk',
    weight: '500g Value Pouch',
    description: 'High-curcumin wild turmeric paired with classical three-fruit Triphala for joint and gut balance.',
    ingredients: ['Wild Turmeric', 'Amla', 'Haritaki', 'Bibhitaki'],
    dosage: '1 teaspoon daily in warm milk or water.',
  },
  {
    id: 'bulk-ashwagandha-pack',
    name: 'Asgand Nagori Root Pack',
    price: 1450,
    originalPrice: 1990,
    rating: 4.9,
    reviewsCount: 71,
    image: '/assets/extracted/bulk_4.png',
    category: 'Pure Raw Herbs',
    section: 'bulk',
    weight: '500g Value Pouch',
    description: 'Stone-ground Asgand Nagori root powder prized in Hikmat for calm endurance and strength.',
    ingredients: ['100% Withania Somnifera Root'],
    dosage: '1 teaspoon at night with warm milk.',
  },

  // Buy Again / Monthly Refills (4 items)
  {
    id: 'refill-kaplayi',
    name: 'Roghan Pain Oil',
    badgeLabel: 'Roghan Pain Oil',
    price: 990,
    originalPrice: 1450,
    discountBadge: '30% Off',
    rating: 4.8,
    reviewsCount: 53,
    image: '/assets/extracted/refill_1.png',
    category: 'Herbal Oils',
    section: 'refill',
    weight: '100ml Monthly Refill',
    description: 'Traditional soothing herbal pain oil refill for joint mobility and muscle recovery.',
    ingredients: ['Til Oil', 'Clove Oil', 'Wintergreen', 'Camphor'],
    dosage: 'Massage gently on affected area twice daily.',
  },
  {
    id: 'refill-chirayta',
    name: 'Triphala Tonic',
    badgeLabel: 'Triphala Tonic',
    price: 690,
    originalPrice: 1150,
    discountBadge: '40% Off',
    rating: 4.8,
    reviewsCount: 81,
    image: '/assets/extracted/refill_2.png',
    category: 'Piles & Gut Care',
    section: 'refill',
    weight: '200g Jar + Honey',
    description: 'Gentle overnight digestive cleanser and tonic blend formulated with pure botanicals.',
    ingredients: ['Amla', 'Bahera', 'Harr', 'Raw Honey'],
    dosage: '1 teaspoon daily with lukewarm water.',
  },
  {
    id: 'refill-pack-1999',
    name: 'Saffron Majoon Refill',
    badgeLabel: 'PKR 1,380',
    price: 1380,
    originalPrice: 2290,
    discountBadge: '40% Off',
    rating: 4.9,
    reviewsCount: 49,
    image: '/assets/extracted/refill_3.png',
    category: "Men's Vitality",
    section: 'refill',
    weight: '250g Refill Jar',
    description: 'Concentrated monthly refill jar of classical Unani vitality electuary at member savings.',
    ingredients: ['Zafran', 'Mastagi', 'Honey', 'Cardamom'],
    dosage: '1 teaspoon daily.',
  },
  {
    id: 'refill-neem',
    name: 'Digestive Tonic',
    badgeLabel: 'Digestive Tonic',
    price: 650,
    originalPrice: 1090,
    discountBadge: '40% Off',
    rating: 4.8,
    reviewsCount: 108,
    image: '/assets/extracted/refill_4.png',
    category: 'Piles & Gut Care',
    section: 'refill',
    weight: '250ml Bottle',
    description: 'Cooling botanical herbal distillate refill for healthy liver function and calm digestion.',
    ingredients: ['Kasni', 'Pudina', 'Fennel', 'Rose Extract'],
    dosage: '2 tablespoons in water before meals.',
  },

  // Joint & Pain Relief Formulations
  {
    id: 'hab-e-suranjan-gold',
    name: 'Hab-e-Suranjan Gold Tabs (50 Tabs)',
    badgeLabel: 'Classical Pain Care',
    price: 950,
    originalPrice: 1350,
    discountBadge: '30% Off',
    rating: 4.9,
    reviewsCount: 112,
    image: '/assets/extracted/best_3.png',
    category: 'Joint & Pain Relief',
    section: 'bestseller',
    weight: '50 Tablets',
    description: 'Ancient classical Unani tablet formula crafted with Colchicum root (Suranjan) to neutralize uric acid and relieve acute knee and sciatica stiffness.',
    ingredients: ['Suranjan Shireen', 'Zanjabeel (Ginger)', 'Aloe Vera Resin', 'Turbud'],
    dosage: '1 to 2 tablets twice daily with warm milk after meals.',
  },
  {
    id: 'roghan-babuna-joint',
    name: 'Roghan Babuna Chamomile Oil (100ml)',
    badgeLabel: 'Deep Absorption',
    price: 850,
    originalPrice: 1200,
    discountBadge: '25% Off',
    rating: 4.8,
    reviewsCount: 78,
    image: '/assets/extracted/refill_1.png',
    category: 'Joint & Pain Relief',
    section: 'bestseller',
    weight: '100ml Bottle',
    description: 'Soothing chamomile and wintergreen joint massage oil for lumbar tension, cervical stiffness, and knee mobility.',
    ingredients: ['Babuna (Chamomile)', 'Til Oil', 'Wintergreen', 'Camphor'],
    dosage: 'Warm slightly and massage onto joints twice daily.',
  },

  // Men's Vitality Formulations
  {
    id: 'labub-kabeer-shahi',
    name: 'Labub Kabeer Shahi (250g Jar)',
    badgeLabel: 'Restorative Electuary',
    price: 1650,
    originalPrice: 2350,
    discountBadge: '30% Off',
    rating: 4.9,
    reviewsCount: 187,
    image: '/assets/extracted/best_2.png',
    category: "Men's Vitality",
    section: 'bestseller',
    weight: '250g Jar',
    description: 'Premier Unani nerve and vitality electuary blended with Kashmiri saffron, musk mallow, and forty classical botanicals to restore core physical vigor.',
    ingredients: ['Kashmiri Zafran', 'Amber', 'Salab Misri', 'Mastagi Romi', 'Raw Honey'],
    dosage: '1 teaspoon every morning with warm milk.',
  },
  {
    id: 'kushta-qali-capsules',
    name: "Kushta Qal'i Classical Capsules (30 Caps)",
    badgeLabel: 'Classical Hikmat',
    price: 1250,
    originalPrice: 1750,
    discountBadge: '28% Off',
    rating: 4.8,
    reviewsCount: 94,
    image: '/assets/extracted/refill_3.png',
    category: "Men's Vitality",
    section: 'bestseller',
    weight: '30 Herbal Capsules',
    description: 'Time-tested Unani metallic calx (calcinated herbal compound) for nervous system replenishment, core stamina, and spinal nerve tone.',
    ingredients: ['Qal’i Shahi Calx', 'Cardamom', 'Bambusa Silicate (Tabasheer)', 'Starch Free Shell'],
    dosage: '1 capsule morning and evening with milk.',
  },

  // Herbal Oils
  {
    id: 'roghan-badam-shireen',
    name: 'Roghan Badam Shireen (120ml)',
    badgeLabel: '100% Pure Sweet Almond',
    price: 1100,
    originalPrice: 1550,
    discountBadge: '29% Off',
    rating: 4.9,
    reviewsCount: 230,
    image: '/assets/extracted/cat_6.png',
    category: 'Herbal Oils',
    section: 'bestseller',
    weight: '120ml Glass Bottle',
    description: 'Pure cold-pressed virgin sweet almond oil suitable for both internal wellness and external scalp, face, and body rejuvenation.',
    ingredients: ['100% Cold-Pressed Sweet Almond Kernel Oil'],
    dosage: '5-10ml in warm milk at night or apply directly to scalp and skin.',
  },
  {
    id: 'roghan-kalonji-virgin',
    name: 'Roghan Kalonji Virgin Black Seed Oil (100ml)',
    badgeLabel: 'Extra Virgin',
    price: 890,
    originalPrice: 1250,
    discountBadge: '28% Off',
    rating: 4.9,
    reviewsCount: 165,
    image: '/assets/extracted/refill_1.png',
    category: 'Herbal Oils',
    section: 'bestseller',
    weight: '100ml Bottle',
    description: 'Extra virgin cold-pressed Nigella Sativa oil rich in Thymoquinone for daily immunity, topical joint soothing, and hair root strength.',
    ingredients: ['100% Pure Cold-Pressed Nigella Sativa Oil'],
    dosage: 'Half teaspoon with honey or apply topically.',
  },
  {
    id: 'roghan-kahu-banafsha',
    name: 'Roghan Kahu & Banafsha Night Oil (100ml)',
    badgeLabel: 'Cooling & Calming',
    price: 780,
    originalPrice: 1100,
    discountBadge: '29% Off',
    rating: 4.8,
    reviewsCount: 88,
    image: '/assets/extracted/best_3.png',
    category: 'Herbal Oils',
    section: 'bestseller',
    weight: '100ml Bottle',
    description: 'Cooling classical herbal oil prepared with violet blossom (Banafsha) and lettuce seeds (Kahu) for deep relaxing sleep and temple massage.',
    ingredients: ['Gul-e-Banafsha', 'Tukhm Kahu', 'Til Oil', 'Rose Essence'],
    dosage: 'Massage gently into temples and soles of feet before bedtime.',
  },

  // Raw Herbs & Immunity
  {
    id: 'pure-tukhm-balanga',
    name: 'Tukhm Balanga & Gond Katira Pouch (250g)',
    badgeLabel: 'Natural Cooling',
    price: 680,
    originalPrice: 950,
    discountBadge: '28% Off',
    rating: 4.8,
    reviewsCount: 104,
    image: '/assets/extracted/bulk_2.png',
    category: 'Pure Raw Herbs',
    section: 'bulk',
    weight: '250g Airtight Pouch',
    description: 'Premium graded wild basil seeds (Tukhm Balanga) and tragacanth gum (Gond Katira) for cooling summer drinks and gut soothing.',
    ingredients: ['Tukhm Balanga', 'Gond Katira Flakes'],
    dosage: 'Soak 1 teaspoon in water overnight; drink with milk or sharbat.',
  },
];

export const BASKET_PRESETS: BasketPreset[] = [
  {
    id: 'basket-digestive',
    title: 'Digestive & Piles Care Basket (3 Items)',
    subtitle: 'Pick 3 gut & liver cooling remedies',
    price: 2499,
    originalPrice: 3570,
    itemCount: 3,
    image: '/assets/extracted/basket_1.png',
    defaultProductIds: ['arq-e-kabiduler', 'refill-chirayta', 'refill-neem'],
    category: 'Piles & Gut Care',
  },
  {
    id: 'basket-immunity',
    title: 'Complete Family Immunity Basket (4 Items)',
    subtitle: 'Pick 4 seasonal defense formulations',
    price: 3199,
    originalPrice: 4570,
    itemCount: 4,
    image: '/assets/extracted/basket_2.png',
    defaultProductIds: [
      'com-fasionate-care',
      'super-majoon-honey',
      'super-khamira-gold',
      'super-arq-shifa',
    ],
    category: 'Immunity & Stamina',
  },
  {
    id: 'basket-vitality',
    title: "Men's Vitality & Stamina Basket (3 Items)",
    subtitle: 'Pick 3 restorative Hikmat tonics',
    price: 2899,
    originalPrice: 4140,
    itemCount: 3,
    image: '/assets/extracted/basket_3.png',
    defaultProductIds: ['majoon-e-aziz', 'jazib-e-dilshaan', 'bulk-ashwagandha-pack'],
    category: "Men's Vitality",
  },
];

export const UPCOMING_PRODUCTS: UpcomingProduct[] = [
  {
    id: 'upcoming-jawarish',
    name: 'Jawarish Kamal & Murakkab',
    subtitle: 'Traditional Stomach & Liver Tonic',
    image: '/assets/extracted/upcoming_1.png',
    expectedRelease: 'Launching Next Month',
    ingredients: ['Kamal Phool', 'Pomegranate Peel', 'Cinnamon', 'Cardamom', 'Honey'],
    benefits: 'Formulated to strengthen gastric lining, curb chronic acidity, and improve nutrient absorption.',
  },
  {
    id: 'upcoming-habb-supar',
    name: 'Habb-e-Supar Control (60 Tabs)',
    subtitle: 'Metabolic & Blood Sugar Balance',
    image: '/assets/extracted/upcoming_2.png',
    expectedRelease: 'Pre-Order Opening Soon',
    ingredients: ['Jamun Seed', 'Karela Extract', 'Gurmar Booti', 'Methi Dana'],
    benefits: 'Balanced botanical tablets designed to support healthy glucose metabolism and sustained daily energy.',
  },
  {
    id: 'upcoming-musaffi',
    name: 'Rogni Musaffi-e-Khun (100ml)',
    subtitle: 'Natural Blood Purifier & Skin Glow',
    image: '/assets/extracted/upcoming_3.png',
    expectedRelease: 'In Final Quality Testing',
    ingredients: ['Sandalwood Oil', 'Neem Extract', 'Chobchini', 'Rose Distillate'],
    benefits: 'Clarifies complexion, calms internal heat, and supports clear, blemish-free skin naturally.',
  },
];

export const BLOG_ARTICLES: BlogArticle[] = [
  {
    id: 'hikmat-gut',
    title: 'Why Classical Unani Arq Distillates Soothe Digestion Naturally',
    category: 'Piles & Gut Care',
    readTime: '4 min read',
    excerpt:
      'Discover how slow copper-still botanical distillation preserves volatile cooling oils from fennel, mint, and kasni seeds.',
    points: [
      'Balances excess Mizaj (gastric heat) without harsh antacids',
      'Taken 20 minutes before meals to prime digestive enzymes',
      'Pairs naturally with Triphala or Jawarish formulations',
    ],
  },
  {
    id: 'hikmat-joints',
    title: 'Suranjan & Boswellia: Traditional Hikmat Approach to Joint Stiffness',
    category: 'Joint & Pain Relief',
    readTime: '5 min read',
    excerpt:
      'Combining internal warming tablets with external herbal oil massage helps restore comfort during cold weather.',
    points: [
      'Warm herbal oil rub boosts local micro-circulation before sleep',
      'Anti-inflammatory roots support cartilage comfort over 4–6 weeks',
      'Avoid cold beverages immediately after herbal joint remedies',
    ],
  },
  {
    id: 'hikmat-vitality',
    title: 'Building Daily Stamina with Saffron Majoon & Asgand Nagori',
    category: "Men's Vitality",
    readTime: '3 min read',
    excerpt:
      'True vitality in Tibb-e-Unani begins with restorative sleep, steady digestion, and mineral-rich adaptogens.',
    points: [
      'Raw wildflower honey acts as a natural carrier (Badrqa) for deep absorption',
      'Consistent morning dosing outperforms short-term stimulants',
      'Pair with soaked almonds and warm milk for optimal results',
    ],
  },
];

export type PageModalType =
  | 'blog'
  | 'consult'
  | 'cart'
  | 'whatsapp'
  | 'about'
  | 'policies'
  | 'faqs'
  | 'shipping';

export type PageAction =
  | { type: 'view'; pageId: SectionPageId }
  | { type: 'scroll'; sectionId: string }
  | { type: 'modal'; modal: PageModalType };

export type SearchResultEntry =
  | {
      kind: 'page';
      id: string;
      targetId: string;
      title: string;
      subtitle: string;
      displaySection: string;
      image: string;
      pageAction: PageAction;
    }
  | {
      kind: 'product';
      id: string;
      targetId: string;
      title: string;
      subtitle: string;
      displaySection: string;
      image: string;
      price?: number;
      product: ProductItem;
    }
  | {
      kind: 'basket';
      id: string;
      targetId: string;
      title: string;
      subtitle: string;
      displaySection: string;
      image: string;
      price: number;
      basket: BasketPreset;
    }
  | {
      kind: 'upcoming';
      id: string;
      targetId: string;
      title: string;
      subtitle: string;
      displaySection: string;
      image: string;
      upcoming: UpcomingProduct;
    }
  | {
      kind: 'category';
      id: string;
      targetId: string;
      title: string;
      subtitle: string;
      displaySection: string;
      image: string;
      categoryId: Exclude<HealthCategoryId, 'all'>;
    };

export const SITE_PAGES: {
  id: string;
  title: string;
  subtitle: string;
  keywords: string;
  image: string;
  pageAction: PageAction;
}[] = [
  {
    id: 'page-home',
    title: 'Home Page',
    subtitle: 'Full Karar Matab Storefront',
    keywords: 'home home page homepage main page top storefront hero banner karar matab ہوم پیج ہوم صفحہ اول',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'view', pageId: 'home' },
  },
  {
    id: 'page-about',
    title: 'About Us',
    subtitle: 'About Karar Matab Unani Dispensary',
    keywords: 'about us about page company story karar matab unani',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'view', pageId: 'about' },
  },
  {
    id: 'page-contact',
    title: 'Contact Us',
    subtitle: 'Send Us a Message — Support & Inquiries',
    keywords: 'contact us contact page email message support helpline',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'view', pageId: 'contact' },
  },
  {
    id: 'page-backend',
    title: 'Admin Backend Portal',
    subtitle: 'Store Controls, Products, Pricing & Customer Orders (Password Protected)',
    keywords: 'backend backand back and back-and back-end admin dashboard portal management asadshahnawaz tabdali settings',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'view', pageId: 'backend' },
  },

  {
    id: 'page-blog',
    title: 'Karar Matab Hikmat Journal / Blog',
    subtitle: 'Herbal Articles & Wellness Guides',
    keywords: 'blog page articles hikmat journal guides reading health tips',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'view', pageId: 'blog' },
  },
  {
    id: 'page-consult',
    title: 'Book Your Remedy Session / Hakeem Consult',
    subtitle: 'Free Unani Hakeem Consultation Page',
    keywords: 'hakeem consult consultation book your remedy session doctor appointment book page',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'view', pageId: 'hakeem-consult' },
  },
  {
    id: 'page-cart',
    title: 'Shopping Cart & Checkout',
    subtitle: 'View Cart & Cash on Delivery Checkout',
    keywords: 'cart page shopping cart checkout bag order summary',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'modal', modal: 'cart' },
  },
  {
    id: 'page-faqs',
    title: 'FAQs',
    subtitle: 'Frequently Asked Questions',
    keywords: 'faqs faq questions answers help page',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'modal', modal: 'faqs' },
  },
  {
    id: 'page-shipping',
    title: 'Shipping & Returns',
    subtitle: 'Delivery Times & 7-Day Replacement',
    keywords: 'shipping returns delivery cash on delivery cod page',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'modal', modal: 'shipping' },
  },
  {
    id: 'page-policies',
    title: 'Our Policies',
    subtitle: 'Quality Guarantee & Privacy Terms',
    keywords: 'our policies policy privacy terms guarantee page',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'view', pageId: 'policies' },
  },
  {
    id: 'page-categories',
    title: 'Shop by Health Category',
    subtitle: 'Browse All 6 Health Categories',
    keywords: 'health categories category page shop by health',
    image: '/assets/extracted/cat_1.png',
    pageAction: { type: 'view', pageId: 'categories' },
  },
  {
    id: 'page-deals',
    title: "Today's Deals",
    subtitle: 'Bundle Deals & SuperDeals Together',
    keywords: "todays deals today's deals combo deals page",
    image: '/assets/extracted/bundle_1.png',
    pageAction: { type: 'view', pageId: 'todays-deals' },
  },
  {
    id: 'page-bundle-deals',
    title: 'Bundle Deals',
    subtitle: 'Pick Any 3 Bundles from Rs. 1,499',
    keywords: 'bundle deals bundles combo packs page',
    image: '/assets/extracted/bundle_1.png',
    pageAction: { type: 'view', pageId: 'bundle-deals' },
  },
  {
    id: 'page-super-deals',
    title: 'SuperDeals',
    subtitle: 'Up to 50% Off Flash Herbal Deals',
    keywords: 'superdeals super deals flash discount page',
    image: '/assets/extracted/super_1.png',
    pageAction: { type: 'view', pageId: 'super-deals' },
  },
  {
    id: 'page-baskets',
    title: 'Custom Baskets',
    subtitle: 'Build Your Custom Herbal Basket — Save 30%',
    keywords: 'custom baskets custom herbal basket page build yours pick any 3',
    image: '/assets/extracted/basket_1.png',
    pageAction: { type: 'view', pageId: 'custom-baskets' },
  },
  {
    id: 'page-bulk',
    title: 'Bulk Saver Herbs Hub',
    subtitle: 'Jari Bootiyan & Value Raw Herb Packs',
    keywords: 'bulk saver herbs hub jari bootiyan raw herbs page',
    image: '/assets/extracted/bulk_1.png',
    pageAction: { type: 'view', pageId: 'bulk-herbs' },
  },
  {
    id: 'page-refills',
    title: 'Buy Again / Monthly Refills',
    subtitle: 'Quick Monthly Herbal Refills',
    keywords: 'buy again monthly refills page reorder',
    image: '/assets/extracted/refill_1.png',
    pageAction: { type: 'view', pageId: 'monthly-refills' },
  },
  {
    id: 'page-bestsellers',
    title: 'Bestselling Herbal Products & Flash Offers',
    subtitle: 'All Herbal Remedies & Flash Discounts',
    keywords: 'bestselling herbal products flash offers herbal remedies bestsellers shop page',
    image: '/assets/extracted/best_1.png',
    pageAction: { type: 'view', pageId: 'bestsellers' },
  },
  {
    id: 'page-upcoming',
    title: 'Upcoming Herbal Formulations',
    subtitle: 'Coming Soon Remedies',
    keywords: 'upcoming herbal formulations coming soon new launches page',
    image: '/assets/extracted/upcoming_1.png',
    pageAction: { type: 'view', pageId: 'upcoming' },
  },
  {
    id: 'page-newsletter',
    title: 'Newsletter & Footer',
    subtitle: 'Subscribe & Quick Links',
    keywords: 'newsletter subscribe footer links page',
    image: '/assets/extracted/logo_mark_transparent.png',
    pageAction: { type: 'scroll', sectionId: 'footer-section' },
  },
];

export function getCategoryTargetId(categoryId: string): string {
  return `search-target-cat-${categoryId.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesAllTokens(haystack: string, tokens: string[], singleLetterWordMatch = false): boolean {
  const normalized = haystack.toLowerCase();
  return tokens.every((token) => {
    if (singleLetterWordMatch && token.length === 1) {
      const re = new RegExp(`(?:^|[\\s\\-('"])${escapeRegex(token)}`);
      return re.test(normalized);
    }
    return normalized.includes(token);
  });
}

const URDU_AND_ALIAS_TOKEN_MAP: Record<string, string> = {
  oils: 'oil',
  tel: 'oil',
  tail: 'oil',
  تیل: 'oil',
  آئل: 'oil',
  روغن: 'roghan',
  روغنی: 'roghan',
  ہوم: 'home',
  صفحہ: 'page',
  بواسیر: 'bawaseer',
  معدہ: 'stomach',
  معدے: 'stomach',
  پیٹ: 'gut',
  قبض: 'qabz',
  گیس: 'gas',
  جگر: 'liver',
  جوڑ: 'joint',
  جوڑوں: 'joint',
  گھٹنے: 'pain',
  گھٹنوں: 'pain',
  کمر: 'pain',
  درد: 'pain',
  طاقت: 'taqat',
  کمزوری: 'weakness',
  مردانہ: 'vitality',
  معجون: 'majoon',
  خمیرہ: 'khamira',
  شہد: 'honey',
  شلاجیت: 'shilajit',
  سلاجیت: 'shilajit',
  کلونجی: 'kalonji',
  اسپغول: 'ispaghol',
  ہلدی: 'haldi',
  مورنگا: 'moringa',
  اسگندھ: 'asgand',
  اسگند: 'asgand',
  زعفران: 'saffron',
  کھانسی: 'immunity',
  نزلہ: 'immunity',
  زکام: 'immunity',
  نیند: 'sleep',
  چنبیلی: 'oil',
  بادام: 'badam',
  بنفشہ: 'banafsha',
  بلاگ: 'blog',
  رابطہ: 'contact',
  حکیم: 'hakeem',
  مشورہ: 'consult',
  ٹریک: 'track',
  آرڈر: 'track',
  بنڈل: 'bundle',
  ٹوکری: 'basket',
  ڈیل: 'deal',
  کیٹیگری: 'category',
  بوٹی: 'herb',
  بوٹیاں: 'herb',
};

function expandSearchQuery(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  return cleaned
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => URDU_AND_ALIAS_TOKEN_MAP[tok] || tok)
    .join(' ');
}

export function searchSiteItems(
  query: string,
  productPool: ProductItem[] = CATALOG_PRODUCTS
): SearchResultEntry[] {
  const clean = expandSearchQuery(query);
  if (!clean) return [];
  const tokens = clean.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const isSingleChar = clean.length === 1;

  const productMatches: { score: number; entry: SearchResultEntry }[] = [];
  const pageMatches: SearchResultEntry[] = [];
  const otherMatches: SearchResultEntry[] = [];

  for (const page of SITE_PAGES) {
    const primaryHaystack = `${page.title} ${page.subtitle}`;
    const fullHaystack = `${primaryHaystack} ${page.keywords}`;
    if (
      isSingleChar
        ? matchesAllTokens(primaryHaystack, tokens, true)
        : matchesAllTokens(fullHaystack, tokens)
    ) {
      pageMatches.push({
        kind: 'page',
        id: page.id,
        targetId:
          page.pageAction.type === 'scroll'
            ? page.pageAction.sectionId
            : page.pageAction.type === 'view'
            ? `page-${page.pageAction.pageId}`
            : 'top',
        title: page.title,
        subtitle: page.subtitle,
        displaySection: 'Separate Page',
        image: page.image,
        pageAction: page.pageAction,
      });
    }
  }

  for (const product of productPool) {
    const displaySection =
      product.section === 'bundle'
        ? 'Bundle Deals'
        : product.section === 'superdeal'
        ? 'SuperDeals'
        : product.section === 'bulk'
        ? 'Bulk Saver Herbs Hub'
        : product.section === 'refill'
        ? 'Buy Again / Monthly Refills'
        : 'Bestselling Products';

    const sectionKeywords =
      product.section === 'bundle'
        ? 'bundle deal combo'
        : product.section === 'superdeal'
        ? 'superdeal flash offer'
        : product.section === 'bulk'
        ? 'bulk saver raw herbs pack jari booti'
        : product.section === 'refill'
        ? 'buy again monthly refill'
        : 'bestseller herbal remedy';

    const categorySynonyms =
      product.category === 'Piles & Gut Care'
        ? 'bawaseer bawasir piles pet meda qabz constipation gas acidity hazma jigar liver'
        : product.category === 'Joint & Pain Relief'
        ? 'dard pain joint joints ghutna ghutno ghutnon kamar gathiya muscle godi'
        : product.category === "Men's Vitality"
        ? 'taqat quwat mardana kamzori weakness stamina vitality shilajit majoon'
        : product.category === 'Immunity & Stamina'
        ? 'immunity khansi nazla zukam bukhar fever cough cold shahad honey'
        : product.category === 'Pure Raw Herbs'
        ? 'jari booti bootiyan raw herbs herb amla neem moringa kalonji haldi'
        : 'oil tail tel roghan roghani massage hair skin sleep neend sir dard headache';

    const nameAndIngredients = `${product.name} ${product.badgeLabel || ''} ${product.ingredients.join(' ')}`;
    const fullHaystack = [
      nameAndIngredients,
      product.subtitle || '',
      product.category,
      categorySynonyms,
      product.weight,
      product.description,
      sectionKeywords,
      displaySection,
      String(product.price),
      product.image,
    ].join(' ');

    const matched = isSingleChar
      ? matchesAllTokens(nameAndIngredients, tokens, true)
      : matchesAllTokens(fullHaystack, tokens);

    if (matched) {
      const lowerName = product.name.toLowerCase();
      const score = lowerName.startsWith(clean)
        ? 3
        : matchesAllTokens(product.name, tokens, true)
        ? 2
        : 1;
      productMatches.push({
        score,
        entry: {
          kind: 'product',
          id: `prod-${product.id}`,
          targetId: `search-target-prod-${product.id}`,
          title: product.name,
          subtitle: product.category,
          displaySection,
          image: product.image,
          price: product.price,
          product,
        },
      });
    }
  }

  productMatches.sort((a, b) => b.score - a.score);

  for (const basket of BASKET_PRESETS) {
    const includedText = basket.defaultProductIds
      .map((pid) => CATALOG_PRODUCTS.find((p) => p.id === pid))
      .filter((p): p is ProductItem => Boolean(p))
      .map((p) => `${p.name} ${p.ingredients.join(' ')}`)
      .join(' ');

    const primaryBasket = `${basket.title} ${basket.subtitle} ${basket.category}`;
    const fullBasket = `${primaryBasket} custom herbal basket combo save 30% ${includedText} ${basket.price}`;

    if (
      isSingleChar
        ? matchesAllTokens(primaryBasket, tokens, true)
        : matchesAllTokens(fullBasket, tokens)
    ) {
      otherMatches.push({
        kind: 'basket',
        id: `basket-${basket.id}`,
        targetId: `search-target-basket-${basket.id}`,
        title: basket.title,
        subtitle: basket.subtitle,
        displaySection: 'Custom Herbal Baskets',
        image: basket.image,
        price: basket.price,
        basket,
      });
    }
  }

  for (const upcoming of UPCOMING_PRODUCTS) {
    const primaryUpcoming = `${upcoming.name} ${upcoming.subtitle}`;
    const fullUpcoming = `${primaryUpcoming} ${upcoming.expectedRelease} ${upcoming.benefits} ${upcoming.ingredients.join(' ')} upcoming coming soon new formulation`;

    if (
      isSingleChar
        ? matchesAllTokens(primaryUpcoming, tokens, true)
        : matchesAllTokens(fullUpcoming, tokens)
    ) {
      otherMatches.push({
        kind: 'upcoming',
        id: `upcoming-${upcoming.id}`,
        targetId: `search-target-upcoming-${upcoming.id}`,
        title: upcoming.name,
        subtitle: upcoming.expectedRelease,
        displaySection: 'Upcoming Formulations',
        image: upcoming.image,
        upcoming,
      });
    }
  }

  for (const cat of HEALTH_CATEGORIES) {
    const primaryCat = cat.label;
    const fullCat = `${cat.label} health category ${cat.image}`;
    if (
      isSingleChar
        ? matchesAllTokens(primaryCat, tokens, true)
        : matchesAllTokens(fullCat, tokens)
    ) {
      otherMatches.push({
        kind: 'category',
        id: `cat-${cat.id}`,
        targetId: getCategoryTargetId(cat.id),
        title: cat.label,
        subtitle: 'Health Category',
        displaySection: 'Shop by Health Category',
        image: cat.image,
        categoryId: cat.id,
      });
    }
  }

  return [
    ...productMatches.map((m) => m.entry),
    ...pageMatches,
    ...otherMatches,
  ];
}
