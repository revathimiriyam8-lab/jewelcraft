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
              cy={innerR * 0.2}
              rx={innerR + bandW * 0.4}
              ry={innerR * 0.85}
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={bandW}
            />
            <ellipse
              cx="0"
              cy={innerR * 0.2}
              rx={innerR - bandW * 0.08}
              ry={innerR * 0.85 - bandW * 0.46}
              fill="none"
              stroke={shHex}
              strokeWidth="1.2"
              opacity="0.5"
            />
            {r.milgrain && (
              <ellipse
                cx="0"
                cy={innerR * 0.2}
                rx={innerR + bandW * 0.85}
                ry={innerR * 0.85 + bandW * 0.34}
                fill="none"
                stroke={hiHex}
                strokeWidth="1.1"
                strokeDasharray="2 3"
              />
            )}
            {r.accentStones && r.accentCount > 0 && (
              <>
                {Array.from({ length: Math.min(6, Math.ceil(r.accentCount / 2)) }).map((_, idx) => {
                  const ang = -Math.PI / 2 - 0.52 - idx * 0.16;
                  const ax = Math.cos(ang) * (innerR + bandW * 0.4);
                  const ay = innerR * 0.2 + Math.sin(ang) * (innerR * 0.85);
                  const axR = Math.cos(Math.PI - ang) * (innerR + bandW * 0.4);
                  return (
                    <g key={idx}>
                      <circle cx={ax} cy={ay} r={Math.max(2, bandW * 0.22)} fill="#F2F5F7" stroke={shHex} strokeWidth="0.7" />
                      <circle cx={axR} cy={ay} r={Math.max(2, bandW * 0.22)} fill="#F2F5F7" stroke={shHex} strokeWidth="0.7" />
                    </g>
                  );
                })}
              </>
            )}
            <g transform={`translate(0, ${-innerR * 0.68})`}>
              {r.settingType === 'halo' && (
                <path
                  d={getGemstonePath(r.stoneCut, sRx + 8, sRy + 8)}
                  fill={hiHex}
                  stroke={shHex}
                  strokeWidth="1.2"
                />
              )}
              {r.settingType === 'bezel' && (
                <path
                  d={getGemstonePath(r.stoneCut, sRx + 5, sRy + 5)}
                  fill={`url(#${gradId})`}
                  stroke={shHex}
                  strokeWidth="1.3"
                />
              )}
              <path
                d={getGemstonePath(r.stoneCut, sRx, sRy)}
                fill={stone.colorHex}
                stroke={stone.deepHex}
                strokeWidth="1.2"
                opacity={stone.opacity}
              />
              <path d={getGemstoneTablePath(r.stoneCut, sRx, sRy)} fill={stone.accentHex} opacity="0.5" />
              <path
                d={`M ${-sRx * 0.48} ${-sRy * 0.34} L ${-sRx * 0.14} ${-sRy * 0.56} L ${sRx * 0.04} ${-sRy * 0.18}`}
                fill="#FFFFFF"
                opacity="0.58"
              />
              {(r.settingType === 'prong' || r.settingType === 'halo') &&
                Array.from({ length: r.prongCount }).map((_, i) => {
                  const ang = (i / r.prongCount) * Math.PI * 2 + Math.PI / r.prongCount;
                  return (
                    <circle
                      key={i}
                      cx={Math.cos(ang) * (sRx + 1.2)}
                      cy={Math.sin(ang) * (sRy + 1.2)}
                      r="3"
                      fill={`url(#${gradId})`}
                      stroke={shHex}
                      strokeWidth="0.9"
                    />
                  );
                })}
            </g>
          </g>
        );
      })()}

      {design.category === 'necklace' && (() => {
        const n = design.params.necklace;
        const stone = getStone(n.pendantStoneId);
        const sR = Math.max(12, n.pendantSizeMm * 1.9);
        const sRy = n.pendantCut === 'pear' || n.pendantCut === 'oval' || n.pendantCut === 'marquise' ? sR * 1.3 : sR;
        return (
          <g transform="translate(200, 146)">
            <path
              d="M -104 -86 C -92 14, -32 46, 0 46 C 32 46, 92 14, 104 -86"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth={Math.max(2.6, n.chainThicknessMm * 1.8)}
              strokeLinecap="round"
              strokeDasharray={n.chainStyle === 'cable' ? '8 3' : n.chainStyle === 'pearl' ? '1 9' : 'none'}
            />
            <circle cx="0" cy="48" r="5" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.4" />
            <g transform="translate(0, 74)">
              <circle cx="0" cy="0" r={sR + 10} fill="none" stroke={`url(#${gradId})`} strokeWidth="3.6" />
              <path d={getGemstonePath(n.pendantCut, sR, sRy)} fill={stone.colorHex} stroke={stone.deepHex} strokeWidth="1.2" opacity={stone.opacity} />
              <path d={getGemstoneTablePath(n.pendantCut, sR, sRy)} fill={stone.accentHex} opacity="0.48" />
            </g>
          </g>
        );
      })()}

      {design.category === 'earring' && (() => {
        const e = design.params.earring;
        const stone = getStone(e.stoneId);
        const sRx = Math.max(9, e.stoneSizeMm * 1.65);
        const sRy = e.stoneCut === 'pear' || e.stoneCut === 'oval' || e.stoneCut === 'marquise' ? sRx * 1.38 : sRx;
        const drawOne = (tx: number) => (
          <g key={tx} transform={`translate(${tx}, 148)`}>
            <circle cx="0" cy="-42" r="7" fill={`url(#${gradId})`} stroke={shHex} strokeWidth="1" />
            {e.style === 'hoop' || e.style === 'huggie' ? (
              <circle
                cx="0"
                cy="-6"
                r={Math.min(44, e.hoopDiameterMm * 1.85)}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={Math.max(4, e.wireThicknessMm * 3)}
              />
            ) : (
              <>
                <line x1="0" y1="-35" x2="0" y2="-4" stroke={`url(#${gradId})`} strokeWidth="2.8" />
                <path d={getGemstonePath(e.stoneCut, sRx + 3.5, sRy + 3.5)} fill={`url(#${gradId})`} stroke={shHex} strokeWidth="1" />
                <path d={getGemstonePath(e.stoneCut, sRx, sRy)} fill={stone.colorHex} stroke={stone.deepHex} strokeWidth="1.2" opacity={stone.opacity} />
                <path d={getGemstoneTablePath(e.stoneCut, sRx, sRy)} fill={stone.accentHex} opacity="0.48" />
              </>
            )}
          </g>
        );
        return e.mirrorPair ? [drawOne(148), drawOne(252)] : drawOne(200);
      })()}

      {design.category === 'bracelet' && (() => {
        const b = design.params.bracelet;
        const stone = getStone(b.stoneId);
        const count = b.style === 'cuff' ? 2 : b.style === 'tennis' ? 9 : 7;
        const rx = 96;
        const ry = 54;
        return (
          <g transform="translate(200, 152)">
            {b.style === 'cuff' ? (
              <path
                d="M 58 38 A 96 54 0 1 1 -58 38"
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={Math.max(10, b.widthMm * 1.3)}
                strokeLinecap="round"
              />
            ) : (
              <ellipse
                cx="0"
                cy="0"
                rx={rx}
                ry={ry}
                fill="none"
                stroke={`url(#${gradId})`}
                strokeWidth={Math.max(7, b.widthMm * 1.25)}
              />
            )}
            {Array.from({ length: count }).map((_, i) => {
              const ang = b.style === 'cuff' ? (i === 0 ? Math.PI * 0.28 : Math.PI * 0.72) : (i / count) * Math.PI * 2;
              const px = Math.cos(ang) * rx;
              const py = Math.sin(ang) * ry;
              return (
                <g key={i} transform={`translate(${px}, ${py})`}>
                  <circle r="7.5" fill={`url(#${gradId})`} stroke={shHex} strokeWidth="0.9" />
                  <circle r="5.5" fill={stone.colorHex} stroke={stone.deepHex} strokeWidth="0.8" />
                  <circle cx="-1.5" cy="-1.5" r="1.8" fill={stone.accentHex} opacity="0.7" />
                </g>
              );
            })}
          </g>
        );
      })()}

      {design.category === 'custom' && (
        <g>
          {[...design.components]
            .filter((c) => c.visible)
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((c) => {
              const cx = 200 + c.x * 1.5;
              const cy = 150 + c.y * 1.3;
              const rx = Math.max(4, c.width * 1.15);
              const ry = Math.max(4, c.height * 1.15);
              if (c.kind === 'stone' || c.kind === 'bead') {
                const s = getStone(c.gemstoneId);
                return (
                  <g key={c.id} transform={`translate(${cx}, ${cy}) rotate(${c.rotation})`}>
                    <path d={getGemstonePath(c.cut || 'round', rx, ry)} fill={s.colorHex} stroke={s.deepHex} strokeWidth="1.2" opacity={s.opacity} />
                    <path d={getGemstoneTablePath(c.cut || 'round', rx, ry)} fill={s.accentHex} opacity="0.5" />
                  </g>
                );
              }
              return (
                <g key={c.id} transform={`translate(${cx}, ${cy}) rotate(${c.rotation})`}>
                  <rect
                    x={-rx}
                    y={-ry}
                    width={rx * 2}
                    height={ry * 2}
                    rx={Math.min(rx, ry)}
                    fill={`url(#${gradId})`}
                    stroke={shHex}
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}
        </g>
      )}

      {showCaption && (
        <text x="16" y="284" fill={captionFill} fontFamily="Manrope, sans-serif" fontSize="10">
          {metal.name} · {finish.name}
        </text>
      )}
    </svg>
  );
};
