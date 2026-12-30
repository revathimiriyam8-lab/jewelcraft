import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CaretDown,
  List,
  Moon,
  Sun,
  X,
} from '@phosphor-icons/react';
import type { CatalogBundle, DesignRecord, GemstoneCut, JewelryCategory } from '../types/jewelry';
import { createSeedTemplates, ringSizeToDiameterMm } from '../lib/catalog';
import { DesignPreviewSvg } from './DesignPreviewSvg';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

interface LandingPageProps {
  catalog: CatalogBundle;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isAuthenticated: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onEnterStudio: () => void;
}

const FAQ_ITEMS = [
  {
    q: 'Can JewelCraft export files ready for direct wax casting or CNC milling?',
    a: 'No. JewelCraft is a conceptual jewelry design studio built for exploring silhouettes, proportions, stone arrangements, finishes, and client presentation sheets. Before manufacturing, a bench jeweler or CAD engineer should validate wall thickness, stone tolerances, shrinkage, and prong geometry.',
  },
  {
    q: 'Are gemstone reflections and metal colors physically simulated?',
    a: 'Materials and stones use calibrated surface presets and simplified lighting reflections in both the vector editor and the browser based three dimensional viewer. They communicate relative warmth, contrast, and finish direction rather than certified gemological optics.',
  },
  {
    q: 'What jewelry categories can I configure inside the studio?',
    a: 'Dedicated parametric editors cover rings, necklaces, earrings, bracelets, and freeform custom arrangements. Every category connects directly to the shared gemstone catalog, metal library, setting guide, specification sheet generator, and export studio.',
  },
  {
    q: 'Where are my projects, variants, and specification sheets saved?',
    a: 'Signed in accounts store projects, designs, variants, specifications, and workspace settings inside structured local JSON files on the server with automatic rolling backups. You can also export any single design or your entire workspace as JSON at any time.',
  },
  {
    q: 'Does JewelCraft require paid subscriptions, cloud databases, or external AI keys?',
    a: 'No. Every designer tool, catalog preset, three dimensional preview, and PNG, SVG, or PDF export runs locally without external AI services, payment gates, or third party databases.',
  },
  {
    q: 'Can I compare multiple metal and stone combinations for one concept?',
    a: 'Yes. Each saved design supports multiple named variants so you can hold platinum, rose gold, or satin champagne studies side by side inside the same record before exporting a specification sheet.',
  },
  {
    q: 'What export formats are supported for sharing concepts?',
    a: 'The Export Studio generates clean standalone SVG vector artwork, crisp PNG renders at up to four times resolution with ivory, espresso, or transparent backdrops, downloadable PDF specification sheets, and portable JSON backups.',
  },
  {
    q: 'How are account passwords protected?',
    a: 'Passwords are never stored in plain text. The server generates a unique random salt for every account, hashes passwords using scrypt, and verifies every mutation request against the signed in user session.',
  },
];

const TAGLINE_TEXT =
  'Every enduring heirloom begins with quiet proportions, honest material contrast, and space to refine every millimeter before the bench.';

