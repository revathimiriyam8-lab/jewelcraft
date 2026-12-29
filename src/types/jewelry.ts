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
