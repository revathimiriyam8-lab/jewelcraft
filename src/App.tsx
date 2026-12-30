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
