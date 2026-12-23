import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { InfoIcon } from '../../../common/components/icons';
import { ConfirmDialog } from '../../../common/ui';
import { ApiError } from '../../../infrastructure/api/http-client';
import { useAuth } from '../../auth/auth-context';
import { clinicalHistoryApi } from '../../pets/services/clinical-history.service';
import { patientApi } from '../../pets/services/patient.service';
import type { PatientSearchItem } from '../../pets/types';
import { PrescriptionSection } from '../../prescriptions/components/prescription-section';
import type { PrescriptionSnapshot } from '../../prescriptions/hooks/use-prescription';
import { appointmentsApi } from '../../scheduling/appointments/appointments-api';
import type { ClinicalAttentionContext } from '../../scheduling/appointments/types';
import {
  ATTENTION_MESSAGES,
  diagnosisError,
  observationsError,
  reasonError,
  validateAttentionFields,
  type AttentionFieldErrors,
  type ProgressStep,
} from '../attention-rules';
import { AttentionConsultationSection } from '../components/attention-consultation-section';
import { AttentionExtras, type ExtraKey } from '../components/attention-extras';
import { AttentionFinishedView } from '../components/attention-finished-view';
import { AttentionPatientRail } from '../components/attention-patient-rail';
import { AttentionTopbar } from '../components/attention-topbar';
import { FinishAttentionDialog } from '../components/finish-attention-dialog';
import '../clinical-attention.css';

