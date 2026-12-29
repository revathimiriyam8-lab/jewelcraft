export type JewelryCategory = 'ring' | 'necklace' | 'earring' | 'bracelet' | 'custom';

export type GemstoneCut =
  | 'round'
  | 'oval'
  | 'emerald'
  | 'pear'
  | 'princess'
  | 'cushion'
  | 'marquise'
  | 'heart';

export type SettingType =
  | 'prong'
  | 'bezel'
  | 'pave'
  | 'channel'
  | 'halo'
  | 'tension';

export type BandProfile =
  | 'court'
  | 'flat'
  | 'knife'
  | 'dshape'
  | 'cathedral'
  | 'split';

export type ChainStyle =
  | 'cable'
  | 'curb'
  | 'box'
  | 'figaro'
  | 'snake'
  | 'pearl';

export type EarringStyle =
  | 'stud'
  | 'hoop'
  | 'drop'
  | 'chandelier'
  | 'huggie';

export type BraceletStyle =
  | 'tennis'
  | 'bangle'
  | 'link'
  | 'beaded'
  | 'cuff';

export type ClaspType = 'box' | 'lobster' | 'toggle' | 'magnetic' | 'butterfly' | 'leverback' | 'hook';

export type ComponentKind =
  | 'stone'
  | 'setting'
  | 'band'
  | 'chain'
  | 'link'
  | 'bead'
  | 'charm'
  | 'clasp'
  | 'halo'
  | 'motif';

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: 'designer' | 'atelier';
  bio: string;
  preferredUnit: 'mm' | 'in';
  studioTheme: 'light' | 'dark';
  defaultMetalId: string;
  defaultFinishId: string;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  userId: string;
  name: string;
  description: string;
  category: JewelryCategory;
  status: 'Active' | 'Concept' | 'Archived';
  createdAt: string;
  updatedAt: string;
}

export interface MetalMaterial {
  id: string;
  name: string;
  karat: string;
  family: 'gold' | 'silver' | 'platinum';
  hex: string;
  highlightHex: string;
  shadowHex: string;
  metalness: number;
  roughness: number;
  densityGcm3: number;
  description: string;
}

export interface SurfaceFinish {
  id: string;
  name: string;
  roughnessDelta: number;
  anisotropy: number;
  bumpPattern: 'smooth' | 'brushed' | 'matte' | 'hammered' | 'engraved' | 'oxidized';
  description: string;
}

export interface GemstoneSpec {
  id: string;
  name: string;
  family: string;
  colorHex: string;
  accentHex: string;
  deepHex: string;
  opacity: number;
  ior: number;
  mohs: number;
  densityGcm3: number;
  defaultCut: GemstoneCut;
  description: string;
}

export interface LibraryComponent {
  id: string;
  name: string;
  kind: ComponentKind;
  category: JewelryCategory | 'all';
  defaultWidthMm: number;
  defaultHeightMm: number;
  shape: string;
  description: string;
  gemstoneId?: string;
  cut?: GemstoneCut;
  settingType?: SettingType;
}

export interface CanvasComponent {
  id: string;
  label: string;
  kind: ComponentKind;
  x: number; // Logical mm-centered canvas coordinate (-100 to 100)
  y: number;
  width: number; // mm scaled on canvas
  height: number;
  rotation: number; // degrees
  zIndex: number;
  visible: boolean;
  locked: boolean;
  groupId?: string | null;
  gemstoneId?: string;
  cut?: GemstoneCut;
  metalId?: string;
  settingType?: SettingType;
  prongCount?: 4 | 6 | 8;
  shape?: string;
  opacity?: number;
  customColor?: string;
}

export interface RingParams {
  ringSizeUs: number; // 4 - 12
  bandWidthMm: number; // 1.5 - 10
  bandThicknessMm: number; // 1.2 - 3.5
  profile: BandProfile;
  settingType: SettingType;
  prongCount: 4 | 6 | 8;
  stoneId: string;
  stoneCut: GemstoneCut;
  stoneSizeMm: number; // 3 - 14
  accentStones: boolean;
  accentCount: number;
  milgrain: boolean;
  engraving: string;
}

