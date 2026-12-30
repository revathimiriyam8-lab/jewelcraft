import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Cube,
  Diamond,
  Export,
  FileText,
  FolderOpen,
  GearSix,
  List,
  Moon,
  Palette,
  SquaresFour,
  Sun,
  Swatches,
  X,
  GridFour,
} from '@phosphor-icons/react';
import { api, setAuthToken } from './lib/api';
import {
  SEED_COMPONENTS,
  SEED_FINISHES,
  SEED_GEMSTONES,
  SEED_MATERIALS,
  SEED_PRESETS,
  createSeedTemplates,
  defaultDesignParams,
} from './lib/catalog';
import type {
  CatalogBundle,
  DesignRecord,
  GemstoneCut,
  JewelryCategory,
  LibraryComponent,
  ProjectRecord,
  SettingType,
  SpecificationRecord,
  StudioSettings,
  StudioView,
  UserPublic,
} from './types/jewelry';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { NotFoundView } from './components/NotFoundView';
import { StudioWorkspace } from './components/StudioWorkspace';
import {
  DashboardView,
  DesignGalleryView,
  ProjectLibraryView,
} from './components/ProjectAndGalleryViews';
import {
  ComponentLibraryView,
  GemstoneLibraryView,
  MaterialStudioView,
  SettingDesignerView,
} from './components/StudioLibraries';
import {
  ExportStudioView,
  ProfileSettingsView,
  SpecificationSheetView,
} from './components/SpecAndExportViews';

const DEFAULT_CATALOG: CatalogBundle = {
  materials: SEED_MATERIALS,
  finishes: SEED_FINISHES,
  gemstones: SEED_GEMSTONES,
  components: SEED_COMPONENTS,
  presets: SEED_PRESETS,
};

const DEFAULT_SETTINGS: StudioSettings = {
  userId: 'local',
  preferredUnit: 'mm',
  gridSnap: true,
  gridSizeMm: 2,
  showDimensionsOverlay: true,
  autosaveSeconds: 4,
  defaultBackdrop: 'ivory',
  updatedAt: new Date().toISOString(),
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [inStudio, setInStudio] = useState(false);
  const [studioView, setStudioView] = useState<StudioView>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [catalog, setCatalog] = useState<CatalogBundle>(DEFAULT_CATALOG);
  const [templates, setTemplates] = useState<DesignRecord[]>(() => createSeedTemplates());
  const [user, setUser] = useState<UserPublic | null>(null);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [designs, setDesigns] = useState<DesignRecord[]>([]);
  const [savedSpecs, setSavedSpecs] = useState<SpecificationRecord[]>([]);
  const [activeDesignId, setActiveDesignId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved');

  const autosaveTimer = useRef<number | null>(null);

  const showToast = useCallback((text: string, kind: 'success' | 'error' = 'success') => {
    setToast({ text, kind });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3800);
  }, []);

  // Apply .dark class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
  }, [theme]);

  const loadWorkspaceData = useCallback(async () => {
    const [pRes, dRes, sRes] = await Promise.all([
      api.getProjects(),
      api.getDesigns(),
      api.getSpecifications(),
    ]);
    setProjects(pRes.projects);
    setDesigns(dRes.designs);
    setSavedSpecs(sRes.specifications);
    if (dRes.designs.length > 0) {
      setActiveDesignId((curr) => curr || dRes.designs[0].id);
    }
  }, []);

  // Initial boot: catalog, templates, optional existing session, and 404 path check
  useEffect(() => {
    const pathname = window.location.pathname;
    if (pathname !== '/' && pathname !== '/studio' && !pathname.startsWith('/studio/')) {
      setNotFound(true);
    }

    (async () => {
      try {
        const [catRes, tplRes] = await Promise.all([api.getCatalog(), api.getTemplates()]);
        setCatalog(catRes);
        if (tplRes.templates.length > 0) setTemplates(tplRes.templates);
      } catch {
        // Fallback to bundled catalog if request fails transiently
      }

      try {
        const meRes = await api.me();
        setUser(meRes.user);
        setSettings(meRes.settings);
        setTheme(meRes.user.studioTheme || 'light');
        await loadWorkspaceData();
        if (window.location.pathname.startsWith('/studio')) {
          setInStudio(true);
        }
      } catch {
        // Visitor not yet signed in
      } finally {
        setBooting(false);
      }
    })();
  }, [loadWorkspaceData]);

  const activeDesign = designs.find((d) => d.id === activeDesignId) || designs[0] || null;

  const persistDesign = useCallback(
    async (updated: DesignRecord) => {
      setSaveState('saving');
      try {
        const res = await api.updateDesign(updated.id, updated);
        setDesigns((prev) => prev.map((d) => (d.id === res.design.id ? res.design : d)));
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    []
  );

  const handleUpdateDesign = useCallback(
    async (updated: DesignRecord, immediateSave = false) => {
      setDesigns((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      if (autosaveTimer.current) {
        window.clearTimeout(autosaveTimer.current);
        autosaveTimer.current = null;
      }
      if (immediateSave) {
        await persistDesign(updated);
      } else {
        setSaveState('dirty');
        autosaveTimer.current = window.setTimeout(() => {
          void persistDesign(updated);
        }, Math.max(1200, (settings.autosaveSeconds || 4) * 350));
      }
    },
    [persistDesign, settings.autosaveSeconds]
  );

  const handleCreateDesign = async (category: JewelryCategory, projectId?: string | null) => {
    try {
      const targetProject = projectId ?? projects[0]?.id ?? null;
      const res = await api.createDesign({
        name: `New ${category} concept`,
        category,
        projectId: targetProject,
        metalId: user?.defaultMetalId || 'metal-18k-yellow',
        finishId: user?.defaultFinishId || 'finish-high-polish',
        params: defaultDesignParams(),
        components: [],
      });
