import type {
  CanvasComponent,
  DesignParams,
  DesignPreset,
  DesignRecord,
  GemstoneCut,
  GemstoneSpec,
  JewelryCategory,
  LibraryComponent,
  MetalMaterial,
  SpecificationRecord,
  SurfaceFinish,
} from '../types/jewelry';

export const SEED_MATERIALS: MetalMaterial[] = [
  {
    id: 'metal-18k-yellow',
    name: '18K Yellow Gold',
    karat: '750',
    family: 'gold',
    hex: '#C8A562',
    highlightHex: '#EBD7A8',
    shadowHex: '#7A5E2C',
    metalness: 0.96,
    roughness: 0.16,
    densityGcm3: 15.58,
    description: 'Warm classic gold alloy balanced for everyday heirloom durability and rich luster.',
  },
  {
    id: 'metal-14k-yellow',
    name: '14K Yellow Gold',
    karat: '585',
    family: 'gold',
    hex: '#C2A670',
    highlightHex: '#E6D6B0',
    shadowHex: '#735E38',
    metalness: 0.94,
    roughness: 0.18,
    densityGcm3: 13.07,
    description: 'Lighter golden hue with heightened scratch resistance for fine prongs and chains.',
  },
  {
    id: 'metal-18k-rose',
    name: '18K Rose Gold',
    karat: '750',
    family: 'gold',
    hex: '#C89485',
    highlightHex: '#ECD0C6',
    shadowHex: '#7D4E42',
    metalness: 0.95,
    roughness: 0.17,
    densityGcm3: 15.1,
    description: 'Copper kissed warm blush tone that complements morganite, pearl, and warm ivory diamonds.',
  },
  {
    id: 'metal-champagne-gold',
    name: 'Champagne Gold',
    karat: '750',
    family: 'gold',
    hex: '#B59661',
    highlightHex: '#E2D1AD',
    shadowHex: '#695331',
    metalness: 0.95,
    roughness: 0.19,
    densityGcm3: 15.4,
    description: 'Restrained desaturated brass champagne tone crafted for architectural silhouettes.',
  },
  {
    id: 'metal-18k-white',
    name: '18K White Gold',
    karat: '750',
    family: 'gold',
    hex: '#CFCBC3',
    highlightHex: '#F4F1EC',
    shadowHex: '#77726B',
    metalness: 0.97,
    roughness: 0.14,
    densityGcm3: 15.9,
    description: 'Cool pale sheen paired seamlessly with sapphires, emeralds, and colorless diamonds.',
  },
  {
    id: 'metal-platinum-950',
    name: 'Platinum 950',
    karat: '950',
    family: 'platinum',
    hex: '#BFC0BE',
    highlightHex: '#EFEFEE',
    shadowHex: '#616360',
    metalness: 0.98,
    roughness: 0.15,
    densityGcm3: 20.1,
    description: 'Dense, naturally white noble metal favored for secure prong heads and timeless weight.',
  },
  {
    id: 'metal-silver-925',
    name: 'Sterling Silver 925',
    karat: '925',
    family: 'silver',
    hex: '#D4D2CE',
    highlightHex: '#F8F7F5',
    shadowHex: '#7C7A76',
    metalness: 0.96,
    roughness: 0.17,
    densityGcm3: 10.36,
    description: 'Luminous cool neutral alloy ideal for sculpted cuffs, bold links, and botanical motifs.',
  },
  {
    id: 'metal-oxidized-silver',
    name: 'Oxidized Silver',
    karat: '925',
    family: 'silver',
    hex: '#5E5854',
    highlightHex: '#9C948E',
    shadowHex: '#2B2725',
    metalness: 0.85,
    roughness: 0.42,
    densityGcm3: 10.36,
    description: 'Patina darkened sterling surface offering moody contrast around high polish gemstones.',
  },
];

export const SEED_FINISHES: SurfaceFinish[] = [
  {
    id: 'finish-high-polish',
    name: 'High Polish',
    roughnessDelta: -0.05,
    anisotropy: 0.05,
    bumpPattern: 'smooth',
    description: 'Mirror like buffing that maximizes sharp specular reflections along bevels.',
  },
  {
    id: 'finish-satin-brushed',
    name: 'Satin Brushed',
    roughnessDelta: 0.14,
    anisotropy: 0.78,
    bumpPattern: 'brushed',
    description: 'Fine directional micro lines creating a calm, elongated atelier ribbon sheen.',
  },
  {
    id: 'finish-matte-sand',
    name: 'Matte Sandblasted',
    roughnessDelta: 0.34,
    anisotropy: 0.0,
    bumpPattern: 'matte',
    description: 'Soft diffused grain that reduces glare and foregrounds crisp gemstone facets.',
  },
  {
    id: 'finish-hammered',
    name: 'Hammered Artisan',
    roughnessDelta: 0.1,
    anisotropy: 0.15,
    bumpPattern: 'hammered',
    description: 'Gentle overlapping planishing dimples that scatter warm candlelight facets.',
  },
  {
    id: 'finish-florentine',
    name: 'Florentine Engraved',
    roughnessDelta: 0.22,
    anisotropy: 0.85,
    bumpPattern: 'engraved',
    description: 'Cross hatched directional burin lines reminiscent of heritage Tuscan bands.',
  },
  {
    id: 'finish-oxidized-antique',
    name: 'Antique Patina',
    roughnessDelta: 0.28,
    anisotropy: 0.25,
    bumpPattern: 'oxidized',
    description: 'Subtle darkened recesses framing raised contours with quiet vintage depth.',
  },
];

