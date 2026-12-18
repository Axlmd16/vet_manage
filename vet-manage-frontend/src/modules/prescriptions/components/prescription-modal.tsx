import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarIcon, CheckIcon, InfoIcon, PawIcon, PlusIcon, ScaleIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { useAuth } from '../../auth/auth-context';
import {
  dateTimeLabel,
  DOSE_UNIT_LABELS,
  emptyMedicationForm,
  formatDose,
  isPrintable,
  PRESCRIPTION_LIMITS as L,
  PRESCRIPTION_MESSAGES as M,
  prescriptionFileName,
  PRESENTATION_SUGGESTIONS,
  ROUTE_LABELS,
  toMedicationForm,
  validateMedicationForm,
  type MedicationErrors,
  type MedicationForm,
} from '../prescription-rules';
import { prescriptionsApi } from '../services/prescriptions-api';
import type { AdministrationRoute, DoseUnit, Medication, PrescriptionView } from '../types';
import {
  ClockIcon,
  DownloadIcon,
  LockIcon,
  NoteIcon,
  PencilIcon,
  PillIcon,
  PrescriptionIcon,
  RouteIcon,
  SaveIcon,
  StethoscopeIcon,
  TrashIcon,
} from './prescription-icons';
import './prescription-modal.css';

type Props = { appointmentId: string; onClose: () => void };
type DraftMedication = Medication & { key: string };

const EDITING_PENDING = 'Presione "Actualizar" o cancele la edición del medicamento antes de guardar la receta';
const UNSAVED_CHANGES = 'La receta tiene cambios sin guardar. ¿Desea cerrar sin guardar?';

let keySequence = 0;
const newKey = () => `medication-${++keySequence}`;

const toDraft = ({ id, position: _position, ...medication }: Medication & { id: string; position: number }): DraftMedication => ({
  ...medication,
  key: id,
});

const stripKey = ({ key: _key, ...medication }: DraftMedication): Medication => medication;

