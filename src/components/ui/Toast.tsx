import type { ReactNode } from 'react';

interface ToastProps {
  tone?: 'success' | 'error' | 'info';
  children: ReactNode;
}

export function Toast({ tone = 'info', children }: ToastProps) {
  const role = tone === 'error' ? 'alert' : 'status';
  return <div className={`wmk-ui-toast wmk-ui-toast-${tone}`} role={role} aria-live={tone === 'error' ? 'assertive' : 'polite'}>{children}</div>;
}