export const SEED_GEMSTONES: GemstoneSpec[] = [
  {
    id: 'gem-diamond',
    name: 'Colorless Diamond',
    family: 'Carbon',
    colorHex: '#EEF2F5',
    accentHex: '#FFFFFF',
    deepHex: '#9BA6B0',
    opacity: 0.9,
    ior: 2.418,
    mohs: 10,
    densityGcm3: 3.52,
    defaultCut: 'round',
    description: 'Simulated crisp white brilliance with cool internal facet reflections.',
  },
  {
    id: 'gem-champagne-diamond',
    name: 'Champagne Diamond',
    family: 'Carbon',
    colorHex: '#C7AE8B',
    accentHex: '#F0E3CC',
    deepHex: '#6E563A',
    opacity: 0.92,
    ior: 2.418,
    mohs: 10,
    densityGcm3: 3.52,
    defaultCut: 'cushion',
    description: 'Warm cognac honey tint well suited to champagne and yellow gold settings.',
  },
  {
    id: 'gem-sapphire',
    name: 'Royal Sapphire',
    family: 'Corundum',
    colorHex: '#284B7E',
    accentHex: '#6D96C9',
    deepHex: '#132645',
    opacity: 0.93,
    ior: 1.77,
    mohs: 9,
    densityGcm3: 4.0,
    defaultCut: 'oval',
    description: 'Deep velvety twilight blue tone offering dramatic contrast against ivory metal.',
  },
  {
    id: 'gem-emerald',
    name: 'Colombian Emerald',
    family: 'Beryl',
    colorHex: '#2A6B50',
    accentHex: '#68B08F',
    deepHex: '#143B2B',
    opacity: 0.92,
    ior: 1.58,
    mohs: 7.5,
    densityGcm3: 2.72,
    defaultCut: 'emerald',
    description: 'Lush architectural green traditionally framed in crisp step cut bezels.',
  },
  {
    id: 'gem-ruby',
    name: 'Burmese Ruby',
    family: 'Corundum',
    colorHex: '#8C2935',
    accentHex: '#CC5E6C',
    deepHex: '#4A1219',
    opacity: 0.93,
    ior: 1.77,
    mohs: 9,
    densityGcm3: 4.0,
    defaultCut: 'cushion',
    description: 'Rich crimson core that pairs effortlessly with warm brushed 18K gold.',
  },
  {
    id: 'gem-morganite',
    name: 'Blush Morganite',
    family: 'Beryl',
    colorHex: '#CFA39D',
    accentHex: '#F3DFDC',
    deepHex: '#8E625D',
    opacity: 0.88,
    ior: 1.59,
    mohs: 7.5,
    densityGcm3: 2.8,
    defaultCut: 'pear',
    description: 'Dusty rose peach transparency echoed directly in rose gold compositions.',
  },
  {
    id: 'gem-aquamarine',
    name: 'Sea Aquamarine',
    family: 'Beryl',
    colorHex: '#8DB9C2',
    accentHex: '#D7EDF2',
    deepHex: '#45717B',
    opacity: 0.85,
    ior: 1.58,
    mohs: 7.5,
    densityGcm3: 2.7,
    defaultCut: 'emerald',
    description: 'Airy glacial cyan wash designed for luminous drop earrings and bezel rings.',
  },
  {
    id: 'gem-amethyst',
    name: 'Deep Amethyst',
    family: 'Quartz',
    colorHex: '#6B4D7A',
    accentHex: '#AD8FBC',
    deepHex: '#3B2547',
    opacity: 0.9,
    ior: 1.55,
    mohs: 7,
    densityGcm3: 2.65,
    defaultCut: 'oval',
    description: 'Muted plum quartz tone delivering editorial warmth without harsh saturation.',
  },
  {
    id: 'gem-citrine',
    name: 'Madeira Citrine',
    family: 'Quartz',
    colorHex: '#BD863B',
    accentHex: '#E9C37E',
    deepHex: '#6F4716',
    opacity: 0.9,
    ior: 1.55,
    mohs: 7,
    densityGcm3: 2.65,
    defaultCut: 'marquise',
    description: 'Amber saffron crystal lending gentle sun warmth to cocktail rings and charms.',
  },
  {
    id: 'gem-pearl',
    name: 'South Sea Pearl',
    family: 'Organic',
    colorHex: '#F0E9DC',
    accentHex: '#FFFFFF',
    deepHex: '#B6A895',
    opacity: 1.0,
    ior: 1.68,
    mohs: 3.5,
    densityGcm3: 2.72,
    defaultCut: 'round',
    description: 'Opaque champagne nacre sphere with soft satin orient sheen.',
  },
  {
    id: 'gem-tourmaline',
    name: 'Pine Tourmaline',
    family: 'Tourmaline',
    colorHex: '#3E5E52',
    accentHex: '#7FA395',
    deepHex: '#1F332B',
    opacity: 0.91,
    ior: 1.63,
    mohs: 7.5,
    densityGcm3: 3.06,
    defaultCut: 'emerald',
    description: 'Earthy forest olive green appreciated for contemporary east west settings.',
  },
  {
    id: 'gem-garnet',
    name: 'Almandine Garnet',
    family: 'Garnet',
    colorHex: '#6B2B2C',
    accentHex: '#A65456',
    deepHex: '#3A1314',
    opacity: 0.94,
    ior: 1.78,
    mohs: 7.2,
    densityGcm3: 4.05,
    defaultCut: 'princess',
    description: 'Oxblood burgundy warmth tailored for signet accents and antique drops.',
  },
];

