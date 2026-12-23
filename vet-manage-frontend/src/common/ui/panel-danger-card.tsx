import { TrashIcon } from '../components/icons';

type PanelDangerCardProps = {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
};

// Zona de acción definitiva al final de un panel: separada del resto y con aviso.
export function PanelDangerCard({ title, description, actionLabel, onAction }: PanelDangerCardProps) {
  return (
    <section className="vm-danger-card" aria-label={title}>
      <span className="vm-danger-card__icon" aria-hidden="true"><TrashIcon size={18} /></span>
      <div className="vm-danger-card__copy">
        <strong>{title}</strong>
        <span>{description}</span>
      </div>
      <button type="button" className="vm-btn vm-btn--danger" onClick={onAction}>
        {actionLabel}
      </button>
    </section>
  );
}
