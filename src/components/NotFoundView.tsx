import React from 'react';
import { ArrowLeft } from '@phosphor-icons/react';
import { Button } from './ui/Button';

interface NotFoundViewProps {
  onReturn: () => void;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ onReturn }) => (
  <main className="min-h-screen bg-[var(--surface-canvas)] flex items-center justify-center p-6">
    <div className="max-w-md w-full rounded-2xl border border-[var(--border-primary)] bg-[var(--surface-primary)] p-8 text-center">
      <p className="caption-3 text-[var(--text-accent)] tabular-nums mb-2">404</p>
      <h1 className="heading-4 text-[var(--text-primary)]">Page not found</h1>