export function ClinicalAttentionPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const [context, setContext] = useState<ClinicalAttentionContext | null>(null);
  const [patientDetail, setPatientDetail] = useState<PatientSearchItem | null>(null);
  const [antecedents, setAntecedents] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<AttentionFieldErrors>({});
  const [reasonForVisit, setReasonForVisit] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [observations, setObservations] = useState('');
  const [prescriptionDirty, setPrescriptionDirty] = useState(false);
  const [prescriptionSnapshot, setPrescriptionSnapshot] = useState<PrescriptionSnapshot | null>(null);
  const [prescriptionReloadKey, setPrescriptionReloadKey] = useState(0);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [extrasTab, setExtrasTab] = useState<ExtraKey>('procedures');

  const canRegister = hasPermission('consultations:create');
  const canReadHistory = hasPermission('medical-history:read');
  const canReadClients = hasPermission('clients:read');

  useEffect(() => {
    if (!id) return;
    let active = true;

    appointmentsApi
      .getClinicalAttentionContext(id)
      .then(async (ctx) => {
        if (!active) return;
        if (ctx.clinicalAttention) {
          setContext(ctx);
          setReasonForVisit(ctx.clinicalAttention.reasonForVisit);
          setDiagnosis(ctx.clinicalAttention.diagnosis);
          setObservations(ctx.clinicalAttention.observations ?? '');
          setError('');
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

  // Datos ampliados del paciente y antecedentes (respaldo silencioso si una consulta falla).
  const patientId = context?.patient.id ?? null;
  const hasClinicalHistory = Boolean(context?.clinicalHistory);
  useEffect(() => {
    if (!patientId) return;
    let active = true;

    patientApi
      .findById(patientId)
      .then((detail) => {
        if (active) setPatientDetail(detail);
      })
      .catch(() => {
        // Respaldo: la cabecera sigue funcionando con los datos del contexto.
      });

    if (hasClinicalHistory) {
      clinicalHistoryApi
        .getByPatient(patientId)
        .then((view) => {
          if (!active) return;
          const history = view.clinicalHistory;
          if (!history) {
            setAntecedents(null);
            return;
          }
          const latestCorrection =
            history.corrections.length > 0
              ? [...history.corrections].sort(
                  (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
                )[0]
              : null;
          setAntecedents(latestCorrection?.antecedents ?? history.antecedents);
        })
        .catch(() => {
          // Respaldo: se omite la franja de antecedentes sin bloquear la atención.
        });
    }

    return () => {
      active = false;
    };
  }, [patientId, hasClinicalHistory]);

  const isFinished = Boolean(context?.clinicalAttention);

  const blockedReason = useMemo(() => {
    if (!context || context.clinicalAttention) return '';
    if (!canRegister) return 'No tiene permisos para registrar atenciones clínicas';
    if (context.patient.status !== 'ACTIVE') return 'No es posible registrar atención de un paciente inactivo';
    if (context.client.status !== 'ACTIVE') return 'No es posible registrar atención de un cliente inactivo';
    if (!context.clinicalHistory) {
      return 'Debe registrar la historia clínica del paciente antes de registrar la atención clínica';
    }
    if (context.appointmentStatus !== 'EN_CURSO') {
      return "Solo se puede registrar atención de una cita en estado 'En Curso'";
    }
    return '';
  }, [context, canRegister]);

  const consultationErrors = useMemo(
    () => validateAttentionFields({ reasonForVisit, diagnosis, observations }),
    [reasonForVisit, diagnosis, observations],
  );
  const consultationReady = !Object.values(consultationErrors).some(Boolean);
  const hasUnsavedWork =
    !isFinished &&
    (Boolean(reasonForVisit.trim()) || Boolean(diagnosis.trim()) || Boolean(observations.trim()) || prescriptionDirty);

  const handleSnapshotChange = useCallback((snapshot: PrescriptionSnapshot) => {
    setPrescriptionSnapshot(snapshot);
  }, []);

  const progressSteps = useMemo<ProgressStep[]>(() => {
    const consultation: ProgressStep = isFinished
      ? { key: 'consultation', label: 'Consulta', detail: 'Registrada', state: 'done' }
      : consultationReady
        ? { key: 'consultation', label: 'Consulta', detail: 'Completa', state: 'done' }
        : { key: 'consultation', label: 'Consulta', detail: 'Pendiente', state: 'warn' };
    const count = prescriptionSnapshot?.itemsCount ?? 0;
    const prescription: ProgressStep = prescriptionSnapshot?.dirty
      ? { key: 'prescription', label: 'Receta', detail: 'Sin guardar', state: 'warn' }
      : prescriptionSnapshot?.hasSavedPrescription
        ? {
            key: 'prescription',
            label: 'Receta',
            detail: `${count} ${count === 1 ? 'medicamento' : 'medicamentos'}`,
            state: 'done',
          }
        : { key: 'prescription', label: 'Receta', detail: 'Opcional', state: 'idle' };
    return [
      consultation,
      prescription,
      { key: 'procedures', label: 'Procedimientos', detail: '0', state: 'idle' },
      { key: 'supplies', label: 'Insumos', detail: '0', state: 'idle' },
      { key: 'files', label: 'Archivos', detail: '0', state: 'idle' },
    ];
  }, [isFinished, consultationReady, prescriptionSnapshot]);

  function selectStep(key: ProgressStep['key']) {
    const target =
      key === 'consultation' ? 'ca-consultation' : key === 'prescription' ? 'ca-prescription' : 'ca-extras';
    if (key === 'procedures' || key === 'supplies' || key === 'files') setExtrasTab(key);
    document.getElementById(target)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  function requestLeave() {
    if (hasUnsavedWork) {
      setConfirmLeaveOpen(true);
      return;
    }
    navigate('/appointments/appointments');
  }

  function requestSave() {
    if (!id || !context || isFinished) return;

    if (prescriptionDirty) {
      setError(ATTENTION_MESSAGES.prescriptionUnsavedBlock);
      showToast(ATTENTION_MESSAGES.prescriptionUnsavedBlock, 'warning');
      return;
    }

    const nextErrors = validateAttentionFields({ reasonForVisit, diagnosis, observations });
    setFieldErrors(nextErrors);

    if (blockedReason) {
      setError(blockedReason);
      showToast(blockedReason, 'error');
      return;
    }

    if (Object.values(nextErrors).some(Boolean)) {
      setError(ATTENTION_MESSAGES.reviewFields);
      return;
    }

    setError('');
    setConfirmFinishOpen(true);
  }

  async function confirmSave() {
    if (!id || !context) return;

    setSaving(true);
    setError('');
    try {
      const saved = await appointmentsApi.registerClinicalAttention(id, {
        reasonForVisit: reasonForVisit.trim(),
        diagnosis: diagnosis.trim(),
        observations: observations.trim() || undefined,
      });
      setConfirmFinishOpen(false);
      showToast(ATTENTION_MESSAGES.registered, 'success');

      try {
        const refreshed = await appointmentsApi.getClinicalAttentionContext(id);
        setContext(refreshed);
      } catch {
        setContext((current) =>
          current
            ? {
                ...current,
                appointmentStatus: 'FINALIZADA',
                clinicalAttention: {
                  id: saved.id,
                  reasonForVisit: saved.reasonForVisit,
                  diagnosis: saved.diagnosis,
                  observations: saved.observations,
                  createdAt: saved.createdAt,
                  createdAtLabel: saved.createdAtLabel,
                },
              }
            : current,
        );
      }
      setPrescriptionReloadKey((n) => n + 1);
    } catch (cause) {
      setConfirmFinishOpen(false);
      if (cause instanceof ApiError) {
        setError(cause.message);
        showToast(cause.message, 'error');
      } else {
        const message = 'No se pudo registrar la atención clínica.';
        setError(message);
        showToast(message, 'error');
      }
    } finally {
      setSaving(false);
    }
  }

  if (!id) {
    return (
      <section className="ca-page vm-scope">
        <div className="vm-card ca-state-card" role="alert">Cita inválida.</div>
      </section>
    );
  }

  return (
    <section className="ca-page vm-scope">
      {loading ? (
        <div className="vm-card ca-state-card">Cargando atención clínica…</div>
      ) : !context ? (
        <div className="vm-card ca-state-card ca-state-card--error" role="alert">
          {error || 'No se pudo cargar la atención clínica.'}
        </div>
      ) : (
        <>
          {isFinished ? (
            <AttentionTopbar
              mode="finished"
              appointmentStatus={context.appointmentStatus}
              appointmentDate={context.appointmentDate}
              historyUrl={`/pets/${context.patient.id}?tab=historia`}
              canReadHistory={canReadHistory}
              canExportPdf={Boolean(prescriptionSnapshot?.canExportPdf && prescriptionSnapshot?.hasSavedPrescription)}
              generatingPdf={Boolean(prescriptionSnapshot?.generatingPdf)}
              onCorrect={() => showToast('La corrección se gestiona en HU-32.', 'info')}
              onGeneratePdf={() => {
                void prescriptionSnapshot?.generatePdf();
              }}
            />
          ) : (
            <AttentionTopbar
              mode="active"
              appointmentStatus={context.appointmentStatus}
              appointmentDate={context.appointmentDate}
              consultationReady={consultationReady}
              prescriptionDirty={prescriptionDirty}
              saving={saving}
              blocked={Boolean(blockedReason)}
              onBack={requestLeave}
              onCancel={requestLeave}
              onSave={requestSave}
            />
          )}

          <div className="ca-work">
            <aside className="ca-rail">
              <AttentionPatientRail
                context={context}
                patientDetail={patientDetail}
                antecedents={antecedents}
                canReadHistory={canReadHistory}
                canReadClients={canReadClients}
                blockedReason={blockedReason}
                steps={progressSteps}
                onSelectStep={selectStep}
              />
            </aside>

            <div className="ca-main">
              {error && error !== blockedReason ? (
                <div className="ca-alert" role="alert">
                  {error}
                </div>
              ) : null}

              {!isFinished && prescriptionDirty ? (
                <div className="ca-warning" role="status">
                  <InfoIcon size={15} />
                  <span>{ATTENTION_MESSAGES.prescriptionUnsavedBlock}</span>
                </div>
              ) : null}

              {isFinished ? (
                <AttentionFinishedView
                  context={context}
                  prescriptionReloadKey={prescriptionReloadKey}
                  onPrescriptionSnapshot={handleSnapshotChange}
                />
              ) : (
                <>
                  <AttentionConsultationSection
                    reasonForVisit={reasonForVisit}
                    diagnosis={diagnosis}
                    observations={observations}
                    errors={fieldErrors}
                    disabled={saving || Boolean(blockedReason)}
                    onChangeReason={(value) => {
                      setReasonForVisit(value);
                      if (fieldErrors.reasonForVisit) setFieldErrors((c) => ({ ...c, reasonForVisit: undefined }));
                    }}
                    onChangeDiagnosis={(value) => {
                      setDiagnosis(value);
                      if (fieldErrors.diagnosis) setFieldErrors((c) => ({ ...c, diagnosis: undefined }));
                    }}
                    onChangeObservations={(value) => {
                      setObservations(value);
                      if (fieldErrors.observations) setFieldErrors((c) => ({ ...c, observations: undefined }));
                    }}
                    onBlurReason={() => {
                      setFieldErrors((c) => ({ ...c, reasonForVisit: reasonError(reasonForVisit) || undefined }));
                    }}
                    onBlurDiagnosis={() => {
                      setFieldErrors((c) => ({ ...c, diagnosis: diagnosisError(diagnosis) || undefined }));
                    }}
                    onBlurObservations={() => {
                      setFieldErrors((c) => ({ ...c, observations: observationsError(observations) || undefined }));
                    }}
                  />

                  <div id="ca-prescription">
                    <PrescriptionSection
                      appointmentId={context.appointmentId}
                      reloadKey={prescriptionReloadKey}
                      readOnly={Boolean(blockedReason)}
                      onDirtyChange={setPrescriptionDirty}
                      onSnapshotChange={handleSnapshotChange}
                    />
                  </div>

                  {/* TODO(sprint-4): reemplazar con los módulos de Procedimientos, Insumos y Archivos */}
                  <AttentionExtras tab={extrasTab} onTabChange={setExtrasTab} />
                </>
              )}
            </div>
          </div>

          <FinishAttentionDialog
            open={confirmFinishOpen}
            patientName={context.patient.name}
            saving={saving}
            onCancel={() => setConfirmFinishOpen(false)}
            onConfirm={() => void confirmSave()}
          />

          <ConfirmDialog
            open={confirmLeaveOpen}
            title="¿Salir sin guardar la atención?"
            confirmLabel="Salir sin guardar"
            cancelLabel="Seguir editando"
            tone="danger"
            onCancel={() => setConfirmLeaveOpen(false)}
            onConfirm={() => {
              setConfirmLeaveOpen(false);
              navigate('/appointments/appointments');
            }}
          >
            <p>Hay cambios sin guardar en la consulta o la receta. Si sales ahora, los perderás.</p>
          </ConfirmDialog>
        </>
      )}
    </section>
  );
}
