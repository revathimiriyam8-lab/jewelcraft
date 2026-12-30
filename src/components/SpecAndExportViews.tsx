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
