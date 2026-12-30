import React, { useMemo, useState } from 'react';
import { Copy, FolderOpen, Plus, Trash } from '@phosphor-icons/react';
import type {
  CatalogBundle,
  DesignRecord,
  JewelryCategory,
  ProjectRecord,
} from '../types/jewelry';
import { formatCategoryLabel } from '../lib/catalog';
import { DesignPreviewSvg } from './DesignPreviewSvg';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

interface DashboardProps {
  userName: string;
  projects: ProjectRecord[];
  designs: DesignRecord[];
  templates: DesignRecord[];
  catalog: CatalogBundle;
  onOpenDesign: (design: DesignRecord) => void;
  onCreateDesign: (category: JewelryCategory, projectId?: string | null) => Promise<void>;
  onCloneTemplate: (tpl: DesignRecord) => Promise<void>;
  onNavigate: (view: 'projects' | 'gallery' | 'workspace') => void;
}

export const DashboardView: React.FC<DashboardProps> = ({
  userName,
  projects,
  designs,
  templates,
  catalog,
  onOpenDesign,
  onCreateDesign,
  onCloneTemplate,
  onNavigate,
}) => {
  const uniqueMetals = new Set(designs.map((d) => d.metalId)).size;
  const totalComponents = designs.reduce((acc, d) => acc + d.components.length, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="heading-4 text-[var(--text-primary)]">
            Welcome back, {userName.split(' ')[0]}
          </h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Resume a recent jewelry study or start a fresh silhouette inside your atelier.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['ring', 'necklace', 'earring', 'bracelet'] as JewelryCategory[]).map((cat) => (
            <Button key={cat} variant="secondary" size="sm" onClick={() => onCreateDesign(cat)}>
              <Plus size={14} />
              <span className="capitalize">New {cat}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* Real Design Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active projects', value: projects.length },
          { label: 'Saved designs', value: designs.length },
          { label: 'Placed components', value: totalComponents },
          { label: 'Alloys explored', value: uniqueMetals },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5"
          >
            <p className="caption-4 text-[var(--text-tertiary)]">{stat.label}</p>
            <p className="heading-4 text-[var(--text-primary)] tabular-nums mt-2">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Recent Saved Designs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="heading-6 text-[var(--text-primary)]">Recent saved designs</h2>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="caption-4 text-[var(--text-accent)] hover:underline cursor-pointer"
          >
            Manage projects
          </button>
        </div>

        {designs.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-10 text-center">
            <h3 className="title-2 text-[var(--text-primary)]">No saved designs yet</h3>
            <p className="body-6 text-[var(--text-secondary)] mt-2 max-w-md mx-auto">
              Create a new ring, necklace, earring, or bracelet above, or clone one of the curated templates below.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {designs.slice(0, 6).map((des) => {
              const metal = catalog.materials.find((m) => m.id === des.metalId);
              return (
                <article
                  key={des.id}
                  onClick={() => onOpenDesign(des)}
                  className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] overflow-hidden cursor-pointer hover:border-[var(--border-strong)] transition-all duration-300"
                >
                  <div className="aspect-[4/3] bg-[var(--canvas-board)] border-b border-[var(--border-subtle)]">
                    <DesignPreviewSvg
                      design={des}
                      materials={catalog.materials}
                      finishes={catalog.finishes}
                      gemstones={catalog.gemstones}
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="title-2 text-[var(--text-primary)] truncate">{des.name}</h3>
                    <p className="caption-5 text-[var(--text-tertiary)] mt-1 tabular-nums">
                      {formatCategoryLabel(des.category)} · {metal?.name || 'Alloy'} · {des.variants.length} variant{des.variants.length === 1 ? '' : 's'}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Starter Templates */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="heading-6 text-[var(--text-primary)]">Curated heirloom templates</h2>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="caption-4 text-[var(--text-accent)] hover:underline cursor-pointer"
          >
            Browse full gallery
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {templates.slice(0, 3).map((tpl) => (
            <article
              key={tpl.id}
              className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[var(--canvas-board)] border-b border-[var(--border-subtle)]">
                <DesignPreviewSvg
                  design={tpl}
                  materials={catalog.materials}
                  finishes={catalog.finishes}
                  gemstones={catalog.gemstones}
                />
              </div>
              <div className="p-4 flex items-center justify-between gap-3 mt-auto">
                <div className="min-w-0">
                  <h3 className="title-3 text-[var(--text-primary)] truncate">{tpl.name}</h3>
                  <p className="caption-5 text-[var(--text-tertiary)]">{formatCategoryLabel(tpl.category)}</p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => onCloneTemplate(tpl)}>
                  Use template
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

interface ProjectLibraryProps {
  projects: ProjectRecord[];
  designs: DesignRecord[];
  onCreateProject: (payload: { name: string; description: string; category: JewelryCategory }) => Promise<void>;
  onUpdateProject: (id: string, patch: Partial<ProjectRecord>) => Promise<void>;
  onDuplicateProject: (id: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onCreateDesign: (category: JewelryCategory, projectId?: string | null) => Promise<void>;
  onOpenDesign: (design: DesignRecord) => void;
  onDeleteDesign: (id: string) => Promise<void>;
}

export const ProjectLibraryView: React.FC<ProjectLibraryProps> = ({
  projects,
  designs,
  onCreateProject,
  onUpdateProject,
  onDuplicateProject,
  onDeleteProject,
  onCreateDesign,
  onOpenDesign,
  onDeleteDesign,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<JewelryCategory>('ring');
  const [renaming, setRenaming] = useState<ProjectRecord | null>(null);
  const [renameVal, setRenameVal] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<ProjectRecord | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onCreateProject({ name: name.trim(), description: description.trim(), category });
    setName('');
    setDescription('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="heading-4 text-[var(--text-primary)]">Project library</h1>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Organize jewelry collections, duplicate project folders, and manage design relationships.
          </p>
        </div>
        <Button variant="primary" onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          <span>New project</span>
        </Button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-10 text-center">
          <FolderOpen size={32} className="mx-auto text-[var(--text-tertiary)] mb-3" />
          <h2 className="title-2 text-[var(--text-primary)]">No projects yet</h2>
          <p className="body-6 text-[var(--text-secondary)] mt-1">
            Create your first project to group related rings, necklaces, earrings, or bracelets.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {projects.map((proj) => {
            const attached = designs.filter((d) => d.projectId === proj.id);
            return (
              <article
                key={proj.id}
                className="rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-5 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div>
                    <h2 className="title-1 text-[var(--text-primary)]">{proj.name}</h2>
                    <p className="caption-5 text-[var(--text-tertiary)] mt-0.5 tabular-nums">
                      {formatCategoryLabel(proj.category)} · {proj.status} · {attached.length} design{attached.length === 1 ? '' : 's'}
                    </p>
                    {proj.description && (
                      <p className="body-6 text-[var(--text-secondary)] mt-2 max-w-2xl">
                        {proj.description}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="secondary" size="sm" onClick={() => onCreateDesign(proj.category, proj.id)}>
                      <Plus size={14} />
                      <span>Add design</span>
                    </Button>
                    <Button
                      variant="secondary"