export const SEED_PRESETS: DesignPreset[] = [
  {
    id: 'preset-atelier-gold',
    name: 'Atelier Warm Polish',
    metalId: 'metal-18k-yellow',
    finishId: 'finish-high-polish',
    glossOverride: 0.88,
    highlightIntensity: 1.15,
    metalTintShift: 4,
    note: 'Rich yellow gold sheen with crisp bevel highlights.',
  },
  {
    id: 'preset-satin-champagne',
    name: 'Quiet Satin Champagne',
    metalId: 'metal-champagne-gold',
    finishId: 'finish-satin-brushed',
    glossOverride: 0.56,
    highlightIntensity: 0.92,
    metalTintShift: -2,
    note: 'Brushed desaturated gold suited for editorial minimalism.',
  },
  {
    id: 'preset-rose-heirloom',
    name: 'Soft Rose Satin',
    metalId: 'metal-18k-rose',
    finishId: 'finish-satin-brushed',
    glossOverride: 0.64,
    highlightIntensity: 1.0,
    metalTintShift: 6,
    note: 'Blush warmth tuned for morganite and pearl studies.',
  },
  {
    id: 'preset-platinum-crisp',
    name: 'High Contrast Platinum',
    metalId: 'metal-platinum-950',
    finishId: 'finish-high-polish',
    glossOverride: 0.94,
    highlightIntensity: 1.25,
    metalTintShift: -4,
    note: 'Cool architectural reflectivity for colorless diamonds.',
  },
  {
    id: 'preset-hammered-bronze',
    name: 'Hammered Studio Gold',
    metalId: 'metal-14k-yellow',
    finishId: 'finish-hammered',
    glossOverride: 0.68,
    highlightIntensity: 1.08,
    metalTintShift: 3,
    note: 'Faceted artisan dimples breaking specular highlights.',
  },
  {
    id: 'preset-oxidized-gallery',
    name: 'Darkened Silver Study',
    metalId: 'metal-oxidized-silver',
    finishId: 'finish-oxidized-antique',
    glossOverride: 0.36,
    highlightIntensity: 0.82,
    metalTintShift: 0,
    note: 'Moody espresso silver contrast for deep colored stones.',
  },
];

export const SEED_COMPONENTS: LibraryComponent[] = [
  {
    id: 'comp-round-diamond',
    name: 'Round Solitaire Stone',
    kind: 'stone',
    category: 'all',
    defaultWidthMm: 8,
    defaultHeightMm: 8,
    shape: 'round',
    gemstoneId: 'gem-diamond',
    cut: 'round',
    description: 'Classic circular brilliant silhouette for rings, studs, or drops.',
  },
  {
    id: 'comp-oval-sapphire',
    name: 'Oval Center Sapphire',
    kind: 'stone',
    category: 'all',
    defaultWidthMm: 8.5,
    defaultHeightMm: 11.5,
    shape: 'oval',
    gemstoneId: 'gem-sapphire',
    cut: 'oval',
    description: 'Elongated oval stone proportion balancing vertical grace.',
  },
  {
    id: 'comp-emerald-cut',
    name: 'Emerald Step Stone',
    kind: 'stone',
    category: 'all',
    defaultWidthMm: 7.5,
    defaultHeightMm: 10.5,
    shape: 'emerald',
    gemstoneId: 'gem-emerald',
    cut: 'emerald',
    description: 'Octagonal chamfered step cut with clean architectural corners.',
  },
  {
    id: 'comp-pear-morganite',
    name: 'Pear Teardrop Stone',
    kind: 'stone',
    category: 'all',
    defaultWidthMm: 7,
    defaultHeightMm: 11,
    shape: 'pear',
    gemstoneId: 'gem-morganite',
    cut: 'pear',
    description: 'Tapered drop outline designed for pendants and chandelier earrings.',
  },
  {
    id: 'comp-pearl-drop',
    name: 'Lustrous Pearl Bead',
    kind: 'bead',
    category: 'all',
    defaultWidthMm: 9,
    defaultHeightMm: 9,
    shape: 'pearl',
    gemstoneId: 'gem-pearl',
    cut: 'round',
    description: 'Opaque nacre sphere suitable for strands, drops, and cuffs.',
  },
  {
    id: 'comp-prong-crown',
    name: 'Six Prong Basket',
    kind: 'setting',
    category: 'ring',
    defaultWidthMm: 10,
    defaultHeightMm: 10,
    shape: 'prong',
    settingType: 'prong',
    description: 'Open gallery claw seat maximizing side light across a center stone.',
  },
  {
    id: 'comp-bezel-collar',
    name: 'Full Bezel Collar',
    kind: 'setting',
    category: 'all',
    defaultWidthMm: 11,
    defaultHeightMm: 11,
    shape: 'bezel',
    settingType: 'bezel',
    description: 'Continuous protective rim wrapping flush around the stone girdle.',
  },
  {
    id: 'comp-halo-frame',
    name: 'Scalloped Accent Halo',
    kind: 'halo',
    category: 'all',
    defaultWidthMm: 16,
    defaultHeightMm: 16,
    shape: 'halo',
    settingType: 'halo',
    description: 'Perimeter ring of tiny melee accent stones framing a centerpiece.',
  },
  {
    id: 'comp-band-court',
    name: 'Sculpted Court Band',
    kind: 'band',
    category: 'ring',
    defaultWidthMm: 44,
    defaultHeightMm: 6,
    shape: 'band',
    description: 'Rounded interior and exterior comfort shank segment.',
  },
  {
    id: 'comp-chain-link',
    name: 'Elongated Oval Link',
    kind: 'link',
    category: 'bracelet',
    defaultWidthMm: 14,
    defaultHeightMm: 7,
    shape: 'link',
    description: 'Paperclip inspired architectural link for chains and bracelets.',
  },
  {
    id: 'comp-clasp-toggle',
    name: 'Bar Toggle Clasp',
    kind: 'clasp',
    category: 'necklace',
    defaultWidthMm: 12,
    defaultHeightMm: 12,
    shape: 'toggle',
    description: 'Decorative circular ring paired with a balanced T bar closure.',
  },
  {
    id: 'comp-charm-medallion',
    name: 'Coin Medallion Charm',
    kind: 'charm',
    category: 'necklace',
    defaultWidthMm: 14,
    defaultHeightMm: 14,
    shape: 'medallion',
    description: 'Brushed flat disc charm with recessed hairline rim and bail ring.',
  },
  {
    id: 'comp-motif-leaf',
    name: 'Botanical Marquise Motif',
    kind: 'motif',
    category: 'custom',
    defaultWidthMm: 6,
    defaultHeightMm: 14,
    shape: 'marquise-leaf',
    description: 'Tapered organic shoulder element for vintage inspired silhouettes.',
  },
  {
    id: 'comp-baguette-pair',
    name: 'Tapered Side Baguette',
    kind: 'stone',
    category: 'ring',
    defaultWidthMm: 4,
    defaultHeightMm: 7,
    shape: 'emerald',
    gemstoneId: 'gem-diamond',
    cut: 'emerald',
    description: 'Crisp linear shoulder stone balancing larger center cuts.',
  },
];