// Receta médica de la atención clínica (HU-34).
export function PrescriptionModal({ appointmentId, onClose }: Props) {
  const { session, hasPermission } = useAuth();
  const { showToast, confirm } = useToast();
  const [view, setView] = useState<PrescriptionView | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [items, setItems] = useState<DraftMedication[]>([]);
  const [form, setForm] = useState<MedicationForm>(emptyMedicationForm);
  const [formErrors, setFormErrors] = useState<MedicationErrors>({});
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [generalIndications, setGeneralIndications] = useState('');
  const [observations, setObservations] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [openedAt] = useState(() => dateTimeLabel(new Date()));

  function apply(next: PrescriptionView) {
    setView(next);
    setItems(next.prescription?.items.map(toDraft) ?? []);
    setGeneralIndications(next.prescription?.generalIndications ?? '');
    setObservations(next.prescription?.observations ?? '');
    setEditingKey(null);
    setForm(emptyMedicationForm);
    setFormErrors({});
    setDirty(false);
  }

  useEffect(() => {
    let active = true;
    prescriptionsApi
      .get(appointmentId)
      .then((next) => {
        if (active) apply(next);
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof ApiError ? cause.message : 'No se pudo cargar la receta médica.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [appointmentId]);

  const editable = Boolean(view?.editable);
  const prescription = view?.prescription ?? null;
  const issuedAt = prescription?.issuedAtLabel ?? openedAt;
  const sessionName = [session?.user.firstName, session?.user.lastName].filter(Boolean).join(' ');
  const veterinarian = prescription?.issuedBy?.name ?? sessionName;

  function updateField<K extends keyof MedicationForm>(name: K, value: MedicationForm[K]) {
    setForm((current) => ({ ...current, [name]: value }));
    if (formErrors[name]) setFormErrors((current) => ({ ...current, [name]: undefined }));
  }

  function cancelEdit() {
    setEditingKey(null);
    setForm(emptyMedicationForm);
    setFormErrors({});
  }

  function submitMedication() {
    const { errors, value } = validateMedicationForm(form);
    setFormErrors(errors);
    if (!value) return;
    if (!editingKey && items.length >= L.items) {
      setError(M.itemsLimit);
      return;
    }
    if (editingKey) {
      setItems((current) => current.map((item) => (item.key === editingKey ? { ...value, key: editingKey } : item)));
    } else {
      setItems((current) => [...current, { ...value, key: newKey() }]);
    }
    setEditingKey(null);
    setForm(emptyMedicationForm);
    setError('');
    setDirty(true);
  }

  function startEdit(item: DraftMedication) {
    setEditingKey(item.key);
    setForm(toMedicationForm(item));
    setFormErrors({});
  }

  async function removeMedication(item: DraftMedication) {
    const accepted = await confirm(`¿Desea retirar "${item.medicationName}" de la receta?`, 'Retirar', 'danger');
    if (!accepted) return;
    setItems((current) => current.filter((entry) => entry.key !== item.key));
    if (editingKey === item.key) cancelEdit();
    setDirty(true);
  }

  async function reload() {
    try {
      apply(await prescriptionsApi.get(appointmentId));
    } catch {
      // Se conserva lo que el veterinario tenía en pantalla.
    }
  }

  async function save() {
    const indications = generalIndications.trim();
    const notes = observations.trim();
    const blocked = editingKey
      ? EDITING_PENDING
      : items.length === 0
        ? M.itemsRequired
        : indications.length > L.indicationsMax
          ? M.indicationsLength
          : notes.length > L.observationsMax
            ? M.observationsLength
            : '';
    if (blocked) {
      setError(blocked);
      showToast(blocked, 'error');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const saved = await prescriptionsApi.save(appointmentId, {
        generalIndications: indications || undefined,
        observations: notes || undefined,
        items: items.map(stripKey),
      });
      apply(saved);
      showToast(M.saved, 'success');
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'No se pudo guardar la receta médica.';
      setError(message);
      showToast(message, 'error');
      // La atención pudo finalizarse mientras se editaba: se recarga en solo lectura.
      if (cause instanceof ApiError && cause.status === 409) await reload();
    } finally {
      setSaving(false);
    }
  }

  // HU-36: descarga la receta guardada en PDF.
  async function generatePdf() {
    const saved = view?.prescription;
    if (!saved || !isPrintable(saved.items)) {
      setError(M.pdfIncomplete);
      showToast(M.pdfIncomplete, 'error');
      return;
    }
    if (editable && (dirty || editingKey)) {
      showToast(M.pdfUnsaved, 'warning');
      return;
    }

    setGeneratingPdf(true);
    try {
      const pdf = await prescriptionsApi.downloadPdf(appointmentId);
      const url = URL.createObjectURL(pdf);
      const link = document.createElement('a');
      link.href = url;
      link.download = prescriptionFileName(view.patient.name, saved.issuedAtLabel);
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(M.pdfGenerated, 'success');
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'No se pudo generar el PDF de la receta médica.';
      showToast(message, 'error');
    } finally {
      setGeneratingPdf(false);
    }
  }

  async function close() {
    if (editable && dirty) {
      const accepted = await confirm(UNSAVED_CHANGES, 'Cerrar sin guardar', 'danger', 'Seguir editando');
      if (!accepted) return;
    }
    onClose();
  }

  const fieldProps = (name: keyof MedicationForm) => ({
    id: `prescription-${name}`,
    'aria-invalid': formErrors[name] ? true : undefined,
    'aria-describedby': formErrors[name] ? `prescription-${name}-error` : undefined,
  });

  const fieldError = (name: keyof MedicationForm) =>
    formErrors[name] ? (
      <small id={`prescription-${name}-error`} className="field-error">
        {formErrors[name]}
      </small>
    ) : null;

  return createPortal(
    <div className="modal-overlay" role="presentation">
      <div className="modal-card prescription-modal" role="dialog" aria-modal="true" aria-labelledby="prescription-title">
        <header className="prescription-modal__header">
          <span className="prescription-modal__badge">
            <PrescriptionIcon size={24} />
          </span>
          <div className="prescription-modal__title">
            <h3 id="prescription-title">Receta médica</h3>
            {view ? (
              <p>
                {view.patient.name} · {view.client.name}
              </p>
            ) : null}
          </div>
          {view ? (
            <span className={`prescription-modal__status ${editable ? 'is-open' : 'is-locked'}`}>
              {editable ? <PencilIcon size={13} /> : <LockIcon size={13} />}
              {editable ? 'En elaboración' : 'Solo lectura'}
            </span>
          ) : null}
          <button type="button" className="modal-card__close" aria-label="Cerrar receta médica" onClick={() => void close()}>
            ×
          </button>
        </header>

        <div className="modal-card__body prescription-modal__body">
          {loading ? <p className="prescription-modal__state">Cargando receta médica…</p> : null}
          {!loading && loadError ? (
            <p className="appointment-error" role="alert">
              {loadError}
            </p>
          ) : null}

          {!loading && view ? (
            <>
              <ul className="prescription-modal__meta">
                <li>
                  <span className="prescription-modal__meta-icon">
                    <CalendarIcon size={17} />
                  </span>
                  <div>
                    <span>Fecha de emisión</span>
                    <strong>{issuedAt}</strong>
                  </div>
                </li>
                <li>
                  <span className="prescription-modal__meta-icon">
                    <StethoscopeIcon size={17} />
                  </span>
                  <div>
                    <span>Veterinario responsable</span>
                    <strong>{veterinarian || '—'}</strong>
                  </div>
                </li>
                <li>
                  <span className="prescription-modal__meta-icon">
                    <PawIcon size={17} />
                  </span>
                  <div>
                    <span>Paciente</span>
                    <strong>{view.patient.name}</strong>
                  </div>
                </li>
                {prescription?.updatedAtLabel ? (
                  <li>
                    <span className="prescription-modal__meta-icon">
                      <ClockIcon size={17} />
                    </span>
                    <div>
                      <span>Última actualización</span>
                      <strong>{prescription.updatedAtLabel}</strong>
                      {prescription.updatedBy ? <small>{prescription.updatedBy.name}</small> : null}
                    </div>
                  </li>
                ) : null}
              </ul>

              {!editable && view.readOnlyReason ? (
                <p className="prescription-modal__notice" role="status">
                  <LockIcon size={16} />
                  <span>{view.readOnlyReason}. La receta se muestra en modo solo lectura.</span>
                </p>
              ) : null}

              {error ? (
                <p className="prescription-modal__error" role="alert">
                  <InfoIcon size={16} />
                  <span>{error}</span>
                </p>
              ) : null}

              {editable ? (
                <section
                  className={`prescription-modal__section prescription-modal__form${editingKey ? ' is-editing' : ''}`}
                  aria-labelledby="prescription-form-title"
                >
                  <div className="prescription-modal__section-heading">
                    <span className="prescription-modal__section-icon">
                      {editingKey ? <PencilIcon size={16} /> : <PillIcon size={16} />}
                    </span>
                    <div>
                      <h4 id="prescription-form-title">{editingKey ? 'Editar medicamento' : 'Agregar medicamento'}</h4>
                      <p>Los campos marcados con * son obligatorios.</p>
                    </div>
                  </div>
                  <div className="prescription-modal__grid">
                    <label className="field prescription-modal__span-2" htmlFor="prescription-medicationName">
                      <span>
                        Nombre del medicamento <b>*</b>
                      </span>
                      <input
                        {...fieldProps('medicationName')}
                        value={form.medicationName}
                        maxLength={L.nameMax + 20}
                        onChange={(event) => updateField('medicationName', event.target.value)}
                        placeholder="Ej.: Amoxicilina"
                      />
                      {fieldError('medicationName')}
                    </label>
                    <label className="field" htmlFor="prescription-presentation">
                      <span>
                        Presentación <b>*</b>
                      </span>
                      <input
                        {...fieldProps('presentation')}
                        list="prescription-presentations"
                        value={form.presentation}
                        maxLength={L.presentationMax + 20}
                        onChange={(event) => updateField('presentation', event.target.value)}
                        placeholder="Ej.: Tabletas"
                      />
                      <datalist id="prescription-presentations">
                        {PRESENTATION_SUGGESTIONS.map((option) => (
                          <option key={option} value={option} />
                        ))}
                      </datalist>
                      {fieldError('presentation')}
                    </label>
                    <label className="field" htmlFor="prescription-concentration">
                      <span>Concentración (opcional)</span>
                      <input
                        {...fieldProps('concentration')}
                        value={form.concentration}
                        maxLength={L.concentrationMax + 20}
                        onChange={(event) => updateField('concentration', event.target.value)}
                        placeholder="Ej.: 250 mg"
                      />
                      {fieldError('concentration')}
                    </label>
                    <label className="field" htmlFor="prescription-doseAmount">
                      <span>
                        Dosis <b>*</b>
                      </span>
                      <input
                        {...fieldProps('doseAmount')}
                        inputMode="decimal"
                        value={form.doseAmount}
                        onChange={(event) => updateField('doseAmount', event.target.value)}
                        placeholder="Ej.: 1,5"
                      />
                      {fieldError('doseAmount')}
                    </label>
                    <label className="field" htmlFor="prescription-doseUnit">
                      <span>
                        Unidad de medida <b>*</b>
                      </span>
                      <select
                        {...fieldProps('doseUnit')}
                        value={form.doseUnit}
                        onChange={(event) => updateField('doseUnit', event.target.value as DoseUnit | '')}
                      >
                        <option value="">Seleccione</option>
                        {Object.entries(DOSE_UNIT_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {fieldError('doseUnit')}
                    </label>
                    <label className="field" htmlFor="prescription-route">
                      <span>
                        Vía de administración <b>*</b>
                      </span>
                      <select
                        {...fieldProps('route')}
                        value={form.route}
                        onChange={(event) => updateField('route', event.target.value as AdministrationRoute | '')}
                      >
                        <option value="">Seleccione</option>
                        {Object.entries(ROUTE_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {fieldError('route')}
                    </label>
                    <label className="field" htmlFor="prescription-frequency">
                      <span>
                        Frecuencia <b>*</b>
                      </span>
                      <input
                        {...fieldProps('frequency')}
                        value={form.frequency}
                        maxLength={L.frequencyMax + 20}
                        onChange={(event) => updateField('frequency', event.target.value)}
                        placeholder="Ej.: Cada 12 horas"
                      />
                      {fieldError('frequency')}
                    </label>
                    <label className="field" htmlFor="prescription-duration">
                      <span>
                        Duración del tratamiento <b>*</b>
                      </span>
                      <input
                        {...fieldProps('duration')}
                        value={form.duration}
                        maxLength={L.durationMax + 20}
                        onChange={(event) => updateField('duration', event.target.value)}
                        placeholder="Ej.: 7 días"
                      />
                      {fieldError('duration')}
                    </label>
                  </div>
                  <div className="prescription-modal__form-actions">
                    {editingKey ? (
                      <button type="button" className="button button--ghost button--small" onClick={cancelEdit}>
                        Cancelar edición
                      </button>
                    ) : null}
                    <button type="button" className="button button--primary button--small" onClick={submitMedication}>
                      {editingKey ? <CheckIcon size={15} /> : <PlusIcon size={15} />}
                      {editingKey ? 'Actualizar' : 'Agregar'}
                    </button>
                  </div>
                </section>
              ) : null}

              <section className="prescription-modal__section" aria-labelledby="prescription-list-title">
                <div className="prescription-modal__section-heading">
                  <span className="prescription-modal__section-icon">
                    <PrescriptionIcon size={16} />
                  </span>
                  <div>
                    <h4 id="prescription-list-title">Medicamentos de la receta</h4>
                    <p>Listado que recibirá el propietario del paciente.</p>
                  </div>
                  <span className="prescription-modal__count" aria-label={`${items.length} medicamentos`}>
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <div className="prescription-modal__empty">
                    <span>
                      <PillIcon size={26} />
                    </span>
                    <p>
                      {editable ? 'Aún no se han agregado medicamentos a la receta.' : 'No hay medicamentos registrados en esta receta.'}
                    </p>
                  </div>
                ) : (
                  <ul className="prescription-modal__items">
                    {items.map((item, index) => (
                      <li
                        key={item.key}
                        aria-label={item.medicationName}
                        className={`prescription-item${item.key === editingKey ? ' is-editing' : ''}`}
                      >
                        <span className="prescription-item__icon" aria-hidden="true">
                          <PillIcon size={18} />
                          <small>{index + 1}</small>
                        </span>
                        <div className="prescription-item__main">
                          <div className="prescription-item__title">
                            <strong>{item.medicationName}</strong>
                            {item.concentration ? <span className="prescription-item__tag">{item.concentration}</span> : null}
                            <span className="prescription-item__tag prescription-item__tag--soft">{item.presentation}</span>
                          </div>
                          <dl className="prescription-item__details">
                            <div>
                              <dt>
                                <ScaleIcon size={13} /> Dosis
                              </dt>
                              <dd>{formatDose(item)}</dd>
                            </div>
                            <div>
                              <dt>
                                <RouteIcon size={13} /> Vía
                              </dt>
                              <dd>{ROUTE_LABELS[item.route]}</dd>
                            </div>
                            <div>
                              <dt>
                                <ClockIcon size={13} /> Frecuencia
                              </dt>
                              <dd>{item.frequency}</dd>
                            </div>
                            <div>
                              <dt>
                                <CalendarIcon size={13} /> Duración
                              </dt>
                              <dd>{item.duration}</dd>
                            </div>
                          </dl>
                        </div>
                        {editable ? (
                          <div className="prescription-item__actions">
                            <button
                              type="button"
                              className="prescription-item__action"
                              aria-label={`Editar ${item.medicationName}`}
                              title="Editar"
                              onClick={() => startEdit(item)}
                            >
                              <PencilIcon size={16} />
                            </button>
                            <button
                              type="button"
                              className="prescription-item__action prescription-item__action--danger"
                              aria-label={`Retirar ${item.medicationName}`}
                              title="Retirar"
                              onClick={() => void removeMedication(item)}
                            >
                              <TrashIcon size={16} />
                            </button>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="prescription-modal__section" aria-labelledby="prescription-notes-title">
                <div className="prescription-modal__section-heading">
                  <span className="prescription-modal__section-icon">
                    <NoteIcon size={16} />
                  </span>
                  <div>
                    <h4 id="prescription-notes-title">Indicaciones y observaciones</h4>
                    <p>Opcionales, máximo {L.indicationsMax} caracteres cada una.</p>
                  </div>
                </div>
                {editable ? (
                  <div className="prescription-modal__grid prescription-modal__grid--two">
                    <label className="field" htmlFor="prescription-generalIndications">
                      <span>Indicaciones generales (opcional)</span>
                      <textarea
                        id="prescription-generalIndications"
                        rows={3}
                        maxLength={L.indicationsMax + 20}
                        value={generalIndications}
                        placeholder="Ej.: Administrar con comida y mantener reposo"
                        onChange={(event) => {
                          setGeneralIndications(event.target.value);
                          setDirty(true);
                        }}
                      />
                      <small className={generalIndications.trim().length > L.indicationsMax ? 'field-error' : undefined}>
                        {generalIndications.trim().length}/{L.indicationsMax} caracteres
                      </small>
                    </label>
                    <label className="field" htmlFor="prescription-observations">
                      <span>Observaciones (opcional)</span>
                      <textarea
                        id="prescription-observations"
                        rows={3}
                        maxLength={L.observationsMax + 20}
                        value={observations}
                        placeholder="Ej.: Control en 7 días"
                        onChange={(event) => {
                          setObservations(event.target.value);
                          setDirty(true);
                        }}
                      />
                      <small className={observations.trim().length > L.observationsMax ? 'field-error' : undefined}>
                        {observations.trim().length}/{L.observationsMax} caracteres
                      </small>
                    </label>
                  </div>
                ) : (
                  <dl className="prescription-modal__notes">
                    <div>
                      <dt>Indicaciones generales</dt>
                      <dd>{prescription?.generalIndications || '—'}</dd>
                    </div>
                    <div>
                      <dt>Observaciones</dt>
                      <dd>{prescription?.observations || '—'}</dd>
                    </div>
                  </dl>
                )}
              </section>
            </>
          ) : null}
        </div>

        <div className="modal-card__footer prescription-modal__footer">
          {editable && dirty ? (
            <span className="prescription-modal__unsaved">
              <InfoIcon size={14} /> Cambios sin guardar
            </span>
          ) : null}
          <button type="button" className="button button--ghost" onClick={() => void close()}>
            Cerrar
          </button>
          {view && hasPermission('prescriptions:export') ? (
            <button
              type="button"
              className="button button--primary-soft"
              disabled={generatingPdf || saving}
              onClick={() => void generatePdf()}
            >
              <DownloadIcon size={16} />
              {generatingPdf ? 'Generando PDF...' : 'Generar PDF'}
            </button>
          ) : null}
          {editable ? (
            <button type="button" className="button button--primary" disabled={saving} onClick={() => void save()}>
              <SaveIcon size={16} />
              {saving ? 'Guardando...' : 'Guardar receta médica'}
            </button>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
