import type {
  CanvasComponent,
  DesignRecord,
  GemstoneCut,
  GemstoneSpec,
  MetalMaterial,
  SurfaceFinish,
} from '../types/jewelry';

/** Shift hex color brightness/warmth slightly for Color & Finish Studio */
export function adjustHex(hex: string, shift: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  // Warm shift raises red slightly and cools blue slightly
  const nr = clamp(r + shift * 1.4);
  const ng = clamp(g + shift * 0.4);
  const nb = clamp(b - shift * 1.2);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

export function getGemstonePath(cut: GemstoneCut, rx: number, ry: number): string {
  switch (cut) {
    case 'emerald': {
      const cx = rx * 0.62;
      const cy = ry * 0.62;
      return `M ${-cx} ${-ry} L ${cx} ${-ry} L ${rx} ${-cy} L ${rx} ${cy} L ${cx} ${ry} L ${-cx} ${ry} L ${-rx} ${cy} L ${-rx} ${-cy} Z`;
    }
    case 'princess': {
      const c = Math.min(rx, ry) * 0.14;
      return `M ${-rx + c} ${-ry} L ${rx - c} ${-ry} L ${rx} ${-ry + c} L ${rx} ${ry - c} L ${rx - c} ${ry} L ${-rx + c} ${ry} L ${-rx} ${ry - c} L ${-rx} ${-ry + c} Z`;
    }
    case 'cushion': {
      const k = 0.88;
      return `M 0 ${-ry} C ${rx * k} ${-ry} ${rx} ${-ry * k} ${rx} 0 C ${rx} ${ry * k} ${rx * k} ${ry} 0 ${ry} C ${-rx * k} ${ry} ${-rx} ${ry * k} ${-rx} 0 C ${-rx} ${-ry * k} ${-rx * k} ${-ry} 0 ${-ry} Z`;
    }
    case 'pear': {
      return `M 0 ${-ry} C ${rx * 0.52} ${-ry * 0.25} ${rx} ${ry * 0.18} ${rx} ${ry * 0.45} C ${rx} ${ry * 0.85} ${rx * 0.52} ${ry} 0 ${ry} C ${-rx * 0.52} ${ry} ${-rx} ${ry * 0.85} ${-rx} ${ry * 0.45} C ${-rx} ${ry * 0.18} ${-rx * 0.52} ${-ry * 0.25} 0 ${-ry} Z`;
    }
    case 'marquise': {
      return `M 0 ${-ry} C ${rx * 0.92} ${-ry * 0.45} ${rx * 0.92} ${ry * 0.45} 0 ${ry} C ${-rx * 0.92} ${ry * 0.45} ${-rx * 0.92} ${-ry * 0.45} 0 ${-ry} Z`;
    }
    case 'heart': {
      return `M 0 ${ry} C ${-rx * 1.15} ${ry * 0.35} ${-rx * 1.05} ${-ry * 0.82} 0 ${-ry * 0.28} C ${rx * 1.05} ${-ry * 0.82} ${rx * 1.15} ${ry * 0.35} 0 ${ry} Z`;
    }
    case 'oval':
    case 'round':
    default: {
      return `M 0 ${-ry} A ${rx} ${ry} 0 1 0 0 ${ry} A ${rx} ${ry} 0 1 0 0 ${-ry} Z`;
    }
  }
}

export function getGemstoneTablePath(cut: GemstoneCut, rx: number, ry: number): string {
  return getGemstonePath(cut, rx * 0.58, ry * 0.58);
}

/** Escape text for safe standalone SVG export */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Build a clean standalone SVG string representing a design for gallery previews and exports */
export function buildDesignSvgString(
  design: DesignRecord,
  materials: MetalMaterial[],
  finishes: SurfaceFinish[],
  gemstones: GemstoneSpec[],
  options?: { width?: number; height?: number; backdrop?: 'ivory' | 'espresso' | 'transparent' }
): string {
  const width = options?.width ?? 640;
  const height = options?.height ?? 480;
  const backdrop = options?.backdrop ?? 'ivory';

  const metal = materials.find((m) => m.id === design.metalId) || materials[0];
  const finish = finishes.find((f) => f.id === design.finishId) || finishes[0];
  const baseHex = adjustHex(metal.hex, design.metalTintShift || 0);
  const hiHex = adjustHex(metal.highlightHex, design.metalTintShift || 0);
  const shHex = adjustHex(metal.shadowHex, design.metalTintShift || 0);
  const getStone = (id?: string) => gemstones.find((g) => g.id === id) || gemstones[0];

  const bgRect =
    backdrop === 'transparent'
      ? ''
      : `<rect width="400" height="300" fill="${backdrop === 'espresso' ? '#211B18' : '#F4EFE5'}" />`;

  const gridLines =
    backdrop === 'transparent'
      ? ''
      : `<g opacity="${backdrop === 'espresso' ? '0.07' : '0.06'}" stroke="${backdrop === 'espresso' ? '#F4EFE5' : '#302723'}" stroke-width="0.6">
          <line x1="200" y1="20" x2="200" y2="280"/>
          <line x1="40" y1="150" x2="360" y2="150"/>
          <circle cx="200" cy="150" r="88" fill="none" stroke-dasharray="3 4"/>
        </g>`;

  const parts: string[] = [];

  // Category Hero Silhouette Base
  if (design.category === 'ring') {
    const r = design.params.ring;
    const stone = getStone(r.stoneId);
    const bandThicknessPx = Math.max(8, r.bandWidthMm * 3.1);
    const innerR = 54 + (r.ringSizeUs - 6.5) * 2.1;
    const sRx = r.stoneSizeMm * (r.stoneCut === 'emerald' || r.stoneCut === 'pear' || r.stoneCut === 'marquise' ? 2.1 : 2.3);
    const sRy = r.stoneSizeMm * (r.stoneCut === 'oval' || r.stoneCut === 'pear' || r.stoneCut === 'marquise' ? 2.9 : 2.3);

    parts.push(`
      <g transform="translate(200, 162)">
        <ellipse cx="0" cy="${innerR * 0.2}" rx="${innerR + bandThicknessPx * 0.4}" ry="${innerR * 0.85}" fill="none" stroke="url(#metalGrad)" stroke-width="${bandThicknessPx}" />