export function defaultDesignParams(): DesignParams {
  return {
    ring: {
      ringSizeUs: 6.5,
      bandWidthMm: 2.8,
      bandThicknessMm: 1.9,
      profile: 'court',
      settingType: 'prong',
      prongCount: 4,
      stoneId: 'gem-diamond',
      stoneCut: 'oval',
      stoneSizeMm: 8.5,
      accentStones: true,
      accentCount: 6,
      milgrain: false,
      engraving: 'J.C. 2026',
    },
    necklace: {
      chainStyle: 'cable',
      chainLengthIn: 18,
      chainThicknessMm: 1.8,
      claspType: 'lobster',
      pendantStoneId: 'gem-emerald',
      pendantCut: 'emerald',
      pendantSizeMm: 9,
      settingType: 'bezel',
      charmCount: 1,
      beadSpacingMm: 12,
    },
    earring: {
      style: 'drop',
      mirrorPair: true,
      dropLengthMm: 28,
      hoopDiameterMm: 16,
      wireThicknessMm: 1.4,
      backingType: 'leverback',
      stoneId: 'gem-morganite',
      stoneCut: 'pear',
      stoneSizeMm: 8,
      settingType: 'prong',
      accentDrop: true,
    },
    bracelet: {
      style: 'tennis',
      wristCircumferenceMm: 165,
      widthMm: 4.5,
      thicknessMm: 2.6,
      claspType: 'box',
      stoneId: 'gem-sapphire',
      stoneCut: 'round',
      stoneSizeMm: 4.2,
      linkPattern: 'uniform',
      charmCount: 0,
    },
  };
}

