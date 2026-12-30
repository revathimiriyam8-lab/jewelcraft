import React, { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { api, setAuthToken } from '../lib/api';
import type { StudioSettings, UserPublic } from '../types/jewelry';

interface AuthModalProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onAuthenticated: (user: UserPublic, settings: StudioSettings) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'register',
  onClose,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetAndSwitch = (next: 'login' | 'register') => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your full name to create your studio profile.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < (mode === 'register' ? 8 : 1)) {
      setError(
        mode === 'register'
          ? 'Use at least 8 characters for your password.'
          : 'Enter your password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ name: name.trim(), email: email.trim(), password })
          : await api.login({ email: email.trim(), password });
      setAuthToken(res.token);
      onAuthenticated(res.user, res.settings);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'register' ? 'Create your studio account' : 'Sign in to JewelCraft'}
      subtitle={
        mode === 'register'
          ? 'Save projects, custom variants, and specification sheets in your private workspace.'
          : 'Return to your saved jewelry concepts and specification library.'
      }
      maxWidth="sm"
    >
      <div className="flex gap-1 p-1 rounded-lg bg-[var(--surface-secondary)] mb-6">
        <button
          type="button"
          onClick={() => resetAndSwitch('register')}
          className={[
            'flex-1 py-2 px-3 rounded-md button-sm transition-colors duration-300 cursor-pointer',
            mode === 'register'
              ? 'bg-[var(--surface-primary)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          ].join(' ')}
        >
          Create account
        </button>
        <button
          type="button"
          onClick={() => resetAndSwitch('login')}
          className={[
            'flex-1 py-2 px-3 rounded-md button-sm transition-colors duration-300 cursor-pointer',
            mode === 'login'
              ? 'bg-[var(--surface-primary)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
          ].join(' ')}
        >
          Sign in
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {mode === 'register' && (
          <div>
            <label htmlFor="auth-name" className="block title-4 text-[var(--text-primary)] mb-2">
              Full name
            </label>
            <input
              id="auth-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Clara Bennett"
              className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] text-[var(--text-primary)] body-6 placeholder:text-[var(--text-tertiary)]"
              required
            />
          </div>
        )}

        <div>
          <label htmlFor="auth-email" className="block title-4 text-[var(--text-primary)] mb-2">
            Email address
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="clara@atelierbennett.com"
            className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] text-[var(--text-primary)] body-6 placeholder:text-[var(--text-tertiary)]"
            required
          />
        </div>

        <div>
          <label htmlFor="auth-password" className="block title-4 text-[var(--text-primary)] mb-2">
            Password
          </label>
          <input
            id="auth-password"
            type="password"
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter your password'}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-primary)] text-[var(--text-primary)] body-6 placeholder:text-[var(--text-tertiary)]"
            required
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-[var(--surface-error-subtle)] border border-[var(--border-error)] caption-2 text-[var(--text-error)]"
          >
            {error}
          </div>
        )}

        <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
          {submitting
            ? mode === 'register'
              ? 'Creating workspace'
              : 'Signing in'
            : mode === 'register'
              ? 'Create studio account'
              : 'Sign in to studio'}
        </Button>

        <p className="caption-5 text-[var(--text-tertiary)] text-center pt-1">
          Passwords are salted and hashed on the server. All designs stay private to your account.
        </p>
      </form>
    </Modal>
  );
};
