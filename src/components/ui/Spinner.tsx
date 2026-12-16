interface SpinnerProps {
  label?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function Spinner({ label = 'กำลังโหลด…', size = 'md' }: SpinnerProps) {
  return (
    <span className={`wmk-ui-spinner wmk-ui-spinner-${size}`} role="status" aria-label={label}>
      <span aria-hidden="true" />
      <span className="wmk-ui-spinner-label">{label}</span>
    </span>
  );
}
