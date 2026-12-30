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
      setDesigns((prev) => [res.design, ...prev]);
      setActiveDesignId(res.design.id);
      setStudioView('workspace');
      showToast(`Created ${res.design.name}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create design.', 'error');
    }
  };

  const handleCloneTemplate = async (tpl: DesignRecord) => {
    try {
      const res = await api.duplicateDesign(tpl.id, projects[0]?.id ?? null);
      setDesigns((prev) => [res.design, ...prev]);
      setActiveDesignId(res.design.id);
      setStudioView('workspace');
      showToast(`Cloned ${tpl.name} into your workspace.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not clone template.', 'error');
    }
  };

  const handleDuplicateDesign = async (design: DesignRecord) => {
    try {
      const res = await api.duplicateDesign(design.id, design.projectId);
      setDesigns((prev) => [res.design, ...prev]);
      setActiveDesignId(res.design.id);
      showToast(`Duplicated ${design.name}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not duplicate design.', 'error');
    }
  };

  const handleImportJson = async (file: File) => {
    if (file.size > 1_500_000) {
      showToast('Import failed. JSON file exceeds 1.5 MB.', 'error');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.importDesign(parsed);
      setDesigns((prev) => [res.design, ...prev]);
      setActiveDesignId(res.design.id);
      setStudioView('workspace');
      showToast(`Imported ${res.design.name}.`);
    } catch {
      showToast('Import failed. Select a valid JewelCraft JSON file.', 'error');
    }
  };

  const handleApplyGemstone = async (gemId: string, cut: GemstoneCut) => {
    if (!activeDesign) return;
    const updated: DesignRecord = {
      ...activeDesign,
      params: {
        ...activeDesign.params,
        ring: { ...activeDesign.params.ring, stoneId: gemId, stoneCut: cut },
        necklace: { ...activeDesign.params.necklace, pendantStoneId: gemId, pendantCut: cut },
        earring: { ...activeDesign.params.earring, stoneId: gemId, stoneCut: cut },
        bracelet: { ...activeDesign.params.bracelet, stoneId: gemId, stoneCut: cut },
      },
    };
    await handleUpdateDesign(updated, true);
    setStudioView('workspace');
    showToast('Gemstone applied to active design.');
  };

  const handleApplyMaterial = async (patch: Partial<DesignRecord>) => {
    if (!activeDesign) return;
    await handleUpdateDesign({ ...activeDesign, ...patch }, true);
    setStudioView('workspace');
    showToast('Metal and finish applied to active design.');
  };

  const handleApplySetting = async (settingType: SettingType, prongCount: 4 | 6 | 8) => {
    if (!activeDesign) return;
    const updated: DesignRecord = {
      ...activeDesign,
      params: {
        ...activeDesign.params,
        ring: { ...activeDesign.params.ring, settingType, prongCount },
        necklace: { ...activeDesign.params.necklace, settingType },
        earring: { ...activeDesign.params.earring, settingType },
      },
    };
    await handleUpdateDesign(updated, true);
    setStudioView('workspace');
    showToast(`Applied ${settingType} setting.`);
  };

  const handleInsertComponent = async (lib: LibraryComponent) => {
    if (!activeDesign) return;
    const nextComp = {
      id: `cmp-${Date.now().toString(36)}`,
      label: lib.name,
      kind: lib.kind,
      x: 0,
      y: 0,
      width: lib.defaultWidthMm,
      height: lib.defaultHeightMm,
      rotation: 0,
      zIndex: activeDesign.components.length + 1,
      visible: true,
      locked: false,
      gemstoneId: lib.gemstoneId,
      cut: lib.cut,
      settingType: lib.settingType,
      shape: lib.shape,
    };
    await handleUpdateDesign(
      { ...activeDesign, components: [...activeDesign.components, nextComp] },
      true
    );
    setStudioView('workspace');
    showToast(`Inserted ${lib.name} onto canvas.`);
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setProjects([]);
    setDesigns([]);
    setSavedSpecs([]);
    setActiveDesignId(null);
    setInStudio(false);
    setStudioView('dashboard');
    window.history.replaceState({}, '', '/');
  };

  if (notFound) {
    return (
      <NotFoundView
        onReturn={() => {
          setNotFound(false);
          window.history.replaceState({}, '', '/');
        }}
      />
    );
  }

  if (booting) {
    return (
      <div className="min-h-screen bg-[var(--surface-canvas)] p-8">
        <div className="max-w-[1200px] mx-auto space-y-6">
          <div className="h-12 rounded-xl skeleton-block w-64" />
          <div className="h-[420px] rounded-2xl skeleton-block w-full" />
        </div>
      </div>
    );
  }

  if (!inStudio || !user) {
    return (
      <>
        <LandingPage
          catalog={catalog}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
          isAuthenticated={Boolean(user)}
          onOpenAuth={(mode) => {
            setAuthMode(mode);
            setAuthModalOpen(true);
          }}
          onEnterStudio={() => {
            setInStudio(true);
            window.history.replaceState({}, '', '/studio');
          }}
        />
        <AuthModal
          open={authModalOpen}
          initialMode={authMode}
          onClose={() => setAuthModalOpen(false)}
          onAuthenticated={async (u, s) => {
            setUser(u);
            setSettings(s);
            setTheme(u.studioTheme || 'light');
            await loadWorkspaceData();
            setInStudio(true);
            setStudioView('dashboard');
            window.history.replaceState({}, '', '/studio');
          }}
        />
      </>
    );
  }

  const navItems: Array<{ id: StudioView; label: string; icon: React.ElementType }> = [
    { id: 'dashboard', label: 'Dashboard', icon: SquaresFour },
    { id: 'workspace', label: 'Design canvas', icon: Compass },
    { id: 'projects', label: 'Projects', icon: FolderOpen },
    { id: 'gallery', label: 'Gallery', icon: GridFour },
    { id: 'gemstones', label: 'Gemstones', icon: Diamond },
    { id: 'materials', label: 'Materials', icon: Palette },
    { id: 'settings-designer', label: 'Settings', icon: Swatches },
    { id: 'components', label: 'Components', icon: Cube },
    { id: 'specs', label: 'Specifications', icon: FileText },
    { id: 'export', label: 'Export studio', icon: Export },
    { id: 'profile', label: 'Profile', icon: GearSix },
  ];

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex w-60 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--surface-primary)] p-4 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setInStudio(false);
                window.history.replaceState({}, '', '/');
              }}
              className="title-1 font-semibold text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
            >
              JewelCraft
            </button>
          </div>

          <nav aria-label="Studio navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = studioView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setStudioView(item.id)}
                  className={[
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg button-sm text-left transition-colors duration-300 cursor-pointer whitespace-nowrap',
                    active
                      ? 'bg-[var(--surface-primary-selected)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] hover:text-[var(--text-primary)]',
                  ].join(' ')}
                >
                  <Icon size={18} weight={active ? 'fill' : 'regular'} className="shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 px-2">
          <div className="min-w-0">
            <p className="caption-3 text-[var(--text-primary)] truncate">{user.name}</p>
            <p className="caption-5 text-[var(--text-tertiary)] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)] cursor-pointer shrink-0"
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[var(--overlay-scrim)]" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] bg-[var(--surface-primary)] border-r border-[var(--border-primary)] p-4 flex flex-col justify-between z-10 overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between px-2">
                <span className="title-1 font-semibold text-[var(--text-primary)]">JewelCraft</span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close menu"
                  className="p-2 rounded-lg hover:bg-[var(--surface-primary-hover)] cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = studioView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setStudioView(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg button-sm text-left cursor-pointer ${
                        active
                          ? 'bg-[var(--surface-primary-selected)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-primary-hover)]'
                      }`}
                    >
                      <Icon size={18} weight={active ? 'fill' : 'regular'} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Mobile Top Header */}
        <header className="no-print lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-primary)]">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open studio navigation"
            className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[var(--surface-primary-hover)] cursor-pointer"
          >
            <List size={22} />
          </button>
          <span className="title-3 text-[var(--text-primary)]">JewelCraft</span>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label="Toggle theme"
            className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-[var(--surface-primary-hover)] cursor-pointer"
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {toast && (
            <div
              role="status"
              className={[
                'no-print mb-4 px-4 py-3 rounded-xl border caption-2 flex items-center justify-between gap-3',
                toast.kind === 'error'
                  ? 'bg-[var(--surface-error-subtle)] border-[var(--border-error)] text-[var(--text-error)]'
                  : 'bg-[var(--surface-success-subtle)] border-[var(--border-success)] text-[var(--text-success)]',
              ].join(' ')}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss message"
                className="cursor-pointer opacity-75 hover:opacity-100"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {studioView === 'dashboard' && (
            <DashboardView
              userName={user.name}
              projects={projects}
              designs={designs}
              templates={templates}
              catalog={catalog}
              onOpenDesign={(d) => {
                setActiveDesignId(d.id);
                setStudioView('workspace');
              }}
              onCreateDesign={handleCreateDesign}
              onCloneTemplate={handleCloneTemplate}
              onNavigate={(v) => setStudioView(v)}
            />
          )}

          {studioView === 'workspace' && activeDesign && (
            <StudioWorkspace
              design={activeDesign}
              catalog={catalog}
              settings={settings}
              saveState={saveState}
              onUpdateDesign={handleUpdateDesign}
              onDuplicateDesign={handleDuplicateDesign}
              onOpenSpecs={() => setStudioView('specs')}
              onOpenExport={() => setStudioView('export')}
              onImportJson={handleImportJson}
            />
          )}

          {studioView === 'workspace' && !activeDesign && (
            <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-10 text-center space-y-4">
              <h1 className="heading-5 text-[var(--text-primary)]">Start your first jewelry study</h1>
              <p className="body-6 text-[var(--text-secondary)]">
                Choose a category to launch the interactive 2D canvas and three dimensional studio preview.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {(['ring', 'necklace', 'earring', 'bracelet'] as JewelryCategory[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => handleCreateDesign(c)}
                    className="px-4 py-2 rounded-lg bg-[var(--action-primary)] text-[var(--text-inverted)] button-sm capitalize cursor-pointer"
                  >
                    New {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {studioView === 'projects' && (
            <ProjectLibraryView
              projects={projects}
              designs={designs}
              onCreateProject={async (payload) => {
                const res = await api.createProject(payload);
                setProjects((p) => [res.project, ...p]);
                showToast(`Created project ${res.project.name}.`);
              }}
              onUpdateProject={async (id, patch) => {
                const res = await api.updateProject(id, patch);
                setProjects((p) => p.map((x) => (x.id === id ? res.project : x)));
                showToast('Project updated.');
              }}
              onDuplicateProject={async (id) => {
                await api.duplicateProject(id);
                await loadWorkspaceData();
                showToast('Project duplicated.');
              }}
              onDeleteProject={async (id) => {
                await api.deleteProject(id);
                await loadWorkspaceData();
                showToast('Project removed.');
              }}
              onCreateDesign={handleCreateDesign}
              onOpenDesign={(d) => {
                setActiveDesignId(d.id);
                setStudioView('workspace');
              }}
              onDeleteDesign={async (id) => {
                await api.deleteDesign(id);
                setDesigns((d) => d.filter((x) => x.id !== id));
                if (activeDesignId === id) setActiveDesignId(null);
                showToast('Design removed.');
              }}
            />
          )}

          {studioView === 'gallery' && (
            <DesignGalleryView
              templates={templates}
              designs={designs}
              catalog={catalog}
              onCloneTemplate={handleCloneTemplate}
              onOpenDesign={(d) => {
                setActiveDesignId(d.id);
                setStudioView('workspace');
              }}
            />
          )}

          {studioView === 'gemstones' && (
            <GemstoneLibraryView
              catalog={catalog}
              activeDesign={activeDesign}
              onApplyGemstone={handleApplyGemstone}
            />
          )}

          {studioView === 'materials' && (
            <MaterialStudioView
              catalog={catalog}
              activeDesign={activeDesign}
              onApplyMaterial={handleApplyMaterial}
            />
          )}

          {studioView === 'settings-designer' && (
            <SettingDesignerView
              activeDesign={activeDesign}
              onApplySetting={handleApplySetting}
            />
          )}

          {studioView === 'components' && (
            <ComponentLibraryView
              catalog={catalog}
              activeDesign={activeDesign}
              onInsertComponent={handleInsertComponent}
            />
          )}

          {studioView === 'specs' && (
            <SpecificationSheetView
              design={activeDesign}
              catalog={catalog}
              savedSpecs={savedSpecs}
              onSaveSpec={async (designId) => {
                const res = await api.generateSpecification(designId);
                setSavedSpecs((prev) => [res.specification, ...prev.filter((s) => s.id !== res.specification.id)]);
              }}
              onOpenExport={() => setStudioView('export')}
            />
          )}

          {studioView === 'export' && (
            <ExportStudioView
              design={activeDesign}
              catalog={catalog}
              settings={settings}
            />
          )}

          {studioView === 'profile' && (
            <ProfileSettingsView
              user={user}
              settings={settings}
              catalog={catalog}
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              onUserUpdated={setUser}
              onSettingsUpdated={setSettings}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>
    </div>
  );
}
