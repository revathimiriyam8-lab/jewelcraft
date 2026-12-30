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