export interface NecklaceParams {
  chainStyle: ChainStyle;
  chainLengthIn: number; // 14 - 30
  chainThicknessMm: number; // 1 - 6
  claspType: ClaspType;
  pendantStoneId: string;
  pendantCut: GemstoneCut;
  pendantSizeMm: number;
  settingType: SettingType;
  charmCount: number;
  beadSpacingMm: number;
}

export interface EarringParams {
  style: EarringStyle;
  mirrorPair: boolean;
  dropLengthMm: number;
  hoopDiameterMm: number;
  wireThicknessMm: number;
  backingType: ClaspType;
  stoneId: string;
  stoneCut: GemstoneCut;
  stoneSizeMm: number;
  settingType: SettingType;
  accentDrop: boolean;
}

export interface BraceletParams {
  style: BraceletStyle;
  wristCircumferenceMm: number; // 140 - 210
  widthMm: number; // 2 - 18
  thicknessMm: number;
  claspType: ClaspType;
  stoneId: string;
  stoneCut: GemstoneCut;
  stoneSizeMm: number;
  linkPattern: 'uniform' | 'alternating' | 'graduated';
  charmCount: number;
}

export interface DesignParams {
  ring: RingParams;
  necklace: NecklaceParams;
  earring: EarringParams;
  bracelet: BraceletParams;
}

export interface DesignVariant {
  id: string;
  name: string;
  metalId: string;
  finishId: string;
  primaryStoneId: string;
  primaryCut: GemstoneCut;
  metalTintShift: number; // -20 to 20 warmth
  glossOverride: number; // 0 to 1
  highlightIntensity: number; // 0.4 to 1.6
  params: DesignParams;
  components: CanvasComponent[];
  createdAt: string;
}

export interface DesignRecord {
  id: string;
  projectId: string | null;
  userId: string | null;
  name: string;
  subtitle: string;
  category: JewelryCategory;
  isTemplate: boolean;
  metalId: string;
  finishId: string;
  metalTintShift: number;
  glossOverride: number;
  highlightIntensity: number;
  params: DesignParams;
  components: CanvasComponent[];
  variants: DesignVariant[];
  activeVariantId: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SpecificationRecord {
  id: string;
  designId: string;
  userId: string;
  designName: string;
  category: JewelryCategory;
  metalName: string;
  finishName: string;
  estimatedMetalGrams: number;
  totalStoneCount: number;
  estimatedTotalCarats: number;
  dimensionsSummary: string;
  stoneBreakdown: Array<{
    name: string;
    cut: string;
    sizeMm: string;
    count: number;
    estimatedCarats: number;
  }>;
  componentSummary: Array<{
    label: string;
    kind: string;
    dimensions: string;
    notes: string;
  }>;
  disclaimer: string;
  createdAt: string;
}

export interface StudioSettings {
  userId: string;
  preferredUnit: 'mm' | 'in';
  gridSnap: boolean;
  gridSizeMm: number;
  showDimensionsOverlay: boolean;
  autosaveSeconds: number;
  defaultBackdrop: 'ivory' | 'espresso' | 'transparent';
  updatedAt: string;
}

export interface DesignPreset {
  id: string;
  name: string;
  metalId: string;
  finishId: string;
  glossOverride: number;
  highlightIntensity: number;
  metalTintShift: number;
  note: string;
}

export interface CatalogBundle {
  materials: MetalMaterial[];
  finishes: SurfaceFinish[];
  gemstones: GemstoneSpec[];
  components: LibraryComponent[];
  presets: DesignPreset[];
}

export type StudioView =
  | 'dashboard'
  | 'workspace'
  | 'projects'
  | 'gallery'
  | 'gemstones'
  | 'materials'
  | 'settings-designer'
  | 'components'
  | 'specs'
  | 'export'
  | 'profile';
