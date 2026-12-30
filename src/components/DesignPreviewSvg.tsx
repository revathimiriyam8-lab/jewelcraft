import React, { useId } from 'react';
import type { DesignRecord, GemstoneSpec, MetalMaterial, SurfaceFinish } from '../types/jewelry';
import { adjustHex, getGemstonePath, getGemstoneTablePath } from '../lib/geometry';

interface DesignPreviewSvgProps {
  design: DesignRecord;
  materials: MetalMaterial[];
  finishes: SurfaceFinish[];
  gemstones: GemstoneSpec[];
  backdrop?: 'ivory' | 'espresso' | 'transparent' | 'auto';
  className?: string;
  showCaption?: boolean;
}

export const DesignPreviewSvg: React.FC<DesignPreviewSvgProps> = ({
  design,
  materials,
  finishes,
  gemstones,
  backdrop = 'auto',
  className = '',
  showCaption = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `jc-metal-${uid}`;
  const metal = materials.find((m) => m.id === design.metalId) || materials[0];
  const finish = finishes.find((f) => f.id === design.finishId) || finishes[0];
  const getStone = (id?: string) => gemstones.find((g) => g.id === id) || gemstones[0];

  const baseHex = adjustHex(metal.hex, design.metalTintShift || 0);
  const hiHex = adjustHex(metal.highlightHex, design.metalTintShift || 0);
  const shHex = adjustHex(metal.shadowHex, design.metalTintShift || 0);

  const bgFill =
    backdrop === 'transparent'
      ? 'transparent'
      : backdrop === 'espresso'
        ? '#211B18'
        : backdrop === 'ivory'
          ? '#EFE8DA'
          : 'var(--canvas-board)';

  const guideStroke = backdrop === 'espresso' ? 'rgba(244,239,229,0.08)' : 'var(--canvas-grid-major)';
  const captionFill = backdrop === 'espresso' ? '#C9C1B7' : 'var(--text-tertiary)';

  return (
    <svg
      viewBox="0 0 400 300"
      className={`w-full h-full block ${className}`}
      role="img"
      aria-label={`${design.name} preview`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={hiHex} />
          <stop offset="48%" stopColor={baseHex} />
          <stop offset="100%" stopColor={shHex} />
        </linearGradient>
      </defs>

      {bgFill !== 'transparent' && <rect width="400" height="300" fill={bgFill} />}

      <g stroke={guideStroke} strokeWidth="0.6" opacity="0.55">
        <line x1="200" y1="24" x2="200" y2="276" />
        <line x1="48" y1="150" x2="352" y2="150" />
        <circle cx="200" cy="150" r="88" fill="none" strokeDasharray="3 5" />
      </g>

      {design.category === 'ring' && (() => {
        const r = design.params.ring;
        const stone = getStone(r.stoneId);
        const bandW = Math.max(8, r.bandWidthMm * 3.1);
        const innerR = 54 + (r.ringSizeUs - 6.5) * 2.1;
        const sRx = r.stoneSizeMm * (r.stoneCut === 'emerald' || r.stoneCut === 'pear' || r.stoneCut === 'marquise' ? 2.1 : 2.35);
        const sRy = r.stoneSizeMm * (r.stoneCut === 'oval' || r.stoneCut === 'pear' || r.stoneCut === 'marquise' ? 2.95 : 2.35);

        return (
          <g transform="translate(200, 162)">
            <ellipse
              cx="0"
