import { Link } from 'react-router-dom';
import { ArrowLeftIcon } from './attention-icons';
import { StatusTag } from '../../../common/ui';
import { DownloadIcon, PencilIcon } from '../../prescriptions/components/prescription-icons';
import { appointmentStatusLabel, formatAppointmentDate } from '../attention-rules';

type CommonProps = {
  appointmentStatus: string;
  appointmentDate: string;
};

type ActiveProps = CommonProps & {
  mode: 'active';
  consultationReady: boolean;
  prescriptionDirty: boolean;
  saving: boolean;
  blocked: boolean;
  onBack: () => void;
  onCancel: () => void;
  onSave: () => void;
};

type FinishedProps = CommonProps & {
  mode: 'finished';
  historyUrl: string;
  canReadHistory: boolean;
  canExportPdf: boolean;
  generatingPdf: boolean;
  onCorrect: () => void;
  onGeneratePdf: () => void;
};

type Props = ActiveProps | FinishedProps;

export function AttentionTopbar(props: Props) {
  const isInProgress = props.appointmentStatus === 'EN_CURSO';

  return (
    <header className="ca-topbar">
      {props.mode === 'active' ? (
        <button
          type="button"
          className="vm-btn vm-btn--secondary vm-btn--sm ca-topbar__back"
          aria-label="Volver a citas"
          title="Volver a citas"
          onClick={props.onBack}
        >
          <ArrowLeftIcon size={16} />
        </button>
      ) : (
        <Link
          to="/appointments/appointments"
          className="vm-btn vm-btn--secondary vm-btn--sm ca-topbar__back"
          aria-label="Volver a citas"
          title="Volver a citas"
        >
          <ArrowLeftIcon size={16} />
        </Link>
      )}

      <div className="ca-topbar__copy">
        <p className="ca-topbar__title">Atención clínica</p>
        <p className="ca-topbar__sub vm-table__num">Cita del {formatAppointmentDate(props.appointmentDate)}</p>
      </div>

      <StatusTag tone={isInProgress ? 'success' : 'neutral'}>
        {appointmentStatusLabel(props.appointmentStatus)}
      </StatusTag>

      <div className="ca-topbar__actions" role="group" aria-label="Acciones de la atención clínica">
        {props.mode === 'active' ? (
          <>
            <button
              type="button"
              className="vm-btn vm-btn--secondary vm-btn--sm"
              disabled={props.saving}
              onClick={props.onCancel}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="vm-btn vm-btn--primary vm-btn--sm"
              disabled={props.saving || props.blocked || props.prescriptionDirty || !props.consultationReady}
              onClick={props.onSave}
            >
              {props.saving ? 'Guardando…' : 'Guardar Atención Clínica'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="vm-btn vm-btn--secondary vm-btn--sm" onClick={props.onCorrect}>
              <PencilIcon size={14} />
              Corregir
            </button>
            {props.canReadHistory ? (
              <Link className="vm-btn vm-btn--secondary vm-btn--sm" to={props.historyUrl}>
                Ver historia clínica
              </Link>
            ) : null}
            {props.canExportPdf ? (
              <button
                type="button"
                className="vm-btn vm-btn--primary vm-btn--sm"
                disabled={props.generatingPdf}
                onClick={props.onGeneratePdf}
              >
                <DownloadIcon size={15} />
                {props.generatingPdf ? 'Generando PDF…' : 'Generar PDF'}
              </button>
            ) : null}
          </>
        )}
      </div>
    </header>
  );
}
