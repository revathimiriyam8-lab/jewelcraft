import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowArcLeft,
  ArrowArcRight,
  Copy,
  Cube,
  Eye,
  EyeSlash,
  FileText,
  FloppyDisk,
  GridFour,
  HandGrabbing,
  Lock,
  LockOpen,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Plus,
  SelectionAll,
  SelectionSlash,
  Trash,
  UploadSimple,
  Export,
  Stack,
  SlidersHorizontal,
} from '@phosphor-icons/react';
import type {
  BandProfile,
  BraceletStyle,
  CanvasComponent,
  CatalogBundle,
  ChainStyle,
  ClaspType,
  DesignRecord,
  DesignVariant,
  EarringStyle,
  GemstoneCut,
  JewelryCategory,
  LibraryComponent,
  SettingType,
  StudioSettings,
} from '../types/jewelry';
import { adjustHex, getGemstonePath, getGemstoneTablePath } from '../lib/geometry';
import { computeSpecification, formatCategoryLabel, ringSizeToDiameterMm } from '../lib/catalog';
import { Jewelry3DViewer } from './Jewelry3DViewer';
import { Button } from './ui/Button';

interface StudioWorkspaceProps {
  design: DesignRecord;
  catalog: CatalogBundle;
  settings: StudioSettings;
  onUpdateDesign: (updated: DesignRecord, immediateSave?: boolean) => Promise<void>;
  onDuplicateDesign: (design: DesignRecord) => Promise<void>;
  onOpenSpecs: () => void;
  onOpenExport: () => void;
  onImportJson: (file: File) => Promise<void>;
  saveState: 'saved' | 'saving' | 'dirty' | 'error';
}

const CUTS: GemstoneCut[] = ['round', 'oval', 'emerald', 'pear', 'princess', 'cushion', 'marquise', 'heart'];
const SETTING_TYPES: SettingType[] = ['prong', 'bezel', 'pave', 'channel', 'halo', 'tension'];
const BAND_PROFILES: BandProfile[] = ['court', 'flat', 'knife', 'dshape', 'cathedral', 'split'];
const CHAIN_STYLES: ChainStyle[] = ['cable', 'curb', 'box', 'figaro', 'snake', 'pearl'];
const EARRING_STYLES: EarringStyle[] = ['stud', 'hoop', 'drop', 'chandelier', 'huggie'];
const BRACELET_STYLES: BraceletStyle[] = ['tennis', 'bangle', 'link', 'beaded', 'cuff'];
const CLASP_TYPES: ClaspType[] = ['box', 'lobster', 'toggle', 'magnetic', 'butterfly', 'leverback', 'hook'];

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({
  design,
  catalog,
  settings,
  onUpdateDesign,
  onDuplicateDesign,
  onOpenSpecs,
  onOpenExport,
  onImportJson,
  saveState,
}) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `ws-metal-${uid}`;

  const [viewMode, setViewMode] = useState<'2d' | '3d' | 'split'>('2d');
  const [rightTab, setRightTab] = useState<'parameters' | 'layers' | 'finish'>('parameters');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showGrid, setShowGrid] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(settings.gridSnap);
  const [panTool, setPanTool] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [newVariantName, setNewVariantName] = useState('');

  // Undo / Redo stacks holding JSON snapshots of DesignRecord
  const [past, setPast] = useState<DesignRecord[]>([]);
  const [future, setFuture] = useState<DesignRecord[]>([]);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<{
    type: 'comp' | 'pan';
    startX: number;
    startY: number;
    origins: Record<string, { x: number; y: number }>;
    startPan: { x: number; y: number };
  } | null>(null);

  // Reset history when switching active design ID
  const lastDesignId = useRef(design.id);
  useEffect(() => {
    if (lastDesignId.current !== design.id) {
      lastDesignId.current = design.id;
      setPast([]);
      setFuture([]);
      setSelectedIds([]);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  }, [design.id]);

  const commitChange = useCallback(
    (updater: (curr: DesignRecord) => DesignRecord, immediate = false) => {
      setPast((p) => [...p.slice(-24), design]);
      setFuture([]);
      const next = updater(design);
      onUpdateDesign(next, immediate);
    },
    [design, onUpdateDesign]
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [design, ...f.slice(0, 24)]);
    onUpdateDesign(previous);
  }, [past, design, onUpdateDesign]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-24), design]);
    onUpdateDesign(next);
  }, [future, design, onUpdateDesign]);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Delete
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
