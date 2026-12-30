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
        <ellipse cx="0" cy="${innerR * 0.2}" rx="${innerR - bandThicknessPx * 0.08}" ry="${innerR * 0.85 - bandThicknessPx * 0.48}" fill="none" stroke="${shHex}" stroke-width="1.2" opacity="0.55" />
        ${r.milgrain ? `<ellipse cx="0" cy="${innerR * 0.2}" rx="${innerR + bandThicknessPx * 0.82}" ry="${innerR * 0.85 + bandThicknessPx * 0.34}" fill="none" stroke="${hiHex}" stroke-width="1" stroke-dasharray="2 3" />` : ''}
        <g transform="translate(0, ${-innerR * 0.68})">
          ${r.settingType === 'halo' ? `<path d="${getGemstonePath(r.stoneCut, sRx + 8, sRy + 8)}" fill="${hiHex}" stroke="${shHex}" stroke-width="1.2"/>` : ''}
          ${r.settingType === 'bezel' ? `<path d="${getGemstonePath(r.stoneCut, sRx + 4.5, sRy + 4.5)}" fill="url(#metalGrad)" stroke="${shHex}" stroke-width="1.4"/>` : ''}
          <path d="${getGemstonePath(r.stoneCut, sRx, sRy)}" fill="${stone.colorHex}" stroke="${stone.deepHex}" stroke-width="1.3" opacity="${stone.opacity}"/>
          <path d="${getGemstoneTablePath(r.stoneCut, sRx, sRy)}" fill="${stone.accentHex}" opacity="0.48"/>
          <path d="M ${-sRx * 0.5} ${-sRy * 0.35} L ${-sRx * 0.15} ${-sRy * 0.58} L 0 ${-sRy * 0.2}" fill="#FFFFFF" opacity="0.55"/>
          ${r.settingType === 'prong' || r.settingType === 'halo'
            ? Array.from({ length: r.prongCount })
                .map((_, i) => {
                  const ang = (i / r.prongCount) * Math.PI * 2 + Math.PI / r.prongCount;
                  const px = Math.cos(ang) * (sRx + 1);
                  const py = Math.sin(ang) * (sRy + 1);
                  return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.8" fill="url(#metalGrad)" stroke="${shHex}" stroke-width="0.9"/>`;
                })
                .join('')
            : ''}
        </g>
      </g>
    `);
  } else if (design.category === 'necklace') {
    const n = design.params.necklace;
    const stone = getStone(n.pendantStoneId);
    const sR = Math.max(12, n.pendantSizeMm * 1.9);
    const sRy = n.pendantCut === 'pear' || n.pendantCut === 'oval' || n.pendantCut === 'marquise' ? sR * 1.28 : sR;
    parts.push(`
      <g transform="translate(200, 145)">
        <path d="M -98 -88 C -86 12, -30 46, 0 46 C 30 46, 86 12, 98 -88" fill="none" stroke="url(#metalGrad)" stroke-width="${Math.max(2.4, n.chainThicknessMm * 1.8)}" stroke-linecap="round" stroke-dasharray="${n.chainStyle === 'cable' ? '8 3' : n.chainStyle === 'pearl' ? '1 9' : 'none'}"/>
        <circle cx="0" cy="48" r="4.5" fill="none" stroke="url(#metalGrad)" stroke-width="2.2"/>
        <g transform="translate(0, 74)">
          <circle cx="0" cy="0" r="${sR + 10}" fill="none" stroke="url(#metalGrad)" stroke-width="3.5"/>
          <path d="${getGemstonePath(n.pendantCut, sR, sRy)}" fill="${stone.colorHex}" stroke="${stone.deepHex}" stroke-width="1.3"/>
          <path d="${getGemstoneTablePath(n.pendantCut, sR, sRy)}" fill="${stone.accentHex}" opacity="0.46"/>
        </g>
      </g>
    `);
  } else if (design.category === 'earring') {
    const e = design.params.earring;
    const stone = getStone(e.stoneId);
    const sRx = Math.max(9, e.stoneSizeMm * 1.65);
    const sRy = e.stoneCut === 'pear' || e.stoneCut === 'oval' || e.stoneCut === 'marquise' ? sRx * 1.38 : sRx;
    const drawSingle = (tx: number) => `
      <g transform="translate(${tx}, 148)">
        <circle cx="0" cy="-42" r="7" fill="url(#metalGrad)" stroke="${shHex}" stroke-width="1"/>
        ${e.style === 'hoop' || e.style === 'huggie'
          ? `<circle cx="0" cy="-6" r="${Math.min(44, e.hoopDiameterMm * 1.8)}" fill="none" stroke="url(#metalGrad)" stroke-width="${Math.max(4, e.wireThicknessMm * 3)}"/>`
          : `<line x1="0" y1="-35" x2="0" y2="-6" stroke="url(#metalGrad)" stroke-width="2.6"/>
             <path d="${getGemstonePath(e.stoneCut, sRx + 3, sRy + 3)}" fill="url(#metalGrad)" stroke="${shHex}" stroke-width="1"/>
             <path d="${getGemstonePath(e.stoneCut, sRx, sRy)}" fill="${stone.colorHex}" stroke="${stone.deepHex}" stroke-width="1.2"/>
             <path d="${getGemstoneTablePath(e.stoneCut, sRx, sRy)}" fill="${stone.accentHex}" opacity="0.46"/>`}
      </g>`;
    parts.push(e.mirrorPair ? `${drawSingle(148)}${drawSingle(252)}` : drawSingle(200));
  } else if (design.category === 'bracelet') {
    const b = design.params.bracelet;
    const stone = getStone(b.stoneId);
    const count = b.style === 'cuff' ? 2 : b.style === 'tennis' ? 9 : 7;
    const rx = 96;
    const ry = 54;
    const stonesSvg = Array.from({ length: count })
      .map((_, i) => {
        const ang = b.style === 'cuff' ? (i === 0 ? Math.PI * 0.28 : Math.PI * 0.72) : (i / count) * Math.PI * 2;
        const px = Math.cos(ang) * rx;
        const py = Math.sin(ang) * ry;
        return `<g transform="translate(${px.toFixed(1)}, ${py.toFixed(1)})">
          <circle r="7.5" fill="url(#metalGrad)" stroke="${shHex}" stroke-width="0.9"/>
          <circle r="5.5" fill="${stone.colorHex}" stroke="${stone.deepHex}" stroke-width="0.8"/>
          <circle cx="-1.5" cy="-1.5" r="1.8" fill="${stone.accentHex}" opacity="0.7"/>
        </g>`;
      })
      .join('');
    parts.push(`
      <g transform="translate(200, 152)">
        ${b.style === 'cuff'
          ? `<path d="M 58 38 A 96 54 0 1 1 -58 38" fill="none" stroke="url(#metalGrad)" stroke-width="${Math.max(10, b.widthMm * 1.3)}" stroke-linecap="round"/>`
          : `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="url(#metalGrad)" stroke-width="${Math.max(7, b.widthMm * 1.2)}"/>`}
        ${stonesSvg}
      </g>
    `);
  } else {
    // Custom component rendering directly
    const sorted = [...design.components].filter((c) => c.visible).sort((a, b) => a.zIndex - b.zIndex);
    sorted.forEach((c: CanvasComponent) => {
      const cx = 200 + c.x * 1.5;
      const cy = 150 + c.y * 1.3;
      const rx = c.width * 1.2;
      const ry = c.height * 1.2;
      if (c.kind === 'stone' || c.kind === 'bead') {
        const s = getStone(c.gemstoneId);
        parts.push(`<g transform="translate(${cx}, ${cy}) rotate(${c.rotation})">
          <path d="${getGemstonePath(c.cut || 'round', rx, ry)}" fill="${s.colorHex}" stroke="${s.deepHex}" stroke-width="1.2"/>
          <path d="${getGemstoneTablePath(c.cut || 'round', rx, ry)}" fill="${s.accentHex}" opacity="0.5"/>
        </g>`);
      } else {
        parts.push(`<g transform="translate(${cx}, ${cy}) rotate(${c.rotation})">
          <rect x="${-rx}" y="${-ry}" width="${rx * 2}" height="${ry * 2}" rx="${Math.min(rx, ry)}" fill="url(#metalGrad)" stroke="${shHex}" stroke-width="1.2"/>
        </g>`);
      }
    });
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="${width}" height="${height}" role="img" aria-label="${escapeXml(design.name)} conceptual jewelry preview">
    <defs>
      <linearGradient id="metalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${hiHex}"/>
        <stop offset="48%" stop-color="${baseHex}"/>
        <stop offset="100%" stop-color="${shHex}"/>
      </linearGradient>
    </defs>
    ${bgRect}
    ${gridLines}
    ${parts.join('\n')}
    <text x="16" y="284" fill="${backdrop === 'espresso' ? '#C9C1B7' : '#73655D'}" font-family="Manrope, sans-serif" font-size="9">${escapeXml(metal.name)} · ${escapeXml(finish.name)}</text>
  </svg>`;
}
