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
