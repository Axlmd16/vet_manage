import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../../../infrastructure/api/http-client';
import { useToast } from '../../../common/components/toast-context';
import { useAuth } from '../../auth/auth-context';
import { PrescriptionModal } from '../../prescriptions/components/prescription-modal';
import { appointmentsApi } from './appointments-api';
import type { ClinicalAttentionContext } from './types';
import './appointments.css';

const REASON_MIN = 10;
const REASON_MAX = 200;
const DIAGNOSIS_MAX = 700;
const OBS_MAX = 200;
const OBS_WORDS_MAX = 100;

function countWords(value: string) {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function reasonError(value: string) {
  const text = value.trim();
  if (!text) return 'La razón de cita es obligatoria';
  if (text.length < REASON_MIN || text.length > REASON_MAX) return 'Limite de caracteres superado en Razón de cita';
  return '';
}

function diagnosisError(value: string) {
  const text = value.trim();
  if (!text) return 'El diagnóstico es obligatorio';
  if (text.length > DIAGNOSIS_MAX) return 'El diagnóstico debe contener menos de 700 caracteres';
  return '';
}

function observationsError(value: string) {
  const text = value.trim();
  if (!text) return '';
  if (countWords(text) > OBS_WORDS_MAX || text.length > OBS_MAX) return 'Máximo 100 palabras';
  return '';
}

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    PROGRAMADA: 'Programada',
    CONFIRMADA: 'Confirmada',
    EN_CURSO: 'En curso',
    FINALIZADA: 'Finalizada',
    CANCELADA: 'Cancelada',
    NO_ASISTIO: 'No asistió',
  };
  return labels[status] ?? status;
}

