import type { ReactNode } from 'react';

export type IconButtonTone = 'neutral' | 'primary' | 'warning' | 'success' | 'danger';

type IconButtonProps = {
  icon: ReactNode;
  // Texto del tooltip y nombre accesible del botón.
  label: string;
  tone?: IconButtonTone;
  disabled?: boolean;
  onClick: () => void;
};

// Botón de solo icono para acciones de fila; el tooltip aparece al pasar el cursor o enfocar.
export function IconButton({ icon, label, tone = 'neutral', disabled = false, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      className={`vm-icon-btn vm-icon-btn--${tone}`}
      aria-label={label}
      data-tooltip={label}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}
