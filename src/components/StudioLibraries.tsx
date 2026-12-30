import React, { useMemo, useState } from 'react';
import { MagnifyingGlass, Plus } from '@phosphor-icons/react';
import type {
  CatalogBundle,
  DesignRecord,
  GemstoneCut,
  LibraryComponent,
  SettingType,
} from '../types/jewelry';
import { estimateCarats } from '../lib/catalog';
import { adjustHex, getGemstonePath, getGemstoneTablePath } from '../lib/geometry';
import { Button } from './ui/Button';

interface GemstoneLibraryProps {
  catalog: CatalogBundle;
  activeDesign: DesignRecord | null;
  onApplyGemstone: (gemId: string, cut: GemstoneCut) => void;
}

export const GemstoneLibraryView: React.FC<GemstoneLibraryProps> = ({
  catalog,
  activeDesign,
  onApplyGemstone,
}) => {
  const [familyFilter, setFamilyFilter] = useState('all');
  const [selectedCut, setSelectedCut] = useState<GemstoneCut>('oval');
  const [calcSizeMm, setCalcSizeMm] = useState(8);

  const families = useMemo(
    () => ['all', ...Array.from(new Set(catalog.gemstones.map((g) => g.family)))],
    [catalog.gemstones]
  );

  const filtered = catalog.gemstones.filter(
    (g) => familyFilter === 'all' || g.family === familyFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="heading-4 text-[var(--text-primary)]">Gemstone library</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Explore simulated gemstone colors, refractive hints, and approximate carat estimates by millimeter size.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] px-4 py-3">
          <div>
            <label className="block caption-5 text-[var(--text-tertiary)] mb-1">Preview cut</label>
            <select
              value={selectedCut}
              onChange={(e) => setSelectedCut(e.target.value as GemstoneCut)}
              className="caption-4 py-1 px-2 rounded-md bg-[var(--surface-canvas)] border border-[var(--border-primary)] text-[var(--text-primary)] capitalize cursor-pointer"
            >
              {(['round', 'oval', 'emerald', 'pear', 'princess', 'cushion', 'marquise', 'heart'] as GemstoneCut[]).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block caption-5 text-[var(--text-tertiary)] mb-1 tabular-nums">
              Diameter: {calcSizeMm} mm
            </label>
            <input
              type="range"
              min={3}
              max={15}
              step={0.5}
              value={calcSizeMm}
              onChange={(e) => setCalcSizeMm(Number(e.target.value))}
              className="w-28 accent-[var(--action-primary)] cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--surface-secondary)] w-fit">
        {families.map((fam) => (
          <button
            key={fam}
            type="button"
            onClick={() => setFamilyFilter(fam)}
            className={`px-3 py-1.5 rounded-md caption-4 capitalize cursor-pointer transition-colors duration-300 ${
              familyFilter === fam
                ? 'bg-[var(--surface-primary)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {fam}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map((gem) => {
          const estCt = estimateCarats(gem, selectedCut, calcSizeMm);
          return (
            <article
              key={gem.id}
              className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-board)] flex items-center justify-center shrink-0">
                  <svg viewBox="-36 -36 72 72" className="w-16 h-16" aria-hidden="true">
                    <path
                      d={getGemstonePath(selectedCut, 20, selectedCut === 'round' || selectedCut === 'princess' ? 20 : 26)}
                      fill={gem.colorHex}
                      stroke={gem.deepHex}
                      strokeWidth="1.5"
                      opacity={gem.opacity}
                    />
                    <path
                      d={getGemstoneTablePath(selectedCut, 20, selectedCut === 'round' || selectedCut === 'princess' ? 20 : 26)}
                      fill={gem.accentHex}
                      opacity="0.52"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h2 className="title-2 text-[var(--text-primary)]">{gem.name}</h2>
                  <p className="caption-5 text-[var(--text-tertiary)] mt-0.5 tabular-nums">
                    {gem.family} · Mohs {gem.mohs} · IOR {gem.ior}
                  </p>
                  <p className="caption-2 text-[var(--text-secondary)] mt-2">{gem.description}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                <span className="caption-4 text-[var(--text-secondary)] tabular-nums">
                  Est. {estCt} ct ({calcSizeMm} mm)
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!activeDesign}
                  onClick={() => onApplyGemstone(gem.id, selectedCut)}
                >
                  Apply to design
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

interface MaterialStudioProps {
  catalog: CatalogBundle;
  activeDesign: DesignRecord | null;
  onApplyMaterial: (patch: Partial<DesignRecord>) => void;
}

export const MaterialStudioView: React.FC<MaterialStudioProps> = ({
  catalog,
  activeDesign,
  onApplyMaterial,
}) => {
  const [metalId, setMetalId] = useState(activeDesign?.metalId || catalog.materials[0].id);
  const [finishId, setFinishId] = useState(activeDesign?.finishId || catalog.finishes[0].id);
  const [tintShift, setTintShift] = useState(activeDesign?.metalTintShift || 0);
  const [gloss, setGloss] = useState(activeDesign?.glossOverride ?? 0.8);
  const [highlight, setHighlight] = useState(activeDesign?.highlightIntensity ?? 1.05);

  const metal = catalog.materials.find((m) => m.id === metalId) || catalog.materials[0];
  const finish = catalog.finishes.find((f) => f.id === finishId) || catalog.finishes[0];
  const baseHex = adjustHex(metal.hex, tintShift);
  const hiHex = adjustHex(metal.highlightHex, tintShift);
  const shHex = adjustHex(metal.shadowHex, tintShift);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-4 text-[var(--text-primary)]">Material and finish studio</h1>
        <p className="body-6 text-[var(--text-secondary)] mt-1">
          Tune precious metal alloys, surface brushing, warmth shifts, and specular highlight intensity before applying to your active concept.
        </p>
      </div>

      {/* Interactive Live Swatch Bench */}
      <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-board)] p-6 flex flex-col items-center justify-center min-h-[240px]">
            <svg viewBox="0 0 220 160" className="w-full max-w-[260px]" aria-label={`${metal.name} ${finish.name} sample`}>
              <defs>
                <linearGradient id="studio-swatch" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={hiHex} />
                  <stop offset="45%" stopColor={baseHex} />
                  <stop offset="100%" stopColor={shHex} />
                </linearGradient>
              </defs>
              <rect x="20" y="24" width="180" height="112" rx="18" fill="url(#studio-swatch)" stroke={shHex} strokeWidth="1.2" />
              <rect x="46" y="54" width="128" height="14" rx="7" fill="#FFFFFF" opacity={Math.min(0.55, (gloss * highlight) * 0.34)} />
              {finish.bumpPattern === 'brushed' && (
                <g stroke="#FFFFFF" opacity="0.16" strokeWidth="0.7">
                  {Array.from({ length: 18 }).map((_, i) => (
                    <line key={i} x1="28" y1={32 + i * 5.5} x2="192" y2={32 + i * 5.5} />
                  ))}
                </g>
              )}
              {finish.bumpPattern === 'hammered' && (
                <g fill={shHex} opacity="0.14">
                  <circle cx="62" cy="88" r="14" />
                  <circle cx="104" cy="94" r="16" />
                  <circle cx="148" cy="82" r="13" />
                  <circle cx="132" cy="112" r="11" />
                </g>
              )}
            </svg>
            <p className="caption-3 text-[var(--text-primary)] mt-4">
              {metal.name} · {finish.name}
            </p>
            <p className="caption-5 text-[var(--text-tertiary)] tabular-nums mt-0.5">
              Fineness {metal.karat} · {metal.densityGcm3} g/cm³ · Roughness {Math.max(0.08, Math.min(0.85, metal.roughness + finish.roughnessDelta)).toFixed(2)}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-5">
          <div>
            <p className="title-4 text-[var(--text-primary)] mb-2">Metal alloys</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {catalog.materials.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetalId(m.id)}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors duration-200 ${
                    metalId === m.id
                      ? 'bg-[var(--surface-primary-selected)] border-[var(--border-accent)]'
                      : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="block w-full h-5 rounded border border-[var(--border-subtle)] mb-2" style={{ backgroundColor: m.hex }} />
                  <span className="caption-4 text-[var(--text-primary)] block truncate">{m.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block caption-4 text-[var(--text-primary)] mb-1 tabular-nums">
                Warmth shift ({tintShift > 0 ? `+${tintShift}` : tintShift})
              </label>
              <input
                type="range"
                min={-16}
                max={16}
                value={tintShift}
                onChange={(e) => setTintShift(Number(e.target.value))}
                className="w-full accent-[var(--action-primary)] cursor-pointer"
              />
            </div>
            <div>
              <label className="block caption-4 text-[var(--text-primary)] mb-1 tabular-nums">
                Gloss ({Math.round(gloss * 100)}%)
              </label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.02}
                value={gloss}
                onChange={(e) => setGloss(Number(e.target.value))}
                className="w-full accent-[var(--action-primary)] cursor-pointer"
              />
            </div>
            <div>
              <label className="block caption-4 text-[var(--text-primary)] mb-1 tabular-nums">
                Highlights ({highlight.toFixed(2)}×)
              </label>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={highlight}
                onChange={(e) => setHighlight(Number(e.target.value))}
                className="w-full accent-[var(--action-primary)] cursor-pointer"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <p className="caption-5 text-[var(--text-tertiary)] max-w-md">
              Simulated alloy colors communicate visual direction only and do not replicate certified assay shades.
            </p>
            <Button
              variant="primary"
              disabled={!activeDesign}
              onClick={() =>
                onApplyMaterial({
                  metalId,
                  finishId,
                  metalTintShift: tintShift,
                  glossOverride: gloss,
                  highlightIntensity: highlight,
                })
              }
            >
              Apply finish to active design
            </Button>
          </div>
        </div>
      </div>

      {/* Surface Finish Cards */}
      <div>
        <h2 className="heading-6 text-[var(--text-primary)] mb-3">Surface finishes</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {catalog.finishes.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFinishId(f.id)}
              className={`rounded-xl border p-4 text-left cursor-pointer transition-colors duration-200 ${
                finishId === f.id
                  ? 'bg-[var(--surface-primary-selected)] border-[var(--border-accent)]'
                  : 'bg-[var(--surface-primary)] border-[var(--border-primary)] hover:bg-[var(--surface-primary-hover)]'
              }`}
            >
              <p className="title-3 text-[var(--text-primary)]">{f.name}</p>
              <p className="caption-2 text-[var(--text-secondary)] mt-1">{f.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Curated Studio Presets */}
      <div>
        <h2 className="heading-6 text-[var(--text-primary)] mb-3">Atelier look presets</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {catalog.presets.map((p) => {
            const pm = catalog.materials.find((m) => m.id === p.metalId);
            return (
              <div
                key={p.id}
                className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full border border-[var(--border-primary)]" style={{ backgroundColor: pm?.hex || '#B59661' }} />
                    <p className="title-4 text-[var(--text-primary)]">{p.name}</p>
                  </div>
                  <p className="caption-2 text-[var(--text-secondary)] mt-2">{p.note}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMetalId(p.metalId);
                    setFinishId(p.finishId);
                    setGloss(p.glossOverride);
                    setHighlight(p.highlightIntensity);
                    setTintShift(p.metalTintShift);
                    if (activeDesign) {
                      onApplyMaterial({
                        metalId: p.metalId,
                        finishId: p.finishId,
                        glossOverride: p.glossOverride,
                        highlightIntensity: p.highlightIntensity,
                        metalTintShift: p.metalTintShift,
                      });
                    }
                  }}
                >
                  Apply preset
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SettingDesignerProps {
  activeDesign: DesignRecord | null;
  onApplySetting: (settingType: SettingType, prongCount: 4 | 6 | 8) => void;
}

const SETTING_GUIDE: Array<{
  type: SettingType;
  title: string;
  security: string;
  light: string;
  summary: string;
}> = [
  {
    type: 'prong',
    title: 'Prong setting',
    security: 'Moderate',
    light: 'Maximum side light',
    summary: 'Slender metal claws elevate the gemstone above the band gallery for open brilliance.',
  },
  {
    type: 'bezel',
    title: 'Full bezel collar',
    security: 'High protection',
    light: 'Top window entry',
    summary: 'Continuous metal rim wraps the stone girdle smoothly, resisting snags in daily wear.',
  },
  {
    type: 'halo',
    title: 'Scalloped halo',
    security: 'High protection',
    light: 'Framed shimmer',
    summary: 'A perimeter ring of accent melee frames the centerpiece to heighten silhouette presence.',
  },
  {
    type: 'pave',
    title: 'Micro pave row',
    security: 'Moderate',
    light: 'Continuous surface gleam',
    summary: 'Closely set accent stones held by tiny raised beads along shoulders or gallery edges.',
  },
  {
    type: 'channel',
    title: 'Channel groove',
    security: 'High protection',
    light: 'Linear overhead light',
    summary: 'Stones sit flush between parallel metal rails with zero exposed outer prongs.',
  },
  {
    type: 'tension',
    title: 'Tension suspension',
    security: 'Moderate',
    light: 'Unobstructed profile',
    summary: 'Architectural opposing shank tips hold the stone visually suspended between rails.',
  },
];

export const SettingDesignerView: React.FC<SettingDesignerProps> = ({
  activeDesign,
  onApplySetting,
}) => {
  const [prongCount, setProngCount] = useState<4 | 6 | 8>(
    activeDesign?.params.ring.prongCount || 4
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="heading-4 text-[var(--text-primary)]">Setting designer</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Compare top and profile stone seating concepts and apply your preferred architecture to the active design.
          </p>
        </div>
        <div className="flex items-center gap-2 p-1 rounded-lg bg-[var(--surface-secondary)]">
          <span className="caption-4 text-[var(--text-tertiary)] pl-2">Prongs:</span>
          {([4, 6, 8] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => setProngCount(cnt)}
              className={`px-3 py-1 rounded-md caption-4 cursor-pointer ${
                prongCount === cnt
                  ? 'bg-[var(--surface-primary)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {cnt}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {SETTING_GUIDE.map((s) => (
          <article
            key={s.type}
            className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="h-32 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-board)] flex items-center justify-center mb-4">
                <svg viewBox="0 0 160 100" className="w-40 h-24" aria-hidden="true">
                  {s.type === 'bezel' && (
                    <>
                      <circle cx="80" cy="50" r="28" fill="#C8A562" stroke="#7A5E2C" strokeWidth="1.5" />
                      <circle cx="80" cy="50" r="21" fill="#EEF2F5" stroke="#9BA6B0" strokeWidth="1.2" />
                    </>
                  )}
                  {s.type === 'prong' && (
                    <>
                      <circle cx="80" cy="50" r="22" fill="#EEF2F5" stroke="#9BA6B0" strokeWidth="1.2" />
                      {Array.from({ length: prongCount }).map((_, i) => {
                        const a = (i / prongCount) * Math.PI * 2 + Math.PI / prongCount;
                        return (
                          <circle key={i} cx={80 + Math.cos(a) * 23} cy={50 + Math.sin(a) * 23} r="4" fill="#C8A562" stroke="#7A5E2C" />
                        );
                      })}
                    </>
                  )}
                  {s.type === 'halo' && (
                    <>
                      <circle cx="80" cy="50" r="30" fill="none" stroke="#C8A562" strokeWidth="7" strokeDasharray="6 3" />
                      <circle cx="80" cy="50" r="19" fill="#284B7E" stroke="#132645" strokeWidth="1.2" />
                    </>
                  )}
                  {s.type === 'pave' && (
                    <>
                      <rect x="20" y="38" width="120" height="24" rx="10" fill="#C8A562" stroke="#7A5E2C" />
                      {[42, 61, 80, 99, 118].map((x) => (
                        <circle key={x} cx={x} cy="50" r="6" fill="#EEF2F5" stroke="#9BA6B0" />
                      ))}
                    </>
                  )}
                  {s.type === 'channel' && (
                    <>
                      <rect x="20" y="35" width="120" height="6" rx="2" fill="#C8A562" />
                      <rect x="20" y="59" width="120" height="6" rx="2" fill="#C8A562" />
                      {[44, 68, 92, 116].map((x) => (
                        <rect key={x} x={x - 10} y="42" width="20" height="16" rx="2" fill="#2A6B50" stroke="#143B2B" />
                      ))}
                    </>
                  )}
                  {s.type === 'tension' && (
                    <>
                      <path d="M 16 40 L 58 46 L 58 54 L 16 60 Z" fill="#BFC0BE" stroke="#616360" />
                      <path d="M 144 40 L 102 46 L 102 54 L 144 60 Z" fill="#BFC0BE" stroke="#616360" />
                      <circle cx="80" cy="50" r="20" fill="#EEF2F5" stroke="#9BA6B0" strokeWidth="1.2" />
                    </>
                  )}
                </svg>
              </div>
              <h2 className="title-2 text-[var(--text-primary)]">{s.title}</h2>
              <p className="caption-5 text-[var(--text-tertiary)] mt-0.5">
                {s.security} · {s.light}
              </p>
              <p className="caption-2 text-[var(--text-secondary)] mt-2">{s.summary}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={!activeDesign}
              onClick={() => onApplySetting(s.type, prongCount)}
            >
              Use {s.type} setting
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
};

interface ComponentLibraryProps {
  catalog: CatalogBundle;
  activeDesign: DesignRecord | null;
  onInsertComponent: (component: LibraryComponent) => void;
}

export const ComponentLibraryView: React.FC<ComponentLibraryProps> = ({
  catalog,
  activeDesign,
  onInsertComponent,
}) => {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('all');

  const kinds = useMemo(
    () => ['all', ...Array.from(new Set(catalog.components.map((c) => c.kind)))],
    [catalog.components]
  );

  const filtered = catalog.components.filter((c) => {
    const matchKind = kindFilter === 'all' || c.kind === kindFilter;
    const matchQuery =
      !query.trim() ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.description.toLowerCase().includes(query.toLowerCase());
    return matchKind && matchQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="heading-4 text-[var(--text-primary)]">Component library</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Reusable bands, settings, clasps, links, beads, stones, and decorative motifs ready to place onto your canvas.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <MagnifyingGlass size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search components"
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[var(--surface-primary)] border border-[var(--border-primary)] caption-2 text-[var(--text-primary)]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-[var(--surface-secondary)] w-fit">
        {kinds.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKindFilter(k)}
            className={`px-3 py-1.5 rounded-md caption-4 capitalize cursor-pointer ${
              kindFilter === k ? 'bg-[var(--surface-primary)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((comp) => (
          <article
            key={comp.id}
            className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <p className="caption-5 text-[var(--text-accent)] capitalize">
                {comp.kind} · {comp.defaultWidthMm} × {comp.defaultHeightMm} mm
              </p>
              <h2 className="title-2 text-[var(--text-primary)] mt-1">{comp.name}</h2>
              <p className="caption-2 text-[var(--text-secondary)] mt-2">{comp.description}</p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={!activeDesign}
              onClick={() => onInsertComponent(comp)}
            >
              <Plus size={14} />
              <span>Insert onto canvas</span>
            </Button>
          </article>
        ))}
      </div>
    </div>
  );
};
