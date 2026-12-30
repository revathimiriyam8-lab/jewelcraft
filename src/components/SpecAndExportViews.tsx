import React, { useMemo, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  DownloadSimple,
  FilePdf,
  FileSvg,
  Image as ImageIcon,
  Printer,
  SignOut,
} from '@phosphor-icons/react';
import type {
  CatalogBundle,
  DesignRecord,
  SpecificationRecord,
  StudioSettings,
  UserPublic,
} from '../types/jewelry';
import { computeSpecification, formatCategoryLabel } from '../lib/catalog';
import { buildDesignSvgString } from '../lib/geometry';
import { api } from '../lib/api';
import { DesignPreviewSvg } from './DesignPreviewSvg';
import { Button } from './ui/Button';
import { Jewelry3DViewer, type Jewelry3DViewerHandle } from './Jewelry3DViewer';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function rasterizeSvgToCanvas(svgStr: string, width: number, height: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unable to rasterize SVG preview'));
    };
    img.src = url;
  });
}

interface SpecViewProps {
  design: DesignRecord | null;
  catalog: CatalogBundle;
  savedSpecs: SpecificationRecord[];
  onSaveSpec: (designId: string) => Promise<void>;
  onOpenExport: () => void;
}

export const SpecificationSheetView: React.FC<SpecViewProps> = ({
  design,
  catalog,
  savedSpecs,
  onSaveSpec,
  onOpenExport,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const spec = useMemo(() => {
    if (!design) return null;
    return computeSpecification(design, catalog.materials, catalog.finishes, catalog.gemstones);
  }, [design, catalog]);

  if (!design || !spec) {
    return (
      <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-10 text-center">
        <h1 className="heading-5 text-[var(--text-primary)]">No active design selected</h1>
        <p className="body-6 text-[var(--text-secondary)] mt-2">
          Open a design from your dashboard or project library to generate its specification sheet.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="heading-4 text-[var(--text-primary)]">Specification sheet</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Structured conceptual summary derived directly from {design.name}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={async () => {
              await onSaveSpec(design.id);
              setStatusMsg('Specification snapshot saved to specifications.json.');
            }}
          >
            Save snapshot
          </Button>
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Printer size={15} />
            <span>Print sheet</span>
          </Button>
          <Button variant="primary" size="sm" onClick={onOpenExport}>
            Export PDF
          </Button>
        </div>
      </div>

      {statusMsg && (
        <div className="no-print p-3 rounded-lg bg-[var(--surface-success-subtle)] border border-[var(--border-success)] caption-2 text-[var(--text-success)]">
          {statusMsg}
        </div>
      )}

      {/* Printable Sheet */}
      <article className="print-sheet rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
          <div>
            <p className="caption-4 text-[var(--text-accent)]">JewelCraft Conceptual Specification</p>
            <h2 className="heading-4 text-[var(--text-primary)] mt-1">{spec.designName}</h2>
            <p className="caption-2 text-[var(--text-secondary)] mt-1">{spec.dimensionsSummary}</p>
          </div>
          <div className="caption-5 text-[var(--text-tertiary)] md:text-right tabular-nums">
            <p>Reference: {design.id}</p>
            <p>Category: {formatCategoryLabel(spec.category)}</p>
            <p>Updated: {new Date(design.updatedAt).toLocaleDateString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-board)] overflow-hidden aspect-[4/3]">
            <DesignPreviewSvg
              design={design}
              materials={catalog.materials}
              finishes={catalog.finishes}
              gemstones={catalog.gemstones}
              backdrop="ivory"
              showCaption
            />
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-4">
            {[
              { label: 'Metal alloy', value: spec.metalName },
              { label: 'Surface finish', value: spec.finishName },
              { label: 'Approx. metal weight', value: `${spec.estimatedMetalGrams} g` },
              { label: 'Total stones', value: `${spec.totalStoneCount} (${spec.estimatedTotalCarats} ct)` },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4">
                <p className="caption-5 text-[var(--text-tertiary)]">{item.label}</p>
                <p className="title-2 text-[var(--text-primary)] tabular-nums mt-1">{item.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Gemstone Table */}
        <div>
          <h3 className="title-2 text-[var(--text-primary)] mb-3">Gemstone schedule</h3>
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--surface-secondary)] caption-4 text-[var(--text-secondary)]">
                  <th className="py-2.5 px-4">Simulated stone</th>
                  <th className="py-2.5 px-4">Cut</th>
                  <th className="py-2.5 px-4">Size</th>
                  <th className="py-2.5 px-4">Count</th>
                  <th className="py-2.5 px-4">Est. carat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] caption-2 tabular-nums">
                {spec.stoneBreakdown.map((row, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-4 text-[var(--text-primary)]">{row.name}</td>
                    <td className="py-2.5 px-4 capitalize text-[var(--text-secondary)]">{row.cut}</td>
                    <td className="py-2.5 px-4 text-[var(--text-secondary)]">{row.sizeMm}</td>
                    <td className="py-2.5 px-4 text-[var(--text-secondary)]">{row.count}</td>
                    <td className="py-2.5 px-4 text-[var(--text-primary)]">{row.estimatedCarats} ct</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Component Table */}
        <div>
          <h3 className="title-2 text-[var(--text-primary)] mb-3">Component layers</h3>
          {spec.componentSummary.length === 0 ? (
            <p className="caption-2 text-[var(--text-secondary)]">
              Built from parametric silhouette settings without extra overlay components.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--surface-secondary)] caption-4 text-[var(--text-secondary)]">
                    <th className="py-2.5 px-4">Component</th>
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Bounds</th>
                    <th className="py-2.5 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] caption-2 tabular-nums">
                  {spec.componentSummary.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2.5 px-4 text-[var(--text-primary)]">{row.label}</td>
                      <td className="py-2.5 px-4 capitalize text-[var(--text-secondary)]">{row.kind}</td>
                      <td className="py-2.5 px-4 text-[var(--text-secondary)]">{row.dimensions}</td>
                      <td className="py-2.5 px-4 text-[var(--text-secondary)]">{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)] p-4">
          <p className="caption-4 text-[var(--text-primary)] mb-1">Conceptual design limitation</p>
          <p className="caption-5 text-[var(--text-secondary)]">{spec.disclaimer}</p>
        </div>
      </article>

      {savedSpecs.length > 0 && (
        <div className="no-print space-y-3">
          <h2 className="title-2 text-[var(--text-primary)]">Saved specification snapshots</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {savedSpecs.map((s) => (
              <div key={s.id} className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-4">
                <p className="title-4 text-[var(--text-primary)]">{s.designName}</p>
                <p className="caption-5 text-[var(--text-tertiary)] mt-1 tabular-nums">
                  {s.metalName} · {s.estimatedMetalGrams} g · {s.totalStoneCount} stones
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface ExportStudioProps {
  design: DesignRecord | null;
  catalog: CatalogBundle;
  settings: StudioSettings;
}

export const ExportStudioView: React.FC<ExportStudioProps> = ({ design, catalog, settings }) => {
  const [backdrop, setBackdrop] = useState<'ivory' | 'espresso' | 'transparent'>(settings.defaultBackdrop);
  const [scale, setScale] = useState<1 | 2 | 4>(2);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const viewer3dRef = useRef<Jewelry3DViewerHandle | null>(null);

  if (!design) {
    return (
      <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-10 text-center">
        <h1 className="heading-5 text-[var(--text-primary)]">Select a design to export</h1>
        <p className="body-6 text-[var(--text-secondary)] mt-2">
          Open a design in your studio workspace before exporting PNG, SVG, PDF, or JSON files.
        </p>
      </div>
    );
  }

  const safeSlug = design.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'jewelcraft-design';

  const exportSvg = () => {
    const svgStr = buildDesignSvgString(design, catalog.materials, catalog.finishes, catalog.gemstones, {
      width: 1200,
      height: 900,
      backdrop,
    });
    triggerDownload(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }), `${safeSlug}.svg`);
    setFeedback(`Downloaded ${safeSlug}.svg vector file.`);
  };

  const exportPng = async () => {
    setBusy('png');
    try {
      const svgStr = buildDesignSvgString(design, catalog.materials, catalog.finishes, catalog.gemstones, {
        width: 800 * scale,
        height: 600 * scale,
        backdrop,
      });
      const canvas = await rasterizeSvgToCanvas(svgStr, 800 * scale, 600 * scale);
      canvas.toBlob((blob) => {
        if (blob) {
          triggerDownload(blob, `${safeSlug}-${scale}x.png`);
          setFeedback(`Downloaded ${safeSlug}-${scale}x.png (${800 * scale} × ${600 * scale} px).`);
        }
      }, 'image/png');
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'PNG export failed.');
    } finally {
      setBusy(null);
    }
  };

  const export3dPng = () => {
    const url = viewer3dRef.current?.capturePngDataUrl();
    if (!url) {
      setFeedback('Three dimensional snapshot is unavailable in this browser.');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeSlug}-3d.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setFeedback(`Downloaded ${safeSlug}-3d.png snapshot.`);
  };

  const exportPdf = async () => {
    setBusy('pdf');
    try {
      const svgStr = buildDesignSvgString(design, catalog.materials, catalog.finishes, catalog.gemstones, {
        width: 1200,
        height: 900,
        backdrop: backdrop === 'transparent' ? 'ivory' : backdrop,
      });
      const canvas = await rasterizeSvgToCanvas(svgStr, 1200, 900);
      const dataUrl = canvas.toDataURL('image/png');
      const spec = computeSpecification(design, catalog.materials, catalog.finishes, catalog.gemstones);

      const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      doc.setFillColor(244, 239, 229);
      doc.rect(0, 0, 595, 842, 'F');
      doc.setTextColor(48, 39, 35);
      doc.setFontSize(12);
      doc.text('JewelCraft Specification Sheet', 48, 52);
      doc.setFontSize(22);
      doc.text(design.name, 48, 82);
      doc.setFontSize(10);
      doc.setTextColor(92, 79, 72);
      doc.text(spec.dimensionsSummary, 48, 102);
      doc.addImage(dataUrl, 'PNG', 48, 124, 499, 374);

      doc.setTextColor(48, 39, 35);
      doc.setFontSize(11);
      doc.text(`Metal alloy: ${spec.metalName}`, 48, 534);
      doc.text(`Surface finish: ${spec.finishName}`, 48, 554);
      doc.text(`Approximate metal weight: ${spec.estimatedMetalGrams} g`, 48, 574);
      doc.text(`Total simulated stones: ${spec.totalStoneCount} (${spec.estimatedTotalCarats} ct conceptual)`, 48, 594);

      doc.setFontSize(9);
      doc.setTextColor(115, 101, 93);
      const lines = doc.splitTextToSize(`Note: ${spec.disclaimer}`, 499);
      doc.text(lines, 48, 634);

      doc.save(`${safeSlug}-sheet.pdf`);
      setFeedback(`Downloaded ${safeSlug}-sheet.pdf specification sheet.`);
    } catch (e) {
      setFeedback(e instanceof Error ? e.message : 'PDF generation failed.');
    } finally {
      setBusy(null);
    }
  };

  const exportJson = () => {
    triggerDownload(
      new Blob([JSON.stringify(design, null, 2)], { type: 'application/json' }),
      `${safeSlug}.json`
    );
    setFeedback(`Downloaded ${safeSlug}.json design archive.`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-4 text-[var(--text-primary)]">Export studio</h1>
        <p className="body-6 text-[var(--text-secondary)] mt-1">
          Export clean vector artwork, high resolution raster renders, downloadable PDF sheets, or portable JSON backups for {design.name}.
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-[var(--surface-success-subtle)] border border-[var(--border-success)] caption-2 text-[var(--text-success)]">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] overflow-hidden p-4">
            <div className="aspect-[4/3] rounded-lg overflow-hidden border border-[var(--border-subtle)]">
              <DesignPreviewSvg
                design={design}
                materials={catalog.materials}
                finishes={catalog.finishes}
                gemstones={catalog.gemstones}
                backdrop={backdrop}
                showCaption
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="title-4 text-[var(--text-primary)]">Three dimensional snapshot preview</p>
              <Button variant="secondary" size="sm" onClick={export3dPng}>
                <ImageIcon size={14} />
                <span>Save 3D PNG</span>
              </Button>
            </div>
            <Jewelry3DViewer
              ref={viewer3dRef}
              design={design}
              materials={catalog.materials}
              finishes={catalog.finishes}
              gemstones={catalog.gemstones}
              backdrop={backdrop === 'espresso' ? 'espresso' : 'ivory'}
              heightClass="h-[280px]"
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 space-y-6">
          <div>
            <p className="title-4 text-[var(--text-primary)] mb-2">Backdrop surface</p>
            <div className="grid grid-cols-3 gap-2">
              {(['ivory', 'espresso', 'transparent'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBackdrop(b)}
                  className={`py-2 px-3 rounded-lg caption-4 capitalize border cursor-pointer ${
                    backdrop === b
                      ? 'bg-[var(--action-primary)] text-[var(--text-inverted)] border-transparent'
                      : 'bg-[var(--surface-canvas)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="title-4 text-[var(--text-primary)] mb-2">PNG resolution scale</p>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 4] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScale(s)}
                  className={`py-2 px-3 rounded-lg caption-4 border cursor-pointer tabular-nums ${
                    scale === s
                      ? 'bg-[var(--action-primary)] text-[var(--text-inverted)] border-transparent'
                      : 'bg-[var(--surface-canvas)] text-[var(--text-secondary)] border-[var(--border-primary)]'
                  }`}
                >
                  {s}× ({800 * s}px)
                </button>
              ))}
            </div>
          </div>

          <div className="atelier-divider" />

          <div className="space-y-3">
            <Button variant="primary" size="lg" fullWidth disabled={busy === 'png'} onClick={exportPng}>
              <ImageIcon size={18} />
              <span>{busy === 'png' ? 'Rendering PNG' : `Download PNG (${scale}×)`}</span>
            </Button>
            <Button variant="secondary" size="lg" fullWidth onClick={exportSvg}>
              <FileSvg size={18} />
              <span>Download SVG vector</span>
            </Button>
            <Button variant="secondary" size="lg" fullWidth disabled={busy === 'pdf'} onClick={exportPdf}>
              <FilePdf size={18} />
              <span>{busy === 'pdf' ? 'Building PDF' : 'Download PDF sheet'}</span>
            </Button>
            <Button variant="secondary" size="lg" fullWidth onClick={exportJson}>
              <DownloadSimple size={18} />
              <span>Download JSON data</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ProfileSettingsProps {
  user: UserPublic;
  settings: StudioSettings;
  catalog: CatalogBundle;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onUserUpdated: (u: UserPublic) => void;
  onSettingsUpdated: (s: StudioSettings) => void;
  onLogout: () => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsProps> = ({
  user,
  settings,
  catalog,
  theme,
  onToggleTheme,
  onUserUpdated,
  onSettingsUpdated,
  onLogout,
}) => {
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio);
  const [unit, setUnit] = useState<'mm' | 'in'>(settings.preferredUnit);
  const [defaultMetal, setDefaultMetal] = useState(user.defaultMetalId);
  const [autosaveSec, setAutosaveSec] = useState(settings.autosaveSeconds);
  const [showDims, setShowDims] = useState(settings.showDimensionsOverlay);
  const [msg, setMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [currPw, setCurrPw] = useState('');
  const [newPw, setNewPw] = useState('');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const [uRes, sRes] = await Promise.all([
      api.updateProfile({ name, bio, preferredUnit: unit, defaultMetalId: defaultMetal, studioTheme: theme }),
      api.saveSettings({
        ...settings,
        preferredUnit: unit,
        autosaveSeconds: autosaveSec,
        showDimensionsOverlay: showDims,
      }),
    ]);
    onUserUpdated(uRes.user);
    onSettingsUpdated(sRes.settings);
    setMsg('Profile and workspace preferences saved.');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErr(null);
    setMsg(null);
    if (newPw.length < 8) {
      setPwErr('New password must be at least 8 characters long.');
      return;
    }
    try {
      await api.changePassword({ currentPassword: currPw, newPassword: newPw });
      setCurrPw('');
      setNewPw('');
      setMsg('Password updated.');
    } catch (err) {
      setPwErr(err instanceof Error ? err.message : 'Unable to update password.');
    }
  };

  const handleBackup = async () => {
    const data = await api.downloadBackup();
    triggerDownload(
      new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
      'jewelcraft-workspace-backup.json'
    );
    setMsg('Full workspace JSON backup downloaded.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="heading-4 text-[var(--text-primary)]">Profile and settings</h1>
        <p className="body-6 text-[var(--text-secondary)] mt-1">
          Manage your studio profile, measurement units, appearance mode, and local JSON backups.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-[var(--surface-success-subtle)] border border-[var(--border-success)] caption-2 text-[var(--text-success)]">
          {msg}
        </div>
      )}

      <form onSubmit={saveProfile} className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block title-4 text-[var(--text-primary)] mb-1">Display name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] body-6 text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block title-4 text-[var(--text-primary)] mb-1">Email address</label>
            <input
              disabled
              value={user.email}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface-secondary)] border border-[var(--border-subtle)] body-6 text-[var(--text-tertiary)]"
            />
          </div>
        </div>

        <div>
          <label className="block title-4 text-[var(--text-primary)] mb-1">Studio bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] body-6 text-[var(--text-primary)] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block title-4 text-[var(--text-primary)] mb-1">Preferred unit</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as 'mm' | 'in')}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] body-6 text-[var(--text-primary)]"
            >
              <option value="mm">Millimeters (mm)</option>
              <option value="in">Inches (in)</option>
            </select>
          </div>
          <div>
            <label className="block title-4 text-[var(--text-primary)] mb-1">Default metal</label>
            <select
              value={defaultMetal}
              onChange={(e) => setDefaultMetal(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] body-6 text-[var(--text-primary)]"
            >
              {catalog.materials.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block title-4 text-[var(--text-primary)] mb-1">Autosave interval</label>
            <input
              type="number"
              min={2}
              max={30}
              value={autosaveSec}
              onChange={(e) => setAutosaveSec(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] body-6 text-[var(--text-primary)] tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 caption-4 text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={showDims}
                onChange={(e) => setShowDims(e.target.checked)}
                className="w-4 h-4 accent-[var(--action-primary)]"
              />
              Show dimension strip in canvas
            </label>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={onToggleTheme}>
              {theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            </Button>
            <Button type="submit" variant="primary">Save preferences</Button>
          </div>
        </div>
      </form>

      <form onSubmit={handlePasswordChange} className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 space-y-4">
        <h2 className="title-2 text-[var(--text-primary)]">Change password</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            placeholder="Current password"
            value={currPw}
            onChange={(e) => setCurrPw(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] body-6 text-[var(--text-primary)]"
            required
          />
          <input
            type="password"
            placeholder="New password (8+ characters)"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] body-6 text-[var(--text-primary)]"
            required
          />
        </div>
        {pwErr && <p className="caption-2 text-[var(--text-error)]">{pwErr}</p>}
        <Button type="submit" variant="secondary">Update password</Button>
      </form>

      <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="title-2 text-[var(--text-primary)]">Workspace backup and session</h2>
          <p className="caption-2 text-[var(--text-secondary)] mt-0.5">
            Download all your saved projects, designs, and specs in one JSON file.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleBackup}>
            <DownloadSimple size={16} />
            <span>Download backup</span>
          </Button>
          <Button variant="error" onClick={onLogout}>
            <SignOut size={16} />
            <span>Sign out</span>
          </Button>
        </div>
      </div>
    </div>
  );
};