export function ClinicalAttentionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [context, setContext] = useState<ClinicalAttentionContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ reasonForVisit?: string; diagnosis?: string; observations?: string }>({});
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [observations, setObservations] = useState('');
  const [activeSlot, setActiveSlot] = useState<'prescription' | 'supplies' | 'attachments' | null>(null);
  const [correctionId, setCorrectionId] = useState<string | null>(null);

  const canRegister = hasPermission('consultations:create');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);

    appointmentsApi
      .getClinicalAttentionContext(id)
      .then(async (ctx) => {
        if (!active) return;
        if (ctx.clinicalAttention) {
          setContext(ctx);
          setCorrectionId(ctx.clinicalAttention.id);
          setReasonForVisit(ctx.clinicalAttention.reasonForVisit);
          setDiagnosis(ctx.clinicalAttention.diagnosis);
          setObservations(ctx.clinicalAttention.observations ?? '');
          setError('La cita ya tiene una atención registrada, puede "Corregir" para modificarla.');
          return;
        }
        if (ctx.appointmentStatus === 'CONFIRMADA' && canRegister) {
          try {
            const started = await appointmentsApi.startClinicalAttention(id);
            if (!active) return;
            setContext(started);
            setError('');
            return;
          } catch (cause) {
            if (!active) return;
            const message = cause instanceof ApiError ? cause.message : 'No se pudo iniciar la atención clínica.';
            setError(message);
            try {
              const latest = await appointmentsApi.getClinicalAttentionContext(id);
              if (active) setContext(latest);
            } catch {
              if (active) setContext(ctx);
            }
            return;
          }
        }
        if (ctx.appointmentStatus === 'EN_CURSO' && !ctx.clinicalAttention) {
          setContext(ctx);
          setError('');
          return;
        }
        setContext(ctx);
        if (ctx.appointmentStatus !== 'EN_CURSO') {
          setError("Solo se puede registrar atención de una cita en estado 'En Curso'");
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setError(cause instanceof ApiError ? cause.message : 'No se pudo cargar la atención clínica.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, canRegister]);

  const blockedReason = useMemo(() => {
    if (!context) return '';
    if (!canRegister) return 'No tiene permisos para registrar atenciones clínicas';
    if (context.clinicalAttention) return 'La cita ya tiene una atención registrada, puede "Corregir" para modificarla.';
    if (context.patient.status !== 'ACTIVE') return 'No es posible registrar atención de un paciente inactivo';
    if (context.client.status !== 'ACTIVE') return 'No es posible registrar atención de un cliente inactivo';
    if (!context.clinicalHistory) return 'Debe registrar la historia clínica del paciente antes de registrar la atención clínica';
    if (context.appointmentStatus !== 'EN_CURSO') return "Solo se puede registrar atención de una cita en estado 'En Curso'";
    return '';
  }, [context, canRegister]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!id || !context) return;

    const nextErrors = {
      reasonForVisit: reasonError(reasonForVisit),
      diagnosis: diagnosisError(diagnosis),
      observations: observationsError(observations),
    };
    setFieldErrors(nextErrors);

    if (blockedReason) {
      setError(blockedReason);
      showToast(blockedReason, 'error');
      return;
    }

    if (Object.values(nextErrors).some(Boolean)) {
      setError('Revise los campos obligatorios antes de guardar.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const saved = await appointmentsApi.registerClinicalAttention(id, {
        reasonForVisit: reasonForVisit.trim(),
        diagnosis: diagnosis.trim(),
        observations: observations.trim() || undefined,
      });
      showToast('Atención clínica registrada exitosamente', 'success');
      setCorrectionId(saved.id);
      navigate('/appointments/appointments');
    } catch (cause) {
      if (cause instanceof ApiError) {
        const message = cause.message;
        setError(message);
        showToast(message, 'error');
        if (cause.status === 409 && message.includes('atención registrada')) {
          setCorrectionId((String(cause.errors?.[0] ?? '')) || null);
        }
      } else {
        const message = 'No se pudo registrar la atención clínica.';
        setError(message);
        showToast(message, 'error');
      }
    } finally {
      setSaving(false);
    }
  }

  if (!id) return <div className="appointment-error">Cita inválida.</div>;

  return (
    <section className="inventory-page appointments-page clinical-attention-page">
      <div className="page-heading clinical-attention-page__heading">
        <div>
          <span className="eyebrow">Agenda · Atención clínica</span>
          <h2>Registro de atención clínica</h2>
          <p>Registra la atención de la cita seleccionada. La cita debe estar en curso.</p>
        </div>
        <Link className="button button--ghost" to="/appointments/appointments">Volver a citas</Link>
      </div>

      <div className="catalog-card clinical-attention-card">
        {loading ? <div className="clinical-attention-state">Cargando atención clínica…</div> : null}

        {!loading && error ? <div className="appointment-error clinical-attention-alert" role="alert">{error}</div> : null}
        {!loading && !error && blockedReason ? <div className="appointment-error clinical-attention-alert" role="alert">{blockedReason}</div> : null}

        {context && !loading ? (
          <div className="clinical-attention-layout">
            <div className="clinical-attention-context">
              <div className="clinical-attention-context__item"><span>Cita</span><strong>#{String(context.appointmentId).slice(0, 8)}</strong></div>
              <div className="clinical-attention-context__item"><span>Estado</span><strong>{statusLabel(context.appointmentStatus)}</strong></div>
              <div className="clinical-attention-context__item"><span>Paciente</span><strong>{context.patient.name}</strong><small>{context.patient.status === 'ACTIVE' ? 'Activo' : context.patient.status === 'INACTIVE' ? 'Inactivo' : 'Dado de baja'}</small></div>
              <div className="clinical-attention-context__item"><span>Cliente</span><strong>{context.client.name}</strong><small>{context.client.status === 'ACTIVE' ? 'Activo' : context.client.status === 'INACTIVE' ? 'Inactivo' : 'Dado de baja'}</small></div>
              <div className="clinical-attention-context__item clinical-attention-context__item--wide"><span>Historia clínica</span><strong>{context.clinicalHistory?.historyNumber ?? 'Sin historia clínica (registrar HU-29)'}</strong></div>
            </div>

            {(context.clinicalAttention || correctionId) ? (
              <div className="clinical-attention-actions-row">
                <button className="button button--ghost" type="button"
                  onClick={() => showToast('La corrección se gestiona en HU-32.', 'info')}>
                  Corregir
                </button>
              </div>
            ) : null}

            <form className="clinical-attention-form" onSubmit={onSubmit} noValidate>
              <label className="field clinical-attention-field">
                <span>Razón de cita <abbr title="obligatorio">*</abbr></span>
                <textarea value={reasonForVisit} onChange={(e) => setReasonForVisit(e.target.value)} rows={3} maxLength={220}
                  placeholder="Describa la razón de la cita" />
                <div className="clinical-attention-field__meta">
                  <small>{reasonForVisit.trim().length}/200 caracteres</small>
                  {fieldErrors.reasonForVisit ? <small className="field-error">{fieldErrors.reasonForVisit}</small> : null}
                </div>
              </label>

              <label className="field clinical-attention-field">
                <span>Diagnóstico <abbr title="obligatorio">*</abbr></span>
                <textarea value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} rows={5} maxLength={720}
                  placeholder="Ingrese el diagnóstico" />
                <div className="clinical-attention-field__meta">
                  <small>{diagnosis.trim().length}/700 caracteres</small>
                  {fieldErrors.diagnosis ? <small className="field-error">{fieldErrors.diagnosis}</small> : null}
                </div>
              </label>

              <label className="field clinical-attention-field">
                <span>Observaciones (opcional)</span>
                <textarea value={observations} onChange={(e) => setObservations(e.target.value)} rows={4} maxLength={220}
                  placeholder="Observaciones (máx. 100 palabras / 200 caracteres)" />
                <div className="clinical-attention-field__meta">
                  <small>{countWords(observations)}/100 palabras · {observations.trim().length}/200 caracteres</small>
                  {fieldErrors.observations ? <small className="field-error">{fieldErrors.observations}</small> : null}
                </div>
              </label>

              <div className="clinical-attention-slots">
                <p className="clinical-attention-slots__title">Secciones relacionadas</p>
                <div className="clinical-attention-slots__actions">
                  <button type="button" className="button button--ghost" onClick={() => setActiveSlot('prescription')}>
                    {context.clinicalAttention || context.appointmentStatus === 'FINALIZADA' ? 'Ver Receta' : 'Crear Receta'}
                  </button>
                  <button type="button" className="button button--ghost" onClick={() => setActiveSlot('supplies')}>Agregar Insumo</button>
                  <button type="button" className="button button--ghost" onClick={() => setActiveSlot('attachments')}>Adjuntar archivo</button>
                </div>
              </div>

              {activeSlot === 'prescription' ? (
                <PrescriptionModal appointmentId={id} onClose={() => setActiveSlot(null)} />
              ) : null}

              {activeSlot && activeSlot !== 'prescription' ? (
                <div className="clinical-attention-placeholder" role="dialog" aria-modal="true">
                  <div>
                    <h3>
                      {activeSlot === 'supplies' ? 'Insumos utilizados (HU-43/44)' : 'Archivos adjuntos (HU-45+)'}
                    </h3>
                    <p>Sección reservada para integración futura. Esta HU-30 no implementa la lógica de negocio de este módulo.</p>
                  </div>
                  <button type="button" className="button button--ghost" onClick={() => setActiveSlot(null)}>Cerrar</button>
                </div>
              ) : null}

              <div className="clinical-attention-submit">
                <Link className="button button--ghost" to="/appointments/appointments">Cancelar</Link>
                <button className="button button--primary" type="submit" disabled={saving || Boolean(context.clinicalAttention)}>
                  {saving ? 'Guardando...' : 'Guardar Atención Clínica'}
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </section>
  );
}
