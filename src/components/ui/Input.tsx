import type { InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ id, label, error, className = '', ...props }: InputProps) {
  const inputId = id || props.name;
  return (
    <label className="wmk-ui-field" htmlFor={inputId}>
      {label && <span className="wmk-ui-field-label">{label}</span>}
      <input {...props} id={inputId} className={['input', className].filter(Boolean).join(' ')} aria-invalid={error ? true : props['aria-invalid']} aria-describedby={error ? `${inputId}-error` : props['aria-describedby']} />
      {error && <span id={`${inputId}-error`} className="wmk-ui-field-error" role="alert">{error}</span>}
    </label>
  );
}
