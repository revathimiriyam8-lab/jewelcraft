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
