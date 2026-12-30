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
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  const metal = catalog.materials.find((m) => m.id === design.metalId) || catalog.materials[0];
  const finish = catalog.finishes.find((f) => f.id === design.finishId) || catalog.finishes[0];
  const getStone = (id?: string) => catalog.gemstones.find((g) => g.id === id) || catalog.gemstones[0];

  const baseHex = adjustHex(metal.hex, design.metalTintShift || 0);
  const hiHex = adjustHex(metal.highlightHex, design.metalTintShift || 0);
  const shHex = adjustHex(metal.shadowHex, design.metalTintShift || 0);

  const selectedComp = useMemo(
    () => design.components.find((c) => c.id === selectedIds[0]) || null,
    [design.components, selectedIds]
  );

  const liveSpec = useMemo(
    () => computeSpecification(design, catalog.materials, catalog.finishes, catalog.gemstones),
    [design, catalog.materials, catalog.finishes, catalog.gemstones]
  );

  // Convert client pointer to logical SVG board coordinates (-100..100)
  const clientToBoard = (clientX: number, clientY: number) => {
    const el = svgRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const vx = ((clientX - rect.left) / rect.width) * 400;
    const vy = ((clientY - rect.top) / rect.height) * 300;
    const worldX = (vx - 200 - pan.x) / zoom;
    const worldY = (vy - 150 - pan.y) / zoom;
    return { x: worldX / 1.5, y: worldY / 1.3 };
  };

  const handleCompPointerDown = (e: React.PointerEvent, comp: CanvasComponent) => {
    if (panTool || comp.locked) return;
    e.stopPropagation();
    const isMulti = e.shiftKey;
    let activeIds = selectedIds;
    if (comp.groupId) {
      const grouped = design.components.filter((c) => c.groupId === comp.groupId).map((c) => c.id);
      activeIds = grouped;
    } else if (isMulti) {
      activeIds = selectedIds.includes(comp.id)
        ? selectedIds.filter((id) => id !== comp.id)
        : [...selectedIds, comp.id];
    } else if (!selectedIds.includes(comp.id)) {
      activeIds = [comp.id];
    }
    setSelectedIds(activeIds);

    const pt = clientToBoard(e.clientX, e.clientY);
    const origins: Record<string, { x: number; y: number }> = {};
    design.components
      .filter((c) => activeIds.includes(c.id) && !c.locked)
      .forEach((c) => {
        origins[c.id] = { x: c.x, y: c.y };
      });
    dragRef.current = {
      type: 'comp',
      startX: pt.x,
      startY: pt.y,
      origins,
      startPan: pan,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (panTool || e.button === 1) {
      dragRef.current = {
        type: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origins: {},
        startPan: { ...pan },
      };
    } else {
      setSelectedIds([]);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.type === 'pan') {
      setPan({
        x: drag.startPan.x + (e.clientX - drag.startX) * 0.7,
        y: drag.startPan.y + (e.clientY - drag.startY) * 0.7,
      });
      return;
    }
    const pt = clientToBoard(e.clientX, e.clientY);
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;
    const step = settings.gridSizeMm || 2;
    const nextComponents = design.components.map((c) => {
      const origin = drag.origins[c.id];
      if (!origin) return c;
      let nx = origin.x + dx;
      let ny = origin.y + dy;
      if (snapToGrid) {
        nx = Math.round(nx / step) * step;
        ny = Math.round(ny / step) * step;
      }
      return {
        ...c,
        x: Math.max(-105, Math.min(105, nx)),
        y: Math.max(-90, Math.min(90, ny)),
      };
    });
    onUpdateDesign({ ...design, components: nextComponents });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleAddComponent = (lib: LibraryComponent) => {
    const newComp: CanvasComponent = {
      id: `cmp-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: lib.name,
      kind: lib.kind,
      x: 0,
      y: 0,
      width: lib.defaultWidthMm,
      height: lib.defaultHeightMm,
      rotation: 0,
      zIndex: design.components.length + 1,
      visible: true,
      locked: false,
      gemstoneId: lib.gemstoneId,
      cut: lib.cut,
      settingType: lib.settingType,
      shape: lib.shape,
    };
    commitChange((curr) => ({
      ...curr,
      components: [...curr.components, newComp],
    }));
    setSelectedIds([newComp.id]);
    setRightTab('layers');
  };

  const updateSelectedComp = (patch: Partial<CanvasComponent>) => {
