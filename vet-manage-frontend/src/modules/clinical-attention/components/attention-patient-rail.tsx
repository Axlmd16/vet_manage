import { Link } from 'react-router-dom';
import { InfoIcon } from '../../../common/components/icons';
import { GENDER_LABELS, type PatientSearchItem } from '../../pets/types';
import { formatPatientAge } from '../../pets/utils/patient-age';
import type { ClinicalAttentionContext } from '../../scheduling/appointments/types';
import { formatAppointmentDate, type ProgressStep } from '../attention-rules';
import { CalendarDayIcon, ChevronRightIcon, FileIcon } from './attention-icons';
import { UserIcon } from '../../../common/components/icons';

type Props = {
  context: ClinicalAttentionContext;
  patientDetail: PatientSearchItem | null;
  antecedents: string | null;
  canReadHistory: boolean;
  canReadClients: boolean;
  blockedReason: string;
  steps: ProgressStep[];
  onSelectStep: (key: ProgressStep['key']) => void;
};

function patientStatusLabel(status: string): string {
  if (status === 'ACTIVE') return 'Paciente activo';
  if (status === 'INACTIVE') return 'Paciente inactivo';
  return 'Dado de baja';
}

export function AttentionPatientRail({
  context,
  patientDetail,
  antecedents,
  canReadHistory,
  canReadClients,
  blockedReason,
  steps,
  onSelectStep,
}: Props) {
  const historyUrl = `/pets/${context.patient.id}?tab=historia`;
  const showAntecedents = !blockedReason && Boolean(context.clinicalHistory && antecedents);
  const history = context.clinicalHistory;

  return (
    <>
      <section className="ca-patient" aria-label="Paciente en atención">
        <div className="ca-patient__identity">
          <span className="ca-patient__avatar" aria-hidden="true">
            {context.patient.name.trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <h1>{context.patient.name}</h1>
            <p>
              {patientDetail
                ? `${patientDetail.species.name} · ${patientDetail.breed.name} · ${GENDER_LABELS[patientDetail.gender]}`
                : patientStatusLabel(context.patient.status)}
            </p>
          </div>
        </div>

        {patientDetail ? (
          <div className="ca-patient__metrics">
            <div>
              <span>Edad</span>
              <strong>{formatPatientAge(patientDetail.birthDate)}</strong>
            </div>
            <div>
              <span>Peso</span>
              <strong className="vm-table__num">{patientDetail.weightKg} kg</strong>
            </div>
          </div>
        ) : null}

        {blockedReason ? (
          <div className="ca-callout ca-callout--danger" role="alert">
            <InfoIcon size={16} />
            <div className="ca-callout__copy">
              <span>{blockedReason}</span>
              {!history ? (
                <Link to={historyUrl} className="vm-btn vm-btn--secondary vm-btn--sm">
                  Registrar historia clínica
                </Link>
              ) : null}
            </div>
          </div>
        ) : showAntecedents ? (
          <div className="ca-callout ca-callout--info" role="note">
            <span className="ca-callout__icon" aria-hidden="true">
              <InfoIcon size={15} />
            </span>
            <div className="ca-callout__copy">
              <span>
                <strong>Antecedentes</strong>
              </span>
              <span>{antecedents}</span>
              {canReadHistory ? (
                <Link to={historyUrl} className="ca-callout__link">
                  Ver historia
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}

        <dl className="ca-patient__rows">
          <div className="ca-row">
            <span className="ca-row__icon" aria-hidden="true">
              <CalendarDayIcon size={16} />
            </span>
            <div className="ca-row__copy">
              <dt>Cita</dt>
              <dd className="vm-table__num">{formatAppointmentDate(context.appointmentDate)}</dd>
            </div>
          </div>

          {canReadClients && patientDetail ? (
            <Link
              to="/clients"
              state={{ openIdentification: patientDetail.client.identification }}
              className="ca-row ca-row--link"
              aria-label={`Ver propietario ${context.client.name}`}
            >
              <span className="ca-row__icon" aria-hidden="true">
                <UserIcon size={16} />
              </span>
              <span className="ca-row__copy">
                <span className="ca-row__label">Propietario</span>
                <span className="ca-row__value">{context.client.name}</span>
              </span>
              <ChevronRightIcon size={14} />
            </Link>
          ) : (
            <div className="ca-row">
              <span className="ca-row__icon" aria-hidden="true">
                <UserIcon size={16} />
              </span>
              <div className="ca-row__copy">
                <dt>Propietario</dt>
                <dd>{context.client.name}</dd>
              </div>
            </div>
          )}

          {history && canReadHistory ? (
            <Link to={historyUrl} className="ca-row ca-row--link">
              <span className="ca-row__icon" aria-hidden="true">
                <FileIcon size={16} />
              </span>
              <span className="ca-row__copy">
                <span className="ca-row__label">Historia clínica</span>
                <span className="ca-row__value vm-table__num">{history.historyNumber}</span>
              </span>
              <ChevronRightIcon size={14} />
            </Link>
          ) : (
            <div className="ca-row">
              <span className="ca-row__icon" aria-hidden="true">
                <FileIcon size={16} />
              </span>
              <div className="ca-row__copy">
                <dt>Historia clínica</dt>
                <dd className="vm-table__num">{history ? history.historyNumber : 'Sin historia clínica'}</dd>
              </div>
            </div>
          )}
        </dl>
      </section>

      <nav className="ca-progress" aria-label="Progreso de la atención">
        <h2 className="ca-progress__title">Progreso de la atención</h2>
        <ul>
          {steps.map((step) => (
            <li key={step.key}>
              <button type="button" className="ca-step" onClick={() => onSelectStep(step.key)}>
                <span className={`ca-step__mark ca-step__mark--${step.state}`} aria-hidden="true">
                  {step.state === 'done' ? '✓' : step.state === 'warn' ? '!' : ''}
                </span>
                <span className="ca-step__label">{step.label}</span>
                <span className="ca-step__detail">{step.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