const TaglineRevealSection: React.FC = () => {
  const words = TAGLINE_TEXT.split(' ');
  const sectionRef = useRef<HTMLElement | null>(null);
  const [revealedCount, setRevealedCount] = useState<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setRevealedCount(words.length);
      return;
    }

    let rafId = 0;
    const updateProgress = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.88;
      const end = vh * 0.28;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
      setRevealedCount(Math.round(progress * words.length));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            updateProgress();
          }
        });
      },
      { threshold: Array.from({ length: 11 }, (_, i) => i / 10) }
    );

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };

    if (sectionRef.current) observer.observe(sectionRef.current);
    window.addEventListener('scroll', onScroll, { passive: true });
    updateProgress();

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [words.length]);

  return (
    <section
      ref={sectionRef}
      aria-label="Design philosophy"
      className="py-20 md:py-24 px-6 border-t border-b border-[var(--border-subtle)] bg-[var(--surface-primary)]"
    >
      <div className="max-w-[1200px] mx-auto">
        <p className="heading-2 max-w-[820px] leading-[1.15]">
          {words.map((word, idx) => (
            <span
              key={idx}
              className={`tagline-word inline-block mr-[0.28em] ${idx < revealedCount ? 'is-revealed' : ''}`}
            >
              {word}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({
  catalog,
  theme,
  onToggleTheme,
  isAuthenticated,
  onOpenAuth,
  onEnterStudio,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  // Interactive Hero Editor Preview state
  const [previewCategory, setPreviewCategory] = useState<JewelryCategory>('ring');
  const [previewMetalId, setPreviewMetalId] = useState<string>('metal-18k-yellow');
  const [previewStoneId, setPreviewStoneId] = useState<string>('gem-sapphire');
  const [previewCut, setPreviewCut] = useState<GemstoneCut>('oval');
  const [previewBandWidth, setPreviewBandWidth] = useState<number>(2.8);

  const templates = useRef(createSeedTemplates()).current;
  const baseTemplate =
    templates.find((t) => t.category === previewCategory) || templates[0];

  const previewDesign: DesignRecord = {
    ...baseTemplate,
    metalId: previewMetalId,
    params: {
      ...baseTemplate.params,
      ring: {
        ...baseTemplate.params.ring,
        stoneId: previewStoneId,
        stoneCut: previewCut,
        bandWidthMm: previewBandWidth,
      },
      necklace: {
        ...baseTemplate.params.necklace,
        pendantStoneId: previewStoneId,
        pendantCut: previewCut,
      },
      earring: {
        ...baseTemplate.params.earring,
        stoneId: previewStoneId,
        stoneCut: previewCut,
      },
      bracelet: {
        ...baseTemplate.params.bracelet,
        stoneId: previewStoneId,
        stoneCut: previewCut,
      },
    },
  };

  // Scroll reveal observer for below-the-fold sections
  useEffect(() => {
    const sections = document.querySelectorAll('.reveal-section');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const primaryCta = () => {
    if (isAuthenticated) onEnterStudio();
    else onOpenAuth('register');
  };

  const selectedMetal = catalog.materials.find((m) => m.id === previewMetalId) || catalog.materials[0];
  const selectedStone = catalog.gemstones.find((g) => g.id === previewStoneId) || catalog.gemstones[0];

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--action-primary)] focus:text-[var(--text-inverted)] button-sm"
      >
        Skip to content
      </a>

      {/* Compact Floating 3-Zone Top Bar */}
      <div className="fixed top-4 left-0 right-0 z-40 px-4 flex justify-center pointer-events-none">
        <header
          className="pointer-events-auto flex items-center justify-between gap-8 px-4 py-2 rounded-xl border border-[var(--border-primary)] max-w-[960px] w-full backdrop-blur-md"
          style={{ backgroundColor: 'var(--nav-backdrop)' }}
        >
          <a
            href="#top"
            className="title-2 font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            JewelCraft
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            <a href="#preview" className="title-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-300 whitespace-nowrap shrink-0">
              Preview
            </a>
            <a href="#capabilities" className="title-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-300 whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#workflow" className="title-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-300 whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#faq" className="title-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-300 whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Button variant="primary" size="sm" onClick={primaryCta}>
              {isAuthenticated ? 'Open studio' : 'Start designing'}
            </Button>
          </div>

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden w-11 h-11 rounded-lg flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-primary-hover)] transition-transform duration-300 ease-atelier cursor-pointer"
          >
            <span className={`inline-flex transition-transform duration-500 ease-atelier ${menuOpen ? 'rotate-90' : 'rotate-0'}`}>
              {menuOpen ? <X size={22} /> : <List size={22} />}
            </span>
          </button>
        </header>
      </div>

      {/* Full-Height Mobile Menu */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-30 md:hidden backdrop-blur-xl flex flex-col justify-between pt-24 pb-8 px-6"
          style={{ backgroundColor: 'var(--nav-backdrop)' }}
        >
          <nav className="flex flex-col gap-6">
            {[
              { label: 'Preview', href: '#preview' },
              { label: 'Modules', href: '#capabilities' },
              { label: 'Workflow', href: '#workflow' },
              { label: 'FAQ', href: '#faq' },
            ].map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="heading-4 text-[var(--text-primary)] transition-all duration-500 ease-atelier"
                style={{ transitionDelay: `${Math.min(idx * 60, 240)}ms` }}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex flex-col gap-3">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => {
                setMenuOpen(false);
                primaryCta();
              }}
            >
              {isAuthenticated ? 'Open studio' : 'Start designing'}
            </Button>
            {!isAuthenticated && (
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAuth('login');
                }}
              >
                Sign in
              </Button>
            )}
          </div>
        </div>
      )}

      <main id="main-content">
        {/* Section 1: Hero */}
        <section id="top" className="pt-28 md:pt-36 pb-16 px-6">
          <div className="max-w-[1200px] mx-auto">
            <div className="max-w-[680px]">
              <h1 className="heading-1 hero-text-gradient pb-2">
                Shape details
                <br />
                Create heirlooms
              </h1>
              <p className="body-3 text-[var(--text-secondary)] mt-6 max-w-[580px]">
                A quiet digital atelier for designing rings, necklaces, earrings, and bracelets. Configure settings, stones, metals, and dimensions inside one workspace, inspect in three dimensions, and export clean specification sheets.
              </p>
              <div className="flex flex-wrap items-center gap-4 mt-8">
                <Button variant="primary" size="lg" onClick={primaryCta}>
                  <span>{isAuthenticated ? 'Open studio' : 'Start designing'}</span>
                  <ArrowRight size={18} />
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-6 caption-2 text-[var(--text-tertiary)] tabular-nums">
                <span>12 gemstone presets</span>
                <span aria-hidden="true">·</span>
                <span>8 metal alloys</span>
                <span aria-hidden="true">·</span>
                <span>6 curated templates</span>
                <span aria-hidden="true">·</span>
                <span>PNG, SVG, and PDF export</span>
              </div>
            </div>

            {/* Interactive Editor Preview */}
            <div
              id="preview"
              className="mt-12 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-4 md:p-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-8 rounded-lg overflow-hidden border border-[var(--border-subtle)] bg-[var(--canvas-board)] flex flex-col">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-primary)]">
                    <div className="flex items-center gap-1 overflow-x-auto">
                      {(['ring', 'necklace', 'earring', 'bracelet'] as JewelryCategory[]).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setPreviewCategory(cat)}
                          className={[
                            'px-3 py-1.5 rounded-md button-xsm capitalize transition-colors duration-300 cursor-pointer whitespace-nowrap',
                            previewCategory === cat
                              ? 'bg-[var(--action-primary)] text-[var(--text-inverted)]'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)]',
                          ].join(' ')}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                    <span className="caption-5 text-[var(--text-tertiary)] hidden sm:inline whitespace-nowrap tabular-nums">
                      {previewCategory === 'ring'
                        ? `US 6.5 · ${ringSizeToDiameterMm(6.5)} mm ID`
                        : `${selectedMetal.karat} alloy`}
                    </span>
                  </div>
                  <div className="flex-1 min-h-[300px] sm:min-h-[360px] flex items-center justify-center">
                    <DesignPreviewSvg
                      design={previewDesign}
                      materials={catalog.materials}
                      finishes={catalog.finishes}
                      gemstones={catalog.gemstones}
                      showCaption
                    />
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col justify-between gap-6">
                  <div className="space-y-5">
                    <div>
                      <p className="title-4 text-[var(--text-primary)] mb-2">Metal alloy</p>
                      <div className="grid grid-cols-4 gap-2">
                        {catalog.materials.slice(0, 8).map((mat) => (
                          <button
                            key={mat.id}
                            type="button"
                            onClick={() => setPreviewMetalId(mat.id)}
                            title={mat.name}
                            aria-label={mat.name}
                            className={[
                              'h-10 rounded-lg border transition-transform duration-300 cursor-pointer flex items-center justify-center',
                              previewMetalId === mat.id
                                ? 'border-[var(--text-primary)] scale-[1.03]'
                                : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
                            ].join(' ')}
                            style={{ backgroundColor: mat.hex }}
                          />
                        ))}
                      </div>
                      <p className="caption-5 text-[var(--text-tertiary)] mt-2">
                        {selectedMetal.name}
                      </p>
                    </div>

                    <div className="atelier-divider" />

                    <div>
                      <p className="title-4 text-[var(--text-primary)] mb-2">Gemstone hue</p>
                      <div className="grid grid-cols-6 gap-2">
                        {catalog.gemstones.slice(0, 6).map((gem) => (
                          <button
                            key={gem.id}
                            type="button"
                            onClick={() => setPreviewStoneId(gem.id)}
                            title={gem.name}
                            aria-label={gem.name}
                            className={[
                              'h-9 rounded-lg border transition-transform duration-300 cursor-pointer',
                              previewStoneId === gem.id
                                ? 'border-[var(--text-primary)] scale-[1.05]'
                                : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]',
                            ].join(' ')}
                            style={{ backgroundColor: gem.colorHex }}
                          />
                        ))}
                      </div>
                      <p className="caption-5 text-[var(--text-tertiary)] mt-2">
                        {selectedStone.name} · simulated IOR {selectedStone.ior}
                      </p>
                    </div>

                    <div className="atelier-divider" />

                    <div>
                      <p className="title-4 text-[var(--text-primary)] mb-2">Stone cut</p>
                      <div className="grid grid-cols-3 gap-2">
                        {(['round', 'oval', 'emerald', 'pear', 'cushion', 'princess'] as GemstoneCut[]).map((cut) => (
                          <button
                            key={cut}
                            type="button"
                            onClick={() => setPreviewCut(cut)}
                            className={[
                              'py-1.5 px-2 rounded-md caption-4 capitalize border transition-colors duration-300 cursor-pointer',
                              previewCut === cut
                                ? 'bg-[var(--surface-primary-selected)] border-[var(--border-strong)] text-[var(--text-primary)]'
                                : 'bg-transparent border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                            ].join(' ')}
                          >
                            {cut}
                          </button>
                        ))}
                      </div>
                    </div>

                    {previewCategory === 'ring' && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label htmlFor="hero-band-width" className="title-4 text-[var(--text-primary)]">
                            Band width
                          </label>
                          <span className="caption-4 text-[var(--text-secondary)] tabular-nums">
                            {previewBandWidth.toFixed(1)} mm
                          </span>
                        </div>
                        <input
                          id="hero-band-width"
                          type="range"
                          min={1.6}
                          max={7.5}
                          step={0.1}
                          value={previewBandWidth}
                          onChange={(e) => setPreviewBandWidth(Number(e.target.value))}
                          className="w-full accent-[var(--action-primary)] cursor-pointer"
                        />
                      </div>
                    )}
                  </div>

                  <Button variant="secondary" fullWidth onClick={primaryCta}>
                    Open full studio workspace
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Mandatory B11 Tagline Reveal Section */}
        <TaglineRevealSection />

        {/* Capabilities Bento Grid (asymmetric, single elevation) */}
        <section id="capabilities" className="py-20 md:py-24 px-6 reveal-section">
          <div className="max-w-[1200px] mx-auto">
            <div className="max-w-[640px] mb-12">
              <h2 className="heading-3 text-[var(--text-primary)]">
                Sixteen studio tools under one quiet roof
              </h2>
              <p className="body-3 text-[var(--text-secondary)] mt-4">
                Move from an initial band sketch to a three dimensional study and a printable specification sheet without switching software.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <article className="md:col-span-7 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 md:p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="caption-4 text-[var(--text-accent)] mb-2">01. Parametric designers</p>
                  <h3 className="heading-5 text-[var(--text-primary)]">
                    Rings, necklaces, earrings, and bracelets on one precision canvas
                  </h3>
                  <p className="body-6 text-[var(--text-secondary)] mt-3 max-w-[540px]">
                    Drag components into place, snap to millimeter guides, adjust rotation and layer order, group elements, and save named design variants while changes autosave to your workspace.
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 caption-2 text-[var(--text-tertiary)] pt-4 border-t border-[var(--border-subtle)]">
                  <span>Undo and redo history</span>
                  <span>Mirror earring pairs</span>
                  <span>Ring size US 4 to 12</span>
                  <span>Clasp and chain pairing</span>
                </div>
              </article>

              <article className="md:col-span-5 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 md:p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="caption-4 text-[var(--text-accent)] mb-2">02. Three dimensional inspection</p>
                  <h3 className="heading-5 text-[var(--text-primary)]">
                    Orbit your concept in studio lighting
                  </h3>
                  <p className="body-6 text-[var(--text-secondary)] mt-3">
                    Real time WebGL geometry updates directly from your saved band width, setting style, stone cut, alloy hue, and surface finish with smooth rotation and zoom controls.
                  </p>
                </div>
                <p className="caption-5 text-[var(--text-tertiary)] pt-4 border-t border-[var(--border-subtle)]">
                  Includes camera presets and soft studio reflections.
                </p>
              </article>

              <article className="md:col-span-5 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 md:p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="caption-4 text-[var(--text-accent)] mb-2">03. Materials and gemstones</p>
                  <h3 className="heading-5 text-[var(--text-primary)]">
                    Calibrated alloys, finishes, and stone cuts
                  </h3>
                  <p className="body-6 text-[var(--text-secondary)] mt-3">
                    Browse 12 simulated gemstones across 8 classic cuts, 8 noble metal palettes, and 6 surface finishes from high polish to hammered artisan patina.
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-4 border-t border-[var(--border-subtle)]">
                  {catalog.materials.slice(0, 6).map((m) => (
                    <span
                      key={m.id}
                      className="w-6 h-6 rounded-full border border-[var(--border-primary)]"
                      style={{ backgroundColor: m.hex }}
                      title={m.name}
                    />
                  ))}
                </div>
              </article>

              <article className="md:col-span-7 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 md:p-8 flex flex-col justify-between gap-6">
                <div>
                  <p className="caption-4 text-[var(--text-accent)] mb-2">04. Specifications and exports</p>
                  <h3 className="heading-5 text-[var(--text-primary)]">
                    Structured design summaries ready for review
                  </h3>
                  <p className="body-6 text-[var(--text-secondary)] mt-3 max-w-[540px]">
                    Generate conceptual dimension sheets listing approximate metal weight, stone counts, cuts, setting notes, and explicit visualization disclaimers. Export PNG, standalone SVG, downloadable PDF sheets, or JSON archives.
                  </p>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 caption-2 text-[var(--text-tertiary)] pt-4 border-t border-[var(--border-subtle)]">
                  <span>Up to 4x PNG export</span>
                  <span>Clean SVG markup</span>
                  <span>Downloadable PDF sheet</span>
                  <span>Full JSON import and backup</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="py-20 md:py-24 px-6 border-t border-[var(--border-subtle)] reveal-section">
          <div className="max-w-[1200px] mx-auto">
            <h2 className="heading-3 text-[var(--text-primary)] max-w-[540px] mb-12">
              From rough silhouette to shareable study
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[
                {
                  step: '01. Sketch proportions',
                  body: 'Start from a curated ring, necklace, earring, or bracelet template or compose freely using reusable shanks, halos, bezels, clasps, and motifs.',
                },
                {
                  step: '02. Pair metals and stones',
                  body: 'Compare yellow gold, champagne gold, rose gold, platinum, and oxidized silver alongside 12 gemstone cuts and brushed, matte, or hammered finishes.',
                },
                {
                  step: '03. Export specifications',
                  body: 'Inspect the composition in three dimensions, generate a structured specification sheet with conceptual disclaimers, and export PNG, SVG, or PDF.',
                },
              ].map((item) => (
                <div key={item.step} className="space-y-3">
                  <div className="atelier-divider mb-6" />
                  <h3 className="title-1 text-[var(--text-primary)]">{item.step}</h3>
                  <p className="body-6 text-[var(--text-secondary)]">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-20 md:py-24 px-6 border-t border-[var(--border-subtle)] reveal-section">
          <div className="max-w-[820px] mx-auto">
            <h2 className="heading-3 text-[var(--text-primary)] mb-10">
              Frequently asked questions
            </h2>
            <div className="space-y-2">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer hover:bg-[var(--surface-primary-hover)] transition-colors duration-300"
                    >
                      <span className="title-3 text-[var(--text-primary)]">{item.q}</span>
                      <CaretDown
                        size={18}
                        className={`shrink-0 text-[var(--text-secondary)] transition-transform duration-300 ease-atelier ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 pt-1">
                        <p className="body-6 text-[var(--text-secondary)]">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 md:py-24 px-6 border-t border-[var(--border-subtle)] bg-[var(--surface-primary)] reveal-section">
          <div className="max-w-[680px] mx-auto text-center">
            <h2 className="heading-2 text-[var(--text-primary)]">
              Begin your next heirloom study
            </h2>
            <p className="body-3 text-[var(--text-secondary)] mt-4">
              Create a free studio workspace to save projects, build design variants, and export polished concept sheets.
            </p>
            <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
              <Button variant="primary" size="lg" onClick={primaryCta}>
                <span>{isAuthenticated ? 'Open studio' : 'Start designing'}</span>
                <ArrowRight size={18} />
              </Button>
              {!isAuthenticated && (
                <Button variant="secondary" size="lg" onClick={() => onOpenAuth('login')}>
                  Sign in
                </Button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="py-10 px-6 border-t border-[var(--border-subtle)]">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="title-3 text-[var(--text-primary)]">JewelCraft</p>
            <p className="caption-5 text-[var(--text-tertiary)] mt-1">
              Shape Details. Create Heirlooms. Conceptual design studio, not an ecommerce store.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="caption-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Privacy policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="caption-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              Terms and limitations
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
              className="inline-flex items-center gap-1.5 caption-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
              <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
            </button>
          </div>
        </div>
      </footer>

      <Modal
        open={legalModal === 'privacy'}
        onClose={() => setLegalModal(null)}
        title="Privacy policy"
      >
        <div className="space-y-4 body-6 text-[var(--text-secondary)]">
          <p>
            JewelCraft stores your account profile, projects, designs, variants, and specification sheets locally in structured JSON files on the application server. No external advertising trackers, third party databases, or AI providers receive your designs.
          </p>
          <p>
            Account passwords are salted and hashed with scrypt before persistence. You can download a complete copy of your workspace data as JSON from Profile and Settings at any time.
          </p>
        </div>
      </Modal>

      <Modal
        open={legalModal === 'terms'}
        onClose={() => setLegalModal(null)}
        title="Terms and conceptual limitations"
      >
        <div className="space-y-4 body-6 text-[var(--text-secondary)]">
          <p>
            JewelCraft is provided strictly as a conceptual jewelry visualization and sketching environment. Gemstone colors, internal facet drawings, surface finishes, and approximate metal gram estimates are illustrative approximations and are not certified gemological or engineering outputs.
          </p>
          <p>
            Always have a qualified jeweler or CAD specialist prepare final production meshes, verify ring sizing, confirm setting wall thicknesses, and validate stone seat tolerances before casting or fabrication.
          </p>
        </div>
      </Modal>
    </div>
  );
};
