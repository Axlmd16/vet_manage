import { Link } from 'react-router-dom';
import {
  FileTextIcon,
  GenderIcon,
  HeartIcon,
  InfoIcon,
  PaletteIcon,
  PauseIcon,
  PawIcon,
  PencilIcon,
  PlayIcon,
  UserIcon,
} from '../../../common/components/icons';
import { ActionTile, PanelDangerCard, SidePanel } from '../../../common/ui';
import { GENDER_LABELS, REPRODUCTIVE_STATUS_LABELS, type PatientSearchItem } from '../types';
import { formatPatientAge } from '../utils/patient-age';
import { PatientStatusTag } from './patient-status-tag';

export type PatientSummaryPermissions = {
  canUpdate: boolean;
  canInactivate: boolean;
  canActivate: boolean;
  canDeactivate: boolean;
};

type PatientSummaryPanelProps = {
  patient: PatientSearchItem | null;
  permissions: PatientSummaryPermissions;
  onEdit: (patient: PatientSearchItem) => void;
  onInactivate: (patient: PatientSearchItem) => void;
  onActivate: (patient: PatientSearchItem) => void;
  onDeactivate: (patient: PatientSearchItem) => void;
  onClose: () => void;
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function PatientSummaryPanel({
  patient,
  permissions,
  onEdit,
  onInactivate,
  onActivate,
  onDeactivate,
  onClose,
}: PatientSummaryPanelProps) {
  if (!patient) return null;

  const isDeactivated = patient.status === 'DEACTIVATED';
  const clientDeactivated = patient.client.status === 'DEACTIVATED';
  const canEdit = permissions.canUpdate && !isDeactivated && !clientDeactivated;
  const canInactivate = permissions.canInactivate && patient.status === 'ACTIVE';
  const canActivate = permissions.canActivate && patient.status === 'INACTIVE' && patient.client.status === 'ACTIVE';
  const canDeactivate = permissions.canDeactivate && !isDeactivated;

  const activationBlockedReason = (() => {
    if (!permissions.canActivate || patient.status !== 'INACTIVE') return null;
    if (patient.client.status === 'DEACTIVATED') {
      return 'El cliente está dado de baja: este paciente no se puede activar.';
    }
    if (patient.client.status === 'INACTIVE') {
      return 'Active primero al cliente para poder activar a este paciente.';
    }
    return null;
  })();

  const header = (
    <div className="vm-detail-head">
      <span
        className={`vm-detail-head__avatar${isDeactivated ? ' vm-detail-head__avatar--muted' : ''}`}
        aria-hidden="true"
      >
        {patient.name.trim()[0]?.toUpperCase()}
      </span>
      <div className="vm-detail-head__text">
        <h2 className="vm-detail-head__name">{patient.name}</h2>
        <span className="vm-detail-head__sub">
          {patient.code} · {patient.species.name} · {patient.breed.name}
        </span>
        <PatientStatusTag status={patient.status} />
      </div>
    </div>
  );

  return (
    <SidePanel
      open
      onClose={onClose}
      ariaLabel={`Resumen de ${patient.name}`}
      className="vm-panel--wide"
      header={header}
    >
      <div className="vm-tiles" role="group" aria-label="Acciones del paciente">
        <ActionTile
          icon={<FileTextIcon size={18} />}
          highlighted
          label="Ficha clínica"
          hint="Historia y atenciones"
          to={`/pets/${patient.id}`}
        />
        {canEdit && (
          <ActionTile
            icon={<PencilIcon size={18} />}
            tone="primary"
            label="Editar datos"
            hint="Peso, talla, color…"
            onClick={() => onEdit(patient)}
          />
        )}
        {canInactivate && (
          <ActionTile
            icon={<PauseIcon size={18} />}
            tone="warning"
            label="Inactivar"
            hint="Deja de ser elegible"
            onClick={() => onInactivate(patient)}
          />
        )}
        {patient.status === 'INACTIVE' && permissions.canActivate && (
          <ActionTile
            icon={<PlayIcon size={18} />}
            tone="success"
            label="Activar"
            hint={canActivate ? 'Vuelve a estar disponible' : 'Primero activa al propietario'}
            disabled={!canActivate}
            onClick={() => onActivate(patient)}
          />
        )}
      </div>

      <div className="vm-metrics">
        <div>
          <span>Peso</span>
          <strong className="vm-table__num">{patient.weightKg} kg</strong>
        </div>
        <div>
          <span>Talla</span>
          <strong className="vm-table__num">{patient.heightCm} cm</strong>
        </div>
        <div>
          <span>Edad</span>
          <strong className="vm-table__num">{formatPatientAge(patient.birthDate)}</strong>
        </div>
      </div>

      {isDeactivated && (
        <div className="vm-callout vm-callout--muted" role="group" aria-label="Datos de la baja">
          <span className="vm-callout__icon"><InfoIcon size={16} /></span>
          <div className="vm-callout__copy">
            <strong>Paciente dado de baja el {formatDate(patient.deactivatedAt)}</strong>
            <span>Por {patient.deactivatedBy ?? '—'}. Motivo: {patient.deactivationReason ?? '—'}.</span>
          </div>
        </div>
      )}

      {activationBlockedReason && (
        <div className="vm-callout" role="note">
          <span className="vm-callout__icon"><InfoIcon size={16} /></span>
          <div className="vm-callout__copy"><span>{activationBlockedReason}</span></div>
        </div>
      )}

      <section className="vm-box" aria-label="Datos del paciente">
        <h3 className="vm-box__head">Datos del paciente</h3>
        <dl style={{ margin: 0 }}>
          <div className="vm-box__row">
            <span className="vm-box__row-icon"><PawIcon size={17} /></span>
            <div className="vm-box__row-copy">
              <dt>Especie y raza</dt>
              <dd>{patient.species.name} · {patient.breed.name}</dd>
            </div>
          </div>
          <div className="vm-box__row">
            <span className="vm-box__row-icon"><GenderIcon size={17} /></span>
            <div className="vm-box__row-copy">
              <dt>Sexo</dt>
              <dd>{GENDER_LABELS[patient.gender]}</dd>
            </div>
          </div>
          <div className="vm-box__row">
            <span className="vm-box__row-icon"><HeartIcon size={17} /></span>
            <div className="vm-box__row-copy">
              <dt>Reproductivo</dt>
              <dd>{REPRODUCTIVE_STATUS_LABELS[patient.reproductiveStatus]}</dd>
            </div>
          </div>
          <div className="vm-box__row">
            <span className="vm-box__row-icon"><PaletteIcon size={17} /></span>
            <div className="vm-box__row-copy">
              <dt>Color</dt>
              <dd>{patient.color ?? 'No registrado'}</dd>
            </div>
          </div>
        </dl>
        <Link
          className="vm-box__row vm-box__row--field"
          to="/clients"
          state={{ openIdentification: patient.client.identification }}
          aria-label={`Ver cliente ${patient.client.firstName} ${patient.client.lastName}`}
        >
          <span className="vm-box__row-icon vm-box__row-icon--accent"><UserIcon size={17} /></span>
          <span className="vm-box__row-copy">
            <span className="vm-box__row-label">Propietario</span>
            <span className="vm-box__row-value">{patient.client.firstName} {patient.client.lastName}</span>
          </span>
          <span className="vm-box__row-link">Ver cliente</span>
        </Link>
      </section>

      {canDeactivate && (
        <PanelDangerCard
          title="Dar de baja"
          description="Es definitivo: solo se podrá consultar su historia clínica."
          actionLabel="Dar de baja"
          onAction={() => onDeactivate(patient)}
        />
      )}
    </SidePanel>
  );
}
