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
