import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

export type ActionTileTone = 'primary' | 'accent' | 'success' | 'warning' | 'neutral';

type ActionTileProps = {
  icon: ReactNode;
  label: string;
  hint?: string;
  tone?: ActionTileTone;
  highlighted?: boolean;
  disabled?: boolean;
  to?: string;
  linkState?: unknown;
  onClick?: () => void;
};

// Tarjeta de acción con icono: reemplaza los botones pequeños del pie de los paneles.
export function ActionTile({
  icon,
  label,
  hint,
  tone = 'neutral',
  highlighted = false,
  disabled = false,
  to,
  linkState,
  onClick,
}: ActionTileProps) {
  const hintId = useId();
  const className = [
    'vm-tile',
    `vm-tile--${tone}`,
    highlighted ? 'vm-tile--highlighted' : '',
    disabled ? 'vm-tile--disabled' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      <span className="vm-tile__icon" aria-hidden="true">{icon}</span>
      <span className="vm-tile__label">{label}</span>
      {hint && <span id={hintId} className="vm-tile__hint">{hint}</span>}
    </>
  );

  if (to && !disabled) {
    return <Link className={className} to={to} state={linkState} aria-label={label} aria-describedby={hint ? hintId : undefined}>{content}</Link>;
  }

  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      aria-describedby={hint ? hintId : undefined}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : onClick}
    >
      {content}
    </button>
  );
}
