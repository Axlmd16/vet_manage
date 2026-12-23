import { BoxIcon, PlusIcon } from '../../../common/components/icons';
import { ClipboardCheckIcon, PaperclipIcon, UploadIcon } from './attention-icons';

export type ExtraKey = 'procedures' | 'supplies' | 'files';

type Props = {
  tab: ExtraKey;
  onTabChange: (tab: ExtraKey) => void;
};

const TABS: { key: ExtraKey; label: string; icon: typeof BoxIcon }[] = [
  { key: 'procedures', label: 'Procedimientos', icon: ClipboardCheckIcon },
  { key: 'supplies', label: 'Insumos', icon: BoxIcon },
  { key: 'files', label: 'Archivos', icon: PaperclipIcon },
];

// Las tres secciones llegan en los siguientes sprints; hoy se muestran como pestañas sin datos.
export function AttentionExtras({ tab, onTabChange }: Props) {
  return (
    <section className="ca-card ca-extras" id="ca-extras" aria-label="Procedimientos, insumos y archivos">
      <div className="ca-tabs" role="tablist" aria-label="Complementos de la atención">
        {TABS.map(({ key, label, icon: TabIcon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            id={`ca-tab-${key}`}
            aria-selected={tab === key}
            aria-controls={`ca-panel-${key}`}
            className={`ca-tab${tab === key ? ' is-active' : ''}`}
            onClick={() => onTabChange(key)}
          >
            <TabIcon size={16} />
            {label}
            <span className="ca-card__count vm-table__num">0</span>
          </button>
        ))}
      </div>

      <div className="ca-extras__panel" role="tabpanel" id={`ca-panel-${tab}`} aria-labelledby={`ca-tab-${tab}`}>
        <span className="ca-soon-tag">Próximamente</span>
        {tab === 'procedures' ? (
          <button type="button" className="ca-addtile" disabled>
            <PlusIcon size={17} />
            Agregar procedimiento
          </button>
        ) : null}
        {tab === 'supplies' ? (
          <button type="button" className="ca-addtile" disabled>
            <PlusIcon size={17} />
            Agregar insumo
          </button>
        ) : null}
        {tab === 'files' ? (
          <button type="button" className="ca-addtile ca-addtile--tall" disabled>
            <UploadIcon size={20} />
            Adjuntar examen o imagen
          </button>
        ) : null}
      </div>
    </section>
  );
}