export function createSeedTemplates(): DesignRecord[] {
  const now = '2026-11-18T09:30:00.000Z';

  const makeVariant = (
    id: string,
    name: string,
    metalId: string,
    finishId: string,
    primaryStoneId: string,
    primaryCut: GemstoneCut,
    params: DesignParams,
    components: CanvasComponent[]
  ) => ({
    id,
    name,
    metalId,
    finishId,
    primaryStoneId,
    primaryCut,
    metalTintShift: 0,
    glossOverride: finishId === 'finish-high-polish' ? 0.88 : 0.56,
    highlightIntensity: 1.05,
    params,
    components,
    createdAt: now,
  });

  const ring1Params = defaultDesignParams();
  ring1Params.ring = {
    ringSizeUs: 6.5,
    bandWidthMm: 2.4,
    bandThicknessMm: 1.85,
    profile: 'cathedral',
    settingType: 'halo',
    prongCount: 4,
    stoneId: 'gem-sapphire',
    stoneCut: 'oval',
    stoneSizeMm: 9.2,
    accentStones: true,
    accentCount: 10,
    milgrain: true,
    engraving: 'Sorelle No. 04',
  };
  const ring1Comps: CanvasComponent[] = [
    { id: 'r1-band', label: 'Cathedral Shank', kind: 'band', x: 0, y: 12, width: 64, height: 10, rotation: 0, zIndex: 1, visible: true, locked: false, shape: 'band' },
    { id: 'r1-halo', label: 'Oval Halo Ring', kind: 'halo', x: 0, y: -12, width: 28, height: 34, rotation: 0, zIndex: 2, visible: true, locked: false, settingType: 'halo', shape: 'halo' },
    { id: 'r1-stone', label: 'Center Sapphire', kind: 'stone', x: 0, y: -12, width: 19, height: 25, rotation: 0, zIndex: 3, visible: true, locked: false, gemstoneId: 'gem-sapphire', cut: 'oval', shape: 'oval' },
    { id: 'r1-side-l', label: 'Side Diamond L', kind: 'stone', x: -24, y: 12, width: 6, height: 6, rotation: 0, zIndex: 4, visible: true, locked: false, gemstoneId: 'gem-diamond', cut: 'round', shape: 'round' },
    { id: 'r1-side-r', label: 'Side Diamond R', kind: 'stone', x: 24, y: 12, width: 6, height: 6, rotation: 0, zIndex: 4, visible: true, locked: false, gemstoneId: 'gem-diamond', cut: 'round', shape: 'round' },
  ];

  const ring2Params = defaultDesignParams();
  ring2Params.ring = {
    ringSizeUs: 7,
    bandWidthMm: 4.2,
    bandThicknessMm: 2.1,
    profile: 'flat',
    settingType: 'bezel',
    prongCount: 4,
    stoneId: 'gem-emerald',
    stoneCut: 'emerald',
    stoneSizeMm: 8.6,
    accentStones: false,
    accentCount: 0,
    milgrain: false,
    engraving: 'Atelier V',
  };
  const ring2Comps: CanvasComponent[] = [
    { id: 'r2-band', label: 'Flat Satin Band', kind: 'band', x: 0, y: 10, width: 68, height: 14, rotation: 0, zIndex: 1, visible: true, locked: false, shape: 'band' },
    { id: 'r2-bezel', label: 'Step Bezel Collar', kind: 'setting', x: 0, y: -10, width: 28, height: 22, rotation: 0, zIndex: 2, visible: true, locked: false, settingType: 'bezel', shape: 'bezel' },
    { id: 'r2-stone', label: 'East West Emerald', kind: 'stone', x: 0, y: -10, width: 22, height: 16, rotation: 0, zIndex: 3, visible: true, locked: false, gemstoneId: 'gem-emerald', cut: 'emerald', shape: 'emerald' },
  ];

  const neckParams = defaultDesignParams();
  neckParams.necklace = {
    chainStyle: 'cable',
    chainLengthIn: 18,
    chainThicknessMm: 1.9,
    claspType: 'toggle',
    pendantStoneId: 'gem-champagne-diamond',
    pendantCut: 'cushion',
    pendantSizeMm: 10.5,
    settingType: 'bezel',
    charmCount: 1,
    beadSpacingMm: 14,
  };
  const neckComps: CanvasComponent[] = [
    { id: 'n1-chain', label: 'Cable Chain Arc', kind: 'chain', x: 0, y: -16, width: 88, height: 42, rotation: 0, zIndex: 1, visible: true, locked: false, shape: 'chain' },
    { id: 'n1-charm', label: 'Medallion Frame', kind: 'charm', x: 0, y: 20, width: 28, height: 28, rotation: 0, zIndex: 2, visible: true, locked: false, shape: 'medallion' },
    { id: 'n1-stone', label: 'Champagne Cushion', kind: 'stone', x: 0, y: 20, width: 14, height: 14, rotation: 0, zIndex: 3, visible: true, locked: false, gemstoneId: 'gem-champagne-diamond', cut: 'cushion', shape: 'cushion' },
  ];

  const earParams = defaultDesignParams();
  earParams.earring = {
    style: 'drop',
    mirrorPair: true,
    dropLengthMm: 32,
    hoopDiameterMm: 14,
    wireThicknessMm: 1.5,
    backingType: 'leverback',
    stoneId: 'gem-morganite',
    stoneCut: 'pear',
    stoneSizeMm: 9.0,
    settingType: 'prong',
    accentDrop: true,
  };
  const earComps: CanvasComponent[] = [
    { id: 'e1-top', label: 'Pearl Stud Head', kind: 'bead', x: 0, y: -26, width: 11, height: 11, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-pearl', cut: 'round', shape: 'pearl' },
    { id: 'e1-drop', label: 'Morganite Pear Drop', kind: 'stone', x: 0, y: 12, width: 18, height: 26, rotation: 0, zIndex: 3, visible: true, locked: false, gemstoneId: 'gem-morganite', cut: 'pear', shape: 'pear' },
    { id: 'e1-link', label: 'Drop Connector', kind: 'link', x: 0, y: -9, width: 4, height: 16, rotation: 0, zIndex: 1, visible: true, locked: false, shape: 'link' },
  ];

  const bracParams = defaultDesignParams();
  bracParams.bracelet = {
    style: 'tennis',
    wristCircumferenceMm: 165,
    widthMm: 5.2,
    thicknessMm: 2.8,
    claspType: 'box',
    stoneId: 'gem-aquamarine',
    stoneCut: 'round',
    stoneSizeMm: 4.8,
    linkPattern: 'uniform',
    charmCount: 0,
  };
  const bracComps: CanvasComponent[] = [
    { id: 'b1-link', label: 'Tennis Link Row', kind: 'band', x: 0, y: 0, width: 96, height: 12, rotation: 0, zIndex: 1, visible: true, locked: false, shape: 'band' },
    { id: 'b1-s1', label: 'Aquamarine 01', kind: 'stone', x: -30, y: 0, width: 9, height: 9, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-aquamarine', cut: 'round', shape: 'round' },
    { id: 'b1-s2', label: 'Aquamarine 02', kind: 'stone', x: -15, y: 0, width: 9, height: 9, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-aquamarine', cut: 'round', shape: 'round' },
    { id: 'b1-s3', label: 'Aquamarine 03', kind: 'stone', x: 0, y: 0, width: 10, height: 10, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-aquamarine', cut: 'round', shape: 'round' },
    { id: 'b1-s4', label: 'Aquamarine 04', kind: 'stone', x: 15, y: 0, width: 9, height: 9, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-aquamarine', cut: 'round', shape: 'round' },
    { id: 'b1-s5', label: 'Aquamarine 05', kind: 'stone', x: 30, y: 0, width: 9, height: 9, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-aquamarine', cut: 'round', shape: 'round' },
  ];

  const cuffParams = defaultDesignParams();
  cuffParams.bracelet = {
    style: 'cuff',
    wristCircumferenceMm: 162,
    widthMm: 12,
    thicknessMm: 3.1,
    claspType: 'magnetic',
    stoneId: 'gem-pearl',
    stoneCut: 'round',
    stoneSizeMm: 7.5,
    linkPattern: 'alternating',
    charmCount: 2,
  };
  const cuffComps: CanvasComponent[] = [
    { id: 'c1-band', label: 'Hammered Open Cuff', kind: 'band', x: 0, y: 0, width: 88, height: 20, rotation: 0, zIndex: 1, visible: true, locked: false, shape: 'band' },
    { id: 'c1-pearl-l', label: 'Terminal Pearl L', kind: 'bead', x: -34, y: 0, width: 13, height: 13, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-pearl', cut: 'round', shape: 'pearl' },
    { id: 'c1-pearl-r', label: 'Terminal Pearl R', kind: 'bead', x: 34, y: 0, width: 13, height: 13, rotation: 0, zIndex: 2, visible: true, locked: false, gemstoneId: 'gem-pearl', cut: 'round', shape: 'pearl' },
  ];

  return [
    {
      id: 'tpl-sorelle-halo',
      projectId: null,
      userId: null,
      name: 'Sorelle Oval Halo',
      subtitle: 'Cathedral sapphire ring study',
      category: 'ring',
      isTemplate: true,
      metalId: 'metal-platinum-950',
      finishId: 'finish-high-polish',
      metalTintShift: 0,
      glossOverride: 0.9,
      highlightIntensity: 1.15,
      params: ring1Params,
      components: ring1Comps,
      variants: [
        makeVariant('v-sorelle-1', 'Platinum Sapphire', 'metal-platinum-950', 'finish-high-polish', 'gem-sapphire', 'oval', ring1Params, ring1Comps),
        makeVariant('v-sorelle-2', 'Champagne Gold Ruby', 'metal-champagne-gold', 'finish-satin-brushed', 'gem-ruby', 'oval', { ...ring1Params, ring: { ...ring1Params.ring, stoneId: 'gem-ruby' } }, ring1Comps),
      ],
      activeVariantId: 'v-sorelle-1',
      notes: 'Balanced 2.4 mm cathedral shoulders meeting an airy milgrain halo.',
      createdAt: now,
      updatedAt: '2026-12-04T14:15:00.000Z',
    },
    {
      id: 'tpl-verona-bezel',
      projectId: null,
      userId: null,
      name: 'Verona East West Bezel',
      subtitle: 'Architectural emerald band',
      category: 'ring',
      isTemplate: true,
      metalId: 'metal-18k-yellow',
      finishId: 'finish-satin-brushed',
      metalTintShift: 3,
      glossOverride: 0.58,
      highlightIntensity: 0.95,
      params: ring2Params,
      components: ring2Comps,
      variants: [
        makeVariant('v-verona-1', '18K Yellow Emerald', 'metal-18k-yellow', 'finish-satin-brushed', 'gem-emerald', 'emerald', ring2Params, ring2Comps),
      ],
      activeVariantId: 'v-verona-1',
      notes: 'Low profile protective bezel tailored for everyday wear.',
      createdAt: now,
      updatedAt: '2026-12-09T11:42:00.000Z',
    },
    {
      id: 'tpl-solstice-medallion',
      projectId: null,
      userId: null,
      name: 'Solstice Medallion Pendant',
      subtitle: 'Champagne diamond drop chain',
      category: 'necklace',
      isTemplate: true,
      metalId: 'metal-champagne-gold',
      finishId: 'finish-satin-brushed',
      metalTintShift: 2,
      glossOverride: 0.62,
      highlightIntensity: 1.0,
      params: neckParams,
      components: neckComps,
      variants: [
        makeVariant('v-solstice-1', 'Champagne Satin', 'metal-champagne-gold', 'finish-satin-brushed', 'gem-champagne-diamond', 'cushion', neckParams, neckComps),
      ],
      activeVariantId: 'v-solstice-1',
      notes: 'Centered 18 in cable chain carrying a recessed cushion diamond coin.',
      createdAt: now,
      updatedAt: '2026-12-12T16:08:00.000Z',
    },
    {
      id: 'tpl-alba-pear-drops',
      projectId: null,
      userId: null,
      name: 'Alba Pear Drop Pair',
      subtitle: 'Rose gold morganite earrings',
      category: 'earring',
      isTemplate: true,
      metalId: 'metal-18k-rose',
      finishId: 'finish-high-polish',
      metalTintShift: 4,
      glossOverride: 0.86,
      highlightIntensity: 1.08,
      params: earParams,
      components: earComps,
      variants: [
        makeVariant('v-alba-1', 'Rose Morganite', 'metal-18k-rose', 'finish-high-polish', 'gem-morganite', 'pear', earParams, earComps),
      ],
      activeVariantId: 'v-alba-1',
      notes: 'Mirrored leverback silhouette suspending blush pear drops beneath pearl studs.',
      createdAt: now,
      updatedAt: '2026-12-15T10:20:00.000Z',
    },
    {
      id: 'tpl-riviera-tennis',
      projectId: null,
      userId: null,
      name: 'Riviera Aquamarine Tennis',
      subtitle: 'Graduated channel bracelet',
      category: 'bracelet',
      isTemplate: true,
      metalId: 'metal-18k-white',
      finishId: 'finish-high-polish',
      metalTintShift: -2,
      glossOverride: 0.92,
      highlightIntensity: 1.18,
      params: bracParams,
      components: bracComps,
      variants: [
        makeVariant('v-riviera-1', 'White Gold Aquamarine', 'metal-18k-white', 'finish-high-polish', 'gem-aquamarine', 'round', bracParams, bracComps),
      ],
      activeVariantId: 'v-riviera-1',
      notes: 'Low articulated links concealing a double safety box clasp.',
      createdAt: now,
      updatedAt: '2026-12-19T13:55:00.000Z',
    },
    {
      id: 'tpl-lune-pearl-cuff',
      projectId: null,
      userId: null,
      name: 'Lune Hammered Pearl Cuff',
      subtitle: 'Open sculptural wrist cuff',
      category: 'bracelet',
      isTemplate: true,
      metalId: 'metal-14k-yellow',
      finishId: 'finish-hammered',
      metalTintShift: 2,
      glossOverride: 0.65,
      highlightIntensity: 1.02,
      params: cuffParams,
      components: cuffComps,
      variants: [
        makeVariant('v-lune-1', 'Hammered Gold Pearl', 'metal-14k-yellow', 'finish-hammered', 'gem-pearl', 'round', cuffParams, cuffComps),
      ],
      activeVariantId: 'v-lune-1',
      notes: 'Hand textured 12 mm cuff tapering smoothly into South Sea pearl terminals.',
      createdAt: now,
      updatedAt: '2026-12-21T17:10:00.000Z',
    },
  ];
}

export function ringSizeToDiameterMm(sizeUs: number): number {
  return Number((11.63 + 0.8128 * sizeUs).toFixed(2));
}

export function estimateCarats(stone: GemstoneSpec, cut: GemstoneCut, sizeMm: number): number {
  const cutFactor: Record<GemstoneCut, number> = {
    round: 0.0061,
    oval: 0.0066,
    emerald: 0.0082,
    pear: 0.0059,
    princess: 0.0085,
    cushion: 0.0074,
    marquise: 0.0054,
    heart: 0.0062,
  };
  const densityRatio = stone.densityGcm3 / 3.52;
  const raw = Math.pow(Math.max(1, sizeMm), 3) * (cutFactor[cut] || 0.0065) * densityRatio;
  return Number(Math.max(0.02, raw).toFixed(2));
}

export function computeSpecification(
  design: DesignRecord,
  materials: MetalMaterial[],
  finishes: SurfaceFinish[],
  gemstones: GemstoneSpec[],
  userId = 'local'
): SpecificationRecord {
  const metal = materials.find((m) => m.id === design.metalId) || materials[0];
  const finish = finishes.find((f) => f.id === design.finishId) || finishes[0];

  const getStone = (id?: string) => gemstones.find((g) => g.id === id) || gemstones[0];

  let metalVolumeCm3 = 0.45;
  let dimensionsSummary = '';
  const stoneBreakdown: SpecificationRecord['stoneBreakdown'] = [];

  if (design.category === 'ring') {
    const r = design.params.ring;
    const innerDiam = ringSizeToDiameterMm(r.ringSizeUs);
    const circMm = Math.PI * (innerDiam + r.bandThicknessMm);
    const profileArea = r.bandWidthMm * r.bandThicknessMm * (r.profile === 'flat' ? 0.94 : 0.82);
    metalVolumeCm3 = (circMm * profileArea + (r.settingType === 'halo' ? 140 : 65)) / 1000;
    dimensionsSummary = `US ${r.ringSizeUs} (${innerDiam} mm ID) · Band ${r.bandWidthMm.toFixed(1)} × ${r.bandThicknessMm.toFixed(1)} mm · ${r.profile} profile`;

    const primary = getStone(r.stoneId);
    stoneBreakdown.push({
      name: primary.name,
      cut: r.stoneCut,
      sizeMm: `${r.stoneSizeMm.toFixed(1)} mm`,
      count: 1,
      estimatedCarats: estimateCarats(primary, r.stoneCut, r.stoneSizeMm),
    });
    if (r.accentStones && r.accentCount > 0) {
      const melee = getStone('gem-diamond');
      const eachCt = estimateCarats(melee, 'round', 1.8);
      stoneBreakdown.push({
        name: `${melee.name} Accent`,
        cut: 'round',
        sizeMm: '1.8 mm',
        count: r.accentCount,
        estimatedCarats: Number((eachCt * r.accentCount).toFixed(2)),
      });
    }
  } else if (design.category === 'necklace') {
    const n = design.params.necklace;
    const lengthMm = Math.round(n.chainLengthIn * 25.4);
    metalVolumeCm3 = (lengthMm * Math.pow(n.chainThicknessMm * 0.55, 2) * Math.PI * 0.55 + 120) / 1000;
    dimensionsSummary = `${n.chainLengthIn} in (${lengthMm} mm) ${n.chainStyle} chain · ${n.chainThicknessMm.toFixed(1)} mm gauge · ${n.claspType} clasp`;

    const pendant = getStone(n.pendantStoneId);
    stoneBreakdown.push({
      name: pendant.name,
      cut: n.pendantCut,
      sizeMm: `${n.pendantSizeMm.toFixed(1)} mm`,
      count: Math.max(1, n.charmCount),
      estimatedCarats: Number((estimateCarats(pendant, n.pendantCut, n.pendantSizeMm) * Math.max(1, n.charmCount)).toFixed(2)),
    });
  } else if (design.category === 'earring') {
    const e = design.params.earring;
    const mult = e.mirrorPair ? 2 : 1;
    metalVolumeCm3 = ((e.style === 'hoop' ? Math.PI * e.hoopDiameterMm : e.dropLengthMm) * e.wireThicknessMm * 2.2 * mult) / 1000;
    dimensionsSummary = `${e.style} · ${e.mirrorPair ? 'Matched pair' : 'Single piece'} · ${e.style === 'hoop' ? `${e.hoopDiameterMm} mm hoop` : `${e.dropLengthMm} mm drop`} · ${e.backingType} backing`;

    const primary = getStone(e.stoneId);
    stoneBreakdown.push({
      name: primary.name,
      cut: e.stoneCut,
      sizeMm: `${e.stoneSizeMm.toFixed(1)} mm`,
      count: mult,
      estimatedCarats: Number((estimateCarats(primary, e.stoneCut, e.stoneSizeMm) * mult).toFixed(2)),
    });
  } else if (design.category === 'bracelet') {
    const b = design.params.bracelet;
    metalVolumeCm3 = (b.wristCircumferenceMm * b.widthMm * b.thicknessMm * 0.34) / 1000;
    dimensionsSummary = `${b.wristCircumferenceMm} mm circumference · ${b.widthMm.toFixed(1)} mm width · ${b.style} · ${b.claspType} clasp`;

    const stoneCount = b.style === 'tennis' ? Math.max(12, Math.round(b.wristCircumferenceMm / (b.stoneSizeMm + 1.1))) : b.style === 'cuff' ? 2 : Math.max(1, b.charmCount);
    const primary = getStone(b.stoneId);
    stoneBreakdown.push({
      name: primary.name,
      cut: b.stoneCut,
      sizeMm: `${b.stoneSizeMm.toFixed(1)} mm`,
      count: stoneCount,
      estimatedCarats: Number((estimateCarats(primary, b.stoneCut, b.stoneSizeMm) * stoneCount).toFixed(2)),
    });
  } else {
    metalVolumeCm3 = 0.65 + design.components.length * 0.08;
    dimensionsSummary = `Custom composition · ${design.components.length} arranged components`;
    design.components
      .filter((c) => c.kind === 'stone' || c.kind === 'bead')
      .forEach((c) => {
        const s = getStone(c.gemstoneId);
        const sz = Math.max(c.width, c.height) * 0.45;
        stoneBreakdown.push({
          name: c.label,
          cut: c.cut || 'round',
          sizeMm: `${sz.toFixed(1)} mm`,
          count: 1,
          estimatedCarats: estimateCarats(s, c.cut || 'round', sz),
        });
      });
  }

  const estimatedMetalGrams = Number(Math.max(0.8, metalVolumeCm3 * metal.densityGcm3).toFixed(2));
  const totalStoneCount = stoneBreakdown.reduce((acc, s) => acc + s.count, 0);
  const estimatedTotalCarats = Number(stoneBreakdown.reduce((acc, s) => acc + s.estimatedCarats, 0).toFixed(2));

  return {
    id: `spec-${design.id}`,
    designId: design.id,
    userId,
    designName: design.name,
    category: design.category,
    metalName: metal.name,
    finishName: finish.name,
    estimatedMetalGrams,
    totalStoneCount,
    estimatedTotalCarats,
    dimensionsSummary,
    stoneBreakdown,
    componentSummary: design.components.map((c) => ({
      label: c.label,
      kind: c.kind,
      dimensions: `${c.width.toFixed(1)} × ${c.height.toFixed(1)} mm`,
      notes: c.settingType ? `${c.settingType} seat` : c.cut ? `${c.cut} cut` : `Rotated ${Math.round(c.rotation)}°`,
    })),
    disclaimer:
      'Conceptual visualization estimate only. Simulated gemstone appearances, metal densities, and approximate weights are calculated from simplified geometric formulas and do not replace CAD engineering, shrinkage allowance, stone tolerance verification, or master bench inspection.',
    createdAt: new Date().toISOString(),
  };
}

export function formatLength(mm: number, unit: 'mm' | 'in'): string {
  if (unit === 'in') {
    return `${(mm / 25.4).toFixed(2)} in`;
  }
  return `${mm.toFixed(1)} mm`;
}

export function formatCategoryLabel(cat: JewelryCategory): string {
  const labels: Record<JewelryCategory, string> = {
    ring: 'Ring',
    necklace: 'Necklace',
    earring: 'Earring',
    bracelet: 'Bracelet',
    custom: 'Custom',
  };
  return labels[cat];
}
