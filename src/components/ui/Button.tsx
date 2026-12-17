import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'muted' | 'danger' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'btn btn-primary',
  muted: 'btn btn-muted',
  danger: 'btn wmk-logout-btn',
  ghost: 'btn btn-ghost',
};

export function Button({ variant = 'muted', leadingIcon, trailingIcon, className = '', children, type = 'button', ...props }: ButtonProps) {
  const classes = [variantClass[variant], className].filter(Boolean).join(' ');
  return (
    <button {...props} type={type} className={classes}>
      {leadingIcon}
      <span>{children}</span>
      {trailingIcon}
    </button>
  );
}
