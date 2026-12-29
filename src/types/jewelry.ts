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
