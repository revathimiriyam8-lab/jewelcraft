import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'error';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  disabled,
  type = 'button',
  children,
  ...rest
}) => {
  const sizeClass =
    size === 'sm'
      ? 'button-sm py-2 px-3 min-h-[36px]'
      : size === 'lg'
        ? 'button-md py-3 px-5 min-h-[44px]'
        : 'button-sm py-2 px-3 min-h-[40px]';

  let variantStyle = '';
  if (variant === 'primary') {
    variantStyle =
      'bg-[var(--action-primary)] text-[var(--text-inverted)] border border-transparent hover:bg-[var(--action-primary-hover)] active:bg-[var(--action-primary-click)]';
  } else if (variant === 'secondary') {
    variantStyle =
      'bg-[var(--action-secondary)] text-[var(--text-primary)] border border-[var(--border-primary)] hover:bg-[var(--action-secondary-hover)] active:bg-[var(--action-secondary-click)]';
  } else if (variant === 'tertiary') {
    variantStyle =
      'bg-transparent text-[var(--text-primary)] border border-transparent hover:bg-[var(--surface-primary-hover)]';
  } else {
    variantStyle =
      'bg-[var(--surface-error-subtle)] text-[var(--text-error)] border border-[var(--border-error)] hover:opacity-90';
  }

  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-lg whitespace-nowrap shrink-0 cursor-pointer select-none',
        'transition-all duration-300 ease-atelier active:scale-[0.98]',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100',
        sizeClass,
        variantStyle,
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
};
