import type { SelectHTMLAttributes } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export function Select({ id, label, error, className = '', children, ...props }: SelectProps) {
  const selectId = id || props.name;
  return (
    <label className="wmk-ui-field" htmlFor={selectId}>
      {label && <span className="wmk-ui-field-label">{label}</span>}
      <select {...props} id={selectId} className={['input', className].filter(Boolean).join(' ')} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={error ? `${selectId}-error` : props['aria-describedby']}>
        {children}
      </select>
      {error && <span id={`${selectId}-error`} className="wmk-ui-field-error" role="alert">{error}</span>}
    </label>
  );
}
