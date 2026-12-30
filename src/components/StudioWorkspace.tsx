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
    if (!selectedComp) return;
    commitChange((curr) => ({
      ...curr,
      components: curr.components.map((c) => (c.id === selectedComp.id ? { ...c, ...patch } : c)),
    }));
  };

  const alignSelected = (axis: 'cx' | 'cy') => {
    if (selectedIds.length === 0) return;
    commitChange((curr) => ({
      ...curr,
      components: curr.components.map((c) =>
        selectedIds.includes(c.id) ? { ...c, [axis === 'cx' ? 'x' : 'y']: 0 } : c
      ),
    }));
  };

  const groupSelected = () => {
    if (selectedIds.length < 2) return;
    const gid = `grp-${Date.now().toString(36)}`;
    commitChange((curr) => ({
      ...curr,
      components: curr.components.map((c) => (selectedIds.includes(c.id) ? { ...c, groupId: gid } : c)),
    }));
  };

  const ungroupSelected = () => {
    const gids = new Set(
      design.components.filter((c) => selectedIds.includes(c.id) && c.groupId).map((c) => c.groupId!)
    );
    if (gids.size === 0) return;
    commitChange((curr) => ({
      ...curr,
      components: curr.components.map((c) => (c.groupId && gids.has(c.groupId) ? { ...c, groupId: null } : c)),
    }));
  };

  const shiftLayer = (id: string, delta: number) => {
    commitChange((curr) => ({
      ...curr,
      components: curr.components.map((c) => (c.id === id ? { ...c, zIndex: Math.max(0, c.zIndex + delta) } : c)),
    }));
  };

  const deleteSelected = () => {
    if (selectedIds.length === 0) return;
    commitChange((curr) => ({
      ...curr,
      components: curr.components.filter((c) => !selectedIds.includes(c.id)),
    }));
    setSelectedIds([]);
  };

  // Variants
  const saveNewVariant = () => {
    const label = newVariantName.trim() || `Variant ${design.variants.length + 1}`;
    const vId = `v-${Date.now().toString(36)}`;
    const primaryStoneId =
      design.category === 'ring'
        ? design.params.ring.stoneId
        : design.category === 'necklace'
          ? design.params.necklace.pendantStoneId
          : design.category === 'earring'
            ? design.params.earring.stoneId
            : design.params.bracelet.stoneId;
    const primaryCut =
      design.category === 'ring'
        ? design.params.ring.stoneCut
        : design.category === 'necklace'
          ? design.params.necklace.pendantCut
          : design.category === 'earring'
            ? design.params.earring.stoneCut
            : design.params.bracelet.stoneCut;

    const variant: DesignVariant = {
      id: vId,
      name: label,
      metalId: design.metalId,
      finishId: design.finishId,
      primaryStoneId,
      primaryCut,
      metalTintShift: design.metalTintShift,
      glossOverride: design.glossOverride,
      highlightIntensity: design.highlightIntensity,
      params: JSON.parse(JSON.stringify(design.params)),
      components: JSON.parse(JSON.stringify(design.components)),
      createdAt: new Date().toISOString(),
    };
    setNewVariantName('');
    commitChange(
      (curr) => ({
        ...curr,
        variants: [...curr.variants, variant],
        activeVariantId: vId,
      }),
      true
    );
  };

  const activateVariant = (v: DesignVariant) => {
    commitChange(
      (curr) => ({
        ...curr,
        activeVariantId: v.id,
        metalId: v.metalId,
        finishId: v.finishId,
        metalTintShift: v.metalTintShift,
        glossOverride: v.glossOverride,
        highlightIntensity: v.highlightIntensity,
        params: JSON.parse(JSON.stringify(v.params)),
        components: JSON.parse(JSON.stringify(v.components)),
      }),
      true
    );
  };

  const renderCategoryUnderlay = () => {
    if (design.category === 'ring') {
      const r = design.params.ring;
      const stone = getStone(r.stoneId);
      const bandW = Math.max(8, r.bandWidthMm * 3.1);
      const innerR = 54 + (r.ringSizeUs - 6.5) * 2.1;
      const sRx = r.stoneSizeMm * (r.stoneCut === 'emerald' || r.stoneCut === 'pear' || r.stoneCut === 'marquise' ? 2.1 : 2.35);
      const sRy = r.stoneSizeMm * (r.stoneCut === 'oval' || r.stoneCut === 'pear' || r.stoneCut === 'marquise' ? 2.95 : 2.35);
      return (
        <g opacity="0.92" pointerEvents="none">
          <ellipse cx="0" cy={innerR * 0.2 + 12} rx={innerR + bandW * 0.4} ry={innerR * 0.85} fill="none" stroke={`url(#${gradId})`} strokeWidth={bandW} />
          <ellipse cx="0" cy={innerR * 0.2 + 12} rx={innerR - bandW * 0.08} ry={innerR * 0.85 - bandW * 0.46} fill="none" stroke={shHex} strokeWidth="1.1" opacity="0.5" />
          {r.milgrain && (
            <ellipse cx="0" cy={innerR * 0.2 + 12} rx={innerR + bandW * 0.84} ry={innerR * 0.85 + bandW * 0.34} fill="none" stroke={hiHex} strokeWidth="1.1" strokeDasharray="2 3" />
          )}
          <g transform={`translate(0, ${-innerR * 0.68 + 12})`}>
            {r.settingType === 'halo' && (
              <path d={getGemstonePath(r.stoneCut, sRx + 8, sRy + 8)} fill={hiHex} stroke={shHex} strokeWidth="1.2" />
            )}
            {r.settingType === 'bezel' && (
              <path d={getGemstonePath(r.stoneCut, sRx + 5, sRy + 5)} fill={`url(#${gradId})`} stroke={shHex} strokeWidth="1.3" />
            )}
            <path d={getGemstonePath(r.stoneCut, sRx, sRy)} fill={stone.colorHex} stroke={stone.deepHex} strokeWidth="1.3" opacity={stone.opacity} />
            <path d={getGemstoneTablePath(r.stoneCut, sRx, sRy)} fill={stone.accentHex} opacity="0.48" />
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
    }
    if (design.category === 'necklace') {
      const n = design.params.necklace;
      const stone = getStone(n.pendantStoneId);
      const sR = Math.max(12, n.pendantSizeMm * 1.9);
      const sRy = n.pendantCut === 'pear' || n.pendantCut === 'oval' || n.pendantCut === 'marquise' ? sR * 1.3 : sR;
      return (
        <g opacity="0.9" pointerEvents="none">
          <path
            d="M -104 -86 C -92 14, -32 46, 0 46 C 32 46, 92 14, 104 -86"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={Math.max(2.6, n.chainThicknessMm * 1.8)}
            strokeLinecap="round"
            strokeDasharray={n.chainStyle === 'cable' ? '8 3' : n.chainStyle === 'pearl' ? '1 9' : 'none'}
          />
          <g transform="translate(0, 74)">
            <circle cx="0" cy="0" r={sR + 10} fill="none" stroke={`url(#${gradId})`} strokeWidth="3.6" />
            <path d={getGemstonePath(n.pendantCut, sR, sRy)} fill={stone.colorHex} stroke={stone.deepHex} strokeWidth="1.2" opacity={stone.opacity} />
            <path d={getGemstoneTablePath(n.pendantCut, sR, sRy)} fill={stone.accentHex} opacity="0.48" />
          </g>
        </g>
      );
    }
    if (design.category === 'earring') {
      const e = design.params.earring;
      const stone = getStone(e.stoneId);
      const sRx = Math.max(9, e.stoneSizeMm * 1.65);
      const sRy = e.stoneCut === 'pear' || e.stoneCut === 'oval' || e.stoneCut === 'marquise' ? sRx * 1.38 : sRx;
      const drawOne = (tx: number) => (
        <g key={tx} transform={`translate(${tx}, 0)`}>
          <circle cx="0" cy="-42" r="7" fill={`url(#${gradId})`} stroke={shHex} strokeWidth="1" />
          {e.style === 'hoop' || e.style === 'huggie' ? (
            <circle cx="0" cy="-6" r={Math.min(44, e.hoopDiameterMm * 1.85)} fill="none" stroke={`url(#${gradId})`} strokeWidth={Math.max(4, e.wireThicknessMm * 3)} />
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
      return <g pointerEvents="none">{e.mirrorPair ? [drawOne(-52), drawOne(52)] : drawOne(0)}</g>;
    }
    if (design.category === 'bracelet') {
      const b = design.params.bracelet;
      const stone = getStone(b.stoneId);
      const count = b.style === 'cuff' ? 2 : b.style === 'tennis' ? 9 : 7;
      const rx = 96;
      const ry = 54;
      return (
        <g pointerEvents="none">
          {b.style === 'cuff' ? (
            <path d="M 58 38 A 96 54 0 1 1 -58 38" fill="none" stroke={`url(#${gradId})`} strokeWidth={Math.max(10, b.widthMm * 1.3)} strokeLinecap="round" />
          ) : (
            <ellipse cx="0" cy="0" rx={rx} ry={ry} fill="none" stroke={`url(#${gradId})`} strokeWidth={Math.max(7, b.widthMm * 1.25)} />
          )}
          {Array.from({ length: count }).map((_, i) => {
            const ang = b.style === 'cuff' ? (i === 0 ? Math.PI * 0.28 : Math.PI * 0.72) : (i / count) * Math.PI * 2;
            const px = Math.cos(ang) * rx;
            const py = Math.sin(ang) * ry;
            return (
              <g key={i} transform={`translate(${px}, ${py})`}>
                <circle r="7.5" fill={`url(#${gradId})`} stroke={shHex} strokeWidth="0.9" />
                <circle r="5.5" fill={stone.colorHex} stroke={stone.deepHex} strokeWidth="0.8" />
              </g>
            );
          })}
        </g>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      {/* Top Design Header Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0 flex-1">
          <input
            aria-label="Design name"
            value={design.name}
            onChange={(e) => onUpdateDesign({ ...design, name: e.target.value })}
            className="heading-6 text-[var(--text-primary)] bg-transparent border border-transparent hover:border-[var(--border-subtle)] focus:border-[var(--border-accent)] rounded-lg px-2 py-1 min-w-[180px]"
          />
          <select
            aria-label="Jewelry category"
            value={design.category}
            onChange={(e) =>
              commitChange((curr) => ({ ...curr, category: e.target.value as JewelryCategory }), true)
            }
            className="caption-4 py-1.5 px-2.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] text-[var(--text-primary)] cursor-pointer"
          >
            {(['ring', 'necklace', 'earring', 'bracelet', 'custom'] as JewelryCategory[]).map((c) => (
              <option key={c} value={c}>
                {formatCategoryLabel(c)} designer
              </option>
            ))}
          </select>
          <span className="caption-5 text-[var(--text-tertiary)]">
            {saveState === 'saving'
              ? 'Saving changes'
              : saveState === 'error'
                ? 'Save failed. Check connection.'
                : saveState === 'dirty'
                  ? 'Unsaved edits'
                  : 'Autosaved'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => onUpdateDesign(design, true)} title="Save now">
            <FloppyDisk size={16} />
            <span>Save</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onDuplicateDesign(design)}>
            <Copy size={16} />
            <span>Duplicate</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
            <UploadSimple size={16} />
            <span>Import JSON</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportJson(f);
              e.target.value = '';
            }}
          />
          <Button variant="secondary" size="sm" onClick={onOpenSpecs}>
            <FileText size={16} />
            <span>Spec sheet</span>
          </Button>
          <Button variant="primary" size="sm" onClick={onOpenExport}>
            <Export size={16} />
            <span>Export</span>
          </Button>
        </div>
      </div>

      {/* Variants Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-primary)] px-4 py-2.5">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="caption-4 text-[var(--text-tertiary)] whitespace-nowrap">Variants:</span>
          {design.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => activateVariant(v)}
              className={[
                'px-3 py-1 rounded-md caption-4 whitespace-nowrap border transition-colors duration-300 cursor-pointer',
                v.id === design.activeVariantId
                  ? 'bg-[var(--action-primary)] text-[var(--text-inverted)] border-transparent'
                  : 'bg-transparent text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]',
              ].join(' ')}
            >
              {v.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newVariantName}
            onChange={(e) => setNewVariantName(e.target.value)}
            placeholder="Variant name"
            className="w-36 px-2.5 py-1 rounded-md bg-[var(--surface-canvas)] border border-[var(--border-primary)] caption-4 text-[var(--text-primary)]"
          />
          <Button variant="secondary" size="sm" onClick={saveNewVariant}>
            <Plus size={14} />
            <span>Save variant</span>
          </Button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left Compact Component Palette */}
        <aside className="xl:col-span-2 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-3">
          <p className="title-4 text-[var(--text-primary)] mb-2 px-1">Add components</p>
          <div className="grid grid-cols-2 xl:grid-cols-1 gap-1.5 max-h-[540px] overflow-y-auto">
            {catalog.components.slice(0, 10).map((lib) => (
              <button
                key={lib.id}
                type="button"
                onClick={() => handleAddComponent(lib)}
                className="text-left p-2 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--surface-primary-hover)] transition-colors duration-300 cursor-pointer"
              >
                <p className="caption-3 text-[var(--text-primary)] truncate">{lib.name}</p>
                <p className="caption-5 text-[var(--text-tertiary)] capitalize tabular-nums">
                  {lib.kind} · {lib.defaultWidthMm}×{lib.defaultHeightMm} mm
                </p>
              </button>
            ))}
          </div>
        </aside>

        {/* Center Canvas & 3D Preview */}
        <div className="xl:col-span-7 space-y-3">
          {/* Canvas Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] px-3 py-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--surface-secondary)]">
              {[
                { id: '2d', label: '2D Canvas' },
                { id: '3d', label: '3D Preview' },
                { id: 'split', label: 'Split' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id as '2d' | '3d' | 'split')}
                  className={[
                    'px-2.5 py-1 rounded-md caption-4 whitespace-nowrap cursor-pointer transition-colors duration-300 flex items-center gap-1',
                    viewMode === m.id
                      ? 'bg-[var(--surface-primary)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  {m.id === '3d' && <Cube size={14} />}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            {viewMode !== '3d' && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={past.length === 0}
                  title="Undo (Ctrl+Z)"
                  aria-label="Undo"
                  className="p-2 rounded-md hover:bg-[var(--surface-primary-hover)] disabled:opacity-35 cursor-pointer"
                >
                  <ArrowArcLeft size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={future.length === 0}
                  title="Redo (Ctrl+Y)"
                  aria-label="Redo"
                  className="p-2 rounded-md hover:bg-[var(--surface-primary-hover)] disabled:opacity-35 cursor-pointer"
                >
                  <ArrowArcRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setPanTool((p) => !p)}
                  title="Toggle pan tool"
                  aria-label="Toggle pan tool"
                  className={`p-2 rounded-md cursor-pointer ${
                    panTool ? 'bg-[var(--surface-primary-selected)] text-[var(--text-primary)]' : 'hover:bg-[var(--surface-primary-hover)]'
                  }`}
                >
                  <HandGrabbing size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((g) => !g)}
                  title="Toggle millimeter grid"
                  aria-label="Toggle grid"
                  className={`p-2 rounded-md cursor-pointer ${
                    showGrid ? 'bg-[var(--surface-primary-selected)] text-[var(--text-primary)]' : 'hover:bg-[var(--surface-primary-hover)]'
                  }`}
                >
                  <GridFour size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out"
                  className="p-2 rounded-md hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                >
                  <MagnifyingGlassMinus size={16} />
                </button>
                <span className="caption-5 tabular-nums w-10 text-center text-[var(--text-secondary)]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in"
                  className="p-2 rounded-md hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                >
                  <MagnifyingGlassPlus size={16} />
                </button>
              </div>
            )}
          </div>

          {/* 2D Canvas */}
          {(viewMode === '2d' || viewMode === 'split') && (
            <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--canvas-board)] overflow-hidden relative">
              <svg
                ref={svgRef}
                viewBox="0 0 400 300"
                className={`w-full block ${viewMode === 'split' ? 'h-[300px]' : 'h-[480px]'} ${
                  panTool ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                }`}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onWheel={(e) => {
                  if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    setZoom((z) => Math.max(0.6, Math.min(2.4, Number((z - e.deltaY * 0.002).toFixed(2)))));
                  }
                }}
                role="img"
                aria-label="Interactive jewelry design canvas"
              >
                <defs>
                  <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={hiHex} />
                    <stop offset="48%" stopColor={baseHex} />
                    <stop offset="100%" stopColor={shHex} />
                  </linearGradient>
                  <pattern id={`grid-${uid}`} width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="var(--canvas-grid)" strokeWidth="0.7" />
                  </pattern>
                </defs>

                {showGrid && <rect width="400" height="300" fill={`url(#grid-${uid})`} />}

                <g transform={`translate(${200 + pan.x}, ${150 + pan.y}) scale(${zoom})`}>
                  {showGrid && (
                    <g stroke="var(--canvas-grid-major)" strokeWidth="0.6" opacity="0.65">
                      <line x1="0" y1="-150" x2="0" y2="150" />
                      <line x1="-200" y1="0" x2="200" y2="0" />
                    </g>
                  )}

                  {/* Parametric Underlay matching Ring / Necklace / Earring / Bracelet settings */}
                  {renderCategoryUnderlay()}

                  {/* Interactive Draggable Component Layers */}
                  {[...design.components]
                    .filter((c) => c.visible)
                    .sort((a, b) => a.zIndex - b.zIndex)
                    .map((comp) => {
                      const cx = comp.x * 1.5;
                      const cy = comp.y * 1.3;
                      const rx = Math.max(4, comp.width * 0.9);
                      const ry = Math.max(4, comp.height * 0.9);
                      const isSel = selectedIds.includes(comp.id);

                      return (
                        <g
                          key={comp.id}
                          transform={`translate(${cx}, ${cy}) rotate(${comp.rotation})`}
                          onPointerDown={(e) => handleCompPointerDown(e, comp)}
                          style={{ cursor: comp.locked ? 'not-allowed' : panTool ? 'grab' : 'move' }}
                        >
                          {comp.kind === 'stone' || comp.kind === 'bead' ? (
                            <>
                              <path
                                d={getGemstonePath(comp.cut || 'round', rx, ry)}
                                fill={getStone(comp.gemstoneId).colorHex}
                                stroke={getStone(comp.gemstoneId).deepHex}
                                strokeWidth="1"
                                opacity={getStone(comp.gemstoneId).opacity}
                              />
                              <path
                                d={getGemstoneTablePath(comp.cut || 'round', rx, ry)}
                                fill={getStone(comp.gemstoneId).accentHex}
                                opacity="0.45"
                                pointerEvents="none"
                              />
                            </>
                          ) : (
                            <rect
                              x={-rx}
                              y={-ry}
                              width={rx * 2}
                              height={ry * 2}
                              rx={comp.kind === 'band' || comp.kind === 'link' ? Math.min(rx, ry) : Math.min(rx, ry) * 0.65}
                              fill={comp.kind === 'halo' ? 'none' : `url(#${gradId})`}
                              stroke={comp.kind === 'halo' ? hiHex : shHex}
                              strokeWidth={comp.kind === 'halo' ? 2.4 : 1.1}
                              opacity={comp.opacity ?? 0.6}
                            />
                          )}

                          {isSel && (
                            <rect
                              x={-rx - 4}
                              y={-ry - 4}
                              width={(rx + 4) * 2}
                              height={(ry + 4) * 2}
                              rx="4"
                              fill="none"
                              stroke="var(--border-accent)"
                              strokeWidth="1.4"
                              strokeDasharray="3 2"
                              pointerEvents="none"
                            />
                          )}
                        </g>
                      );
                    })}
                </g>
              </svg>

              {settings.showDimensionsOverlay && (
                <div className="px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--surface-primary)] flex flex-wrap items-center justify-between gap-2 caption-5 text-[var(--text-tertiary)] tabular-nums">
                  <span>{liveSpec.dimensionsSummary}</span>
                  <span>
                    Est. {liveSpec.estimatedMetalGrams} g {metal.name} · {liveSpec.totalStoneCount} stone{liveSpec.totalStoneCount === 1 ? '' : 's'} ({liveSpec.estimatedTotalCarats} ct conceptual)
                  </span>
                </div>
              )}
            </div>
          )}

          {/* 3D Interactive Preview */}
          {(viewMode === '3d' || viewMode === 'split') && (
            <Jewelry3DViewer
              design={design}
              materials={catalog.materials}
              finishes={catalog.finishes}
              gemstones={catalog.gemstones}
              heightClass={viewMode === 'split' ? 'h-[320px]' : 'h-[480px]'}
            />
          )}

          {/* Selected Component Quick Action Bar */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] px-4 py-2.5">
              <span className="caption-4 text-[var(--text-primary)]">
                {selectedIds.length === 1 && selectedComp
                  ? `Selected: ${selectedComp.label}`
                  : `${selectedIds.length} components selected`}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button variant="secondary" size="sm" onClick={() => alignSelected('cx')}>
                  Center X
                </Button>
                <Button variant="secondary" size="sm" onClick={() => alignSelected('cy')}>
                  Center Y
                </Button>
                <Button variant="secondary" size="sm" onClick={groupSelected} disabled={selectedIds.length < 2}>
                  <SelectionAll size={14} />
                  <span>Group</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={ungroupSelected}>
                  <SelectionSlash size={14} />
                  <span>Ungroup</span>
                </Button>
                <Button variant="error" size="sm" onClick={deleteSelected}>
                  <Trash size={14} />
                  <span>Remove</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right Parametric Inspector */}
        <aside className="xl:col-span-3 rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-4 space-y-4">
          <div className="flex gap-1 p-1 rounded-lg bg-[var(--surface-secondary)]">
            {[
              { id: 'parameters', label: 'Shape', icon: SlidersHorizontal },
              { id: 'finish', label: 'Material', icon: Cube },
              { id: 'layers', label: 'Layers', icon: Stack },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRightTab(tab.id as 'parameters' | 'finish' | 'layers')}
                className={[
                  'flex-1 py-1.5 px-2 rounded-md caption-4 transition-colors duration-300 cursor-pointer flex items-center justify-center gap-1',
                  rightTab === tab.id
                    ? 'bg-[var(--surface-primary)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                <tab.icon size={13} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {rightTab === 'parameters' && (
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {design.category === 'ring' && (
                <>
                  <RangeField
                    label="Ring size (US)"
                    value={design.params.ring.ringSizeUs}
                    min={4}
                    max={12}
                    step={0.5}
                    suffix={` (${ringSizeToDiameterMm(design.params.ring.ringSizeUs)} mm)`}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, ringSizeUs: v } } }))}
                  />
                  <RangeField
                    label="Band width"
                    value={design.params.ring.bandWidthMm}
                    min={1.5}
                    max={10}
                    step={0.1}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, bandWidthMm: v } } }))}
                  />
                  <RangeField
                    label="Band thickness"
                    value={design.params.ring.bandThicknessMm}
                    min={1.2}
                    max={3.5}
                    step={0.1}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, bandThicknessMm: v } } }))}
                  />
                  <SelectField
                    label="Band profile"
                    value={design.params.ring.profile}
                    options={BAND_PROFILES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, profile: v as BandProfile } } }))}
                  />
                  <SelectField
                    label="Setting style"
                    value={design.params.ring.settingType}
                    options={SETTING_TYPES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, settingType: v as SettingType } } }))}
                  />
                  <SelectField
                    label="Center gemstone"
                    value={design.params.ring.stoneId}
                    options={catalog.gemstones.map((g) => ({ value: g.id, label: g.name }))}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, stoneId: v } } }))}
                  />
                  <SelectField
                    label="Stone cut"
                    value={design.params.ring.stoneCut}
                    options={CUTS}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, stoneCut: v as GemstoneCut } } }))}
                  />
                  <RangeField
                    label="Center stone size"
                    value={design.params.ring.stoneSizeMm}
                    min={3}
                    max={14}
                    step={0.2}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, stoneSizeMm: v } } }))}
                  />
                  <div className="flex items-center justify-between pt-1">
                    <label htmlFor="milgrain-chk" className="caption-4 text-[var(--text-primary)]">
                      Milgrain edge detail
                    </label>
                    <input
                      id="milgrain-chk"
                      type="checkbox"
                      checked={design.params.ring.milgrain}
                      onChange={(e) =>
                        commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, milgrain: e.target.checked } } }))
                      }
                      className="w-4 h-4 accent-[var(--action-primary)] cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="accent-chk" className="caption-4 text-[var(--text-primary)]">
                      Shoulder accent stones
                    </label>
                    <input
                      id="accent-chk"
                      type="checkbox"
                      checked={design.params.ring.accentStones}
                      onChange={(e) =>
                        commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, accentStones: e.target.checked } } }))
                      }
                      className="w-4 h-4 accent-[var(--action-primary)] cursor-pointer"
                    />
                  </div>
                  <div>
                    <label htmlFor="ring-engraving" className="block caption-4 text-[var(--text-primary)] mb-1">
                      Inner band engraving note
                    </label>
                    <input
                      id="ring-engraving"
                      type="text"
                      maxLength={32}
                      value={design.params.ring.engraving}
                      onChange={(e) =>
                        commitChange((c) => ({ ...c, params: { ...c.params, ring: { ...c.params.ring, engraving: e.target.value } } }))
                      }
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] caption-2 text-[var(--text-primary)]"
                    />
                  </div>
                </>
              )}

              {design.category === 'necklace' && (
                <>
                  <SelectField
                    label="Chain style"
                    value={design.params.necklace.chainStyle}
                    options={CHAIN_STYLES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, necklace: { ...c.params.necklace, chainStyle: v as ChainStyle } } }))}
                  />
                  <RangeField
                    label="Chain length"
                    value={design.params.necklace.chainLengthIn}
                    min={14}
                    max={30}
                    step={1}
                    suffix=" in"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, necklace: { ...c.params.necklace, chainLengthIn: v } } }))}
                  />
                  <RangeField
                    label="Chain thickness"
                    value={design.params.necklace.chainThicknessMm}
                    min={1}
                    max={5}
                    step={0.1}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, necklace: { ...c.params.necklace, chainThicknessMm: v } } }))}
                  />
                  <SelectField
                    label="Clasp type"
                    value={design.params.necklace.claspType}
                    options={CLASP_TYPES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, necklace: { ...c.params.necklace, claspType: v as ClaspType } } }))}
                  />
                  <SelectField
                    label="Pendant stone"
                    value={design.params.necklace.pendantStoneId}
                    options={catalog.gemstones.map((g) => ({ value: g.id, label: g.name }))}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, necklace: { ...c.params.necklace, pendantStoneId: v } } }))}
                  />
                  <SelectField
                    label="Pendant cut"
                    value={design.params.necklace.pendantCut}
                    options={CUTS}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, necklace: { ...c.params.necklace, pendantCut: v as GemstoneCut } } }))}
                  />
                  <RangeField
                    label="Pendant stone size"
                    value={design.params.necklace.pendantSizeMm}
                    min={4}
                    max={18}
                    step={0.5}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, necklace: { ...c.params.necklace, pendantSizeMm: v } } }))}
                  />
                </>
              )}

              {design.category === 'earring' && (
                <>
                  <SelectField
                    label="Earring style"
                    value={design.params.earring.style}
                    options={EARRING_STYLES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, earring: { ...c.params.earring, style: v as EarringStyle } } }))}
                  />
                  <div className="flex items-center justify-between">
                    <label htmlFor="mirror-chk" className="caption-4 text-[var(--text-primary)]">
                      Mirror pair preview
                    </label>
                    <input
                      id="mirror-chk"
                      type="checkbox"
                      checked={design.params.earring.mirrorPair}
                      onChange={(e) =>
                        commitChange((c) => ({ ...c, params: { ...c.params, earring: { ...c.params.earring, mirrorPair: e.target.checked } } }))
                      }
                      className="w-4 h-4 accent-[var(--action-primary)] cursor-pointer"
                    />
                  </div>
                  <RangeField
                    label="Drop length"
                    value={design.params.earring.dropLengthMm}
                    min={10}
                    max={60}
                    step={1}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, earring: { ...c.params.earring, dropLengthMm: v } } }))}
                  />
                  <RangeField
                    label="Hoop diameter"
                    value={design.params.earring.hoopDiameterMm}
                    min={8}
                    max={40}
                    step={1}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, earring: { ...c.params.earring, hoopDiameterMm: v } } }))}
                  />
                  <SelectField
                    label="Stone"
                    value={design.params.earring.stoneId}
                    options={catalog.gemstones.map((g) => ({ value: g.id, label: g.name }))}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, earring: { ...c.params.earring, stoneId: v } } }))}
                  />
                  <SelectField
                    label="Stone cut"
                    value={design.params.earring.stoneCut}
                    options={CUTS}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, earring: { ...c.params.earring, stoneCut: v as GemstoneCut } } }))}
                  />
                  <SelectField
                    label="Backing"
                    value={design.params.earring.backingType}
                    options={CLASP_TYPES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, earring: { ...c.params.earring, backingType: v as ClaspType } } }))}
                  />
                </>
              )}

              {design.category === 'bracelet' && (
                <>
                  <SelectField
                    label="Bracelet style"
                    value={design.params.bracelet.style}
                    options={BRACELET_STYLES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, bracelet: { ...c.params.bracelet, style: v as BraceletStyle } } }))}
                  />
                  <RangeField
                    label="Wrist circumference"
                    value={design.params.bracelet.wristCircumferenceMm}
                    min={140}
                    max={210}
                    step={1}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, bracelet: { ...c.params.bracelet, wristCircumferenceMm: v } } }))}
                  />
                  <RangeField
                    label="Width"
                    value={design.params.bracelet.widthMm}
                    min={2}
                    max={18}
                    step={0.5}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, bracelet: { ...c.params.bracelet, widthMm: v } } }))}
                  />
                  <SelectField
                    label="Clasp type"
                    value={design.params.bracelet.claspType}
                    options={CLASP_TYPES}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, bracelet: { ...c.params.bracelet, claspType: v as ClaspType } } }))}
                  />
                  <SelectField
                    label="Stone"
                    value={design.params.bracelet.stoneId}
                    options={catalog.gemstones.map((g) => ({ value: g.id, label: g.name }))}
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, bracelet: { ...c.params.bracelet, stoneId: v } } }))}
                  />
                  <RangeField
                    label="Stone size"
                    value={design.params.bracelet.stoneSizeMm}
                    min={2}
                    max={10}
                    step={0.2}
                    suffix=" mm"
                    onChange={(v) => commitChange((c) => ({ ...c, params: { ...c.params, bracelet: { ...c.params.bracelet, stoneSizeMm: v } } }))}
                  />
                </>
              )}

              {selectedComp && (
                <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
                  <p className="title-4 text-[var(--text-primary)]">Selected element</p>
                  <RangeField
                    label="Width"
                    value={selectedComp.width}
                    min={3}
                    max={96}
                    step={1}
                    suffix=" mm"
                    onChange={(v) => updateSelectedComp({ width: v })}
                  />
                  <RangeField
                    label="Height"
                    value={selectedComp.height}
                    min={3}
                    max={96}
                    step={1}
                    suffix=" mm"
                    onChange={(v) => updateSelectedComp({ height: v })}
                  />
                  <RangeField
                    label="Rotation"
                    value={selectedComp.rotation}
                    min={-180}
                    max={180}
                    step={5}
                    suffix="°"
                    onChange={(v) => updateSelectedComp({ rotation: v })}
                  />
                </div>
              )}

              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <label htmlFor="design-notes" className="block caption-4 text-[var(--text-primary)] mb-1">
                  Atelier notes
                </label>
                <textarea
                  id="design-notes"
                  rows={3}
                  value={design.notes}
                  onChange={(e) => onUpdateDesign({ ...design, notes: e.target.value })}
                  placeholder="Proportions, inspiration, or bench review questions..."
                  className="w-full p-2.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] caption-2 text-[var(--text-primary)] resize-none"
                />
              </div>
            </div>
          )}

          {rightTab === 'finish' && (
            <div className="space-y-4">
              <div>
                <p className="caption-4 text-[var(--text-primary)] mb-2">Metal alloy</p>
                <div className="grid grid-cols-4 gap-2">
                  {catalog.materials.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      title={m.name}
                      onClick={() => commitChange((c) => ({ ...c, metalId: m.id }), true)}
                      className={`h-9 rounded-lg border cursor-pointer ${
                        design.metalId === m.id ? 'border-[var(--text-primary)] ring-1 ring-[var(--border-accent)]' : 'border-[var(--border-subtle)]'
                      }`}
                      style={{ backgroundColor: m.hex }}
                    />
                  ))}
                </div>
                <p className="caption-5 text-[var(--text-tertiary)] mt-1.5">{metal.name}</p>
              </div>

              <SelectField
                label="Surface finish"
                value={design.finishId}
                options={catalog.finishes.map((f) => ({ value: f.id, label: f.name }))}
                onChange={(v) => commitChange((c) => ({ ...c, finishId: v }), true)}
              />

              <RangeField
                label="Warmth tint shift"
                value={design.metalTintShift}
                min={-16}
                max={16}
                step={1}
                suffix=""
                onChange={(v) => commitChange((c) => ({ ...c, metalTintShift: v }))}
              />
              <RangeField
                label="Surface gloss"
                value={Math.round(design.glossOverride * 100)}
                min={10}
                max={100}
                step={2}
                suffix="%"
                onChange={(v) => commitChange((c) => ({ ...c, glossOverride: v / 100 }))}
              />
              <RangeField
                label="Highlight intensity"
                value={Number(design.highlightIntensity.toFixed(2))}
                min={0.5}
                max={1.5}
                step={0.05}
                suffix="×"
                onChange={(v) => commitChange((c) => ({ ...c, highlightIntensity: v }))}
              />

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <label htmlFor="snap-grid-chk" className="caption-4 text-[var(--text-primary)]">
                  Snap components to grid
                </label>
                <input
                  id="snap-grid-chk"
                  type="checkbox"
                  checked={snapToGrid}
                  onChange={(e) => setSnapToGrid(e.target.checked)}
                  className="w-4 h-4 accent-[var(--action-primary)] cursor-pointer"
                />
              </div>
            </div>
          )}

          {rightTab === 'layers' && (
            <div className="space-y-2 max-h-[480px] overflow-y-auto">
              {design.components.length === 0 ? (
                <div className="p-6 text-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)]">
                  <p className="caption-2 text-[var(--text-secondary)]">
                    No overlay components added yet. Choose a stone, setting, or motif from the left panel.
                  </p>
                </div>
              ) : (
                [...design.components]
                  .sort((a, b) => b.zIndex - a.zIndex)
                  .map((comp) => (
                    <div
                      key={comp.id}
                      onClick={() => setSelectedIds([comp.id])}
                      className={`p-2.5 rounded-lg border cursor-pointer transition-colors duration-200 ${
                        selectedIds.includes(comp.id)
                          ? 'bg-[var(--surface-primary-selected)] border-[var(--border-accent)]'
                          : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="caption-3 text-[var(--text-primary)] truncate">{comp.label}</p>
                          <p className="caption-5 text-[var(--text-tertiary)] capitalize tabular-nums">
                            {comp.kind} · z{comp.zIndex}
                            {comp.groupId ? ' · grouped' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              shiftLayer(comp.id, 1);
                            }}
                            title="Bring forward"
                            className="px-1.5 py-0.5 caption-5 rounded hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                          >
                            +
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              shiftLayer(comp.id, -1);
                            }}
                            title="Send back"
                            className="px-1.5 py-0.5 caption-5 rounded hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                          >
                            −
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitChange((curr) => ({
                                ...curr,
                                components: curr.components.map((c) => (c.id === comp.id ? { ...c, visible: !c.visible } : c)),
                              }));
                            }}
                            aria-label="Toggle visibility"
                            className="p-1 rounded hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                          >
                            {comp.visible ? <Eye size={14} /> : <EyeSlash size={14} />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitChange((curr) => ({
                                ...curr,
                                components: curr.components.map((c) => (c.id === comp.id ? { ...c, locked: !c.locked } : c)),
                              }));
                            }}
                            aria-label="Toggle lock"
                            className="p-1 rounded hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                          >
                            {comp.locked ? <Lock size={14} /> : <LockOpen size={14} />}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix: string;
  onChange: (value: number) => void;
}

const RangeField: React.FC<RangeFieldProps> = ({ label, value, min, max, step, suffix, onChange }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <span className="caption-4 text-[var(--text-primary)]">{label}</span>
      <span className="caption-5 text-[var(--text-secondary)] tabular-nums">
        {value}
        {suffix}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-[var(--action-primary)] cursor-pointer"
    />
  </div>
);

interface SelectFieldProps {
  label: string;
  value: string;
  options: Array<string | { value: string; label: string }>;
  onChange: (value: string) => void;
}

const SelectField: React.FC<SelectFieldProps> = ({ label, value, options, onChange }) => (
  <div>
    <label className="block caption-4 text-[var(--text-primary)] mb-1">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full py-1.5 px-2.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] caption-2 text-[var(--text-primary)] capitalize cursor-pointer"
    >
      {options.map((opt) =>
        typeof opt === 'string' ? (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ) : (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        )
      )}
    </select>
  </div>
);
