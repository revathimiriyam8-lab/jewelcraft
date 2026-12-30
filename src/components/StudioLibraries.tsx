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
