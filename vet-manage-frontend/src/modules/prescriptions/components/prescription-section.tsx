import { useEffect, useState } from 'react';
import { InfoIcon, PlusIcon } from '../../../common/components/icons';
import { StatusTag } from '../../../common/ui';
import {
  formatDose,
  PRESCRIPTION_LIMITS as L,
  ROUTE_LABELS,
} from '../prescription-rules';
import type { Medication } from '../types';
import {
  usePrescription,
  type DraftMedication,
  type PrescriptionSnapshot,
} from '../hooks/use-prescription';
import { MedicationDialog } from './medication-dialog';
import {
  DownloadIcon,
  LockIcon,
  PencilIcon,
  PillIcon,
  TrashIcon,
} from './prescription-icons';
import './prescription-section.css';

type Props = {
  appointmentId: string;
  reloadKey?: number;
  readOnly?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
  onSnapshotChange?: (snapshot: PrescriptionSnapshot) => void;
};

const PILL_TINTS: readonly { color: string; tint: string }[] = [
  { color: '#3D6CE9', tint: '#EDF2FF' },
  { color: '#1E9E6A', tint: '#E9F8F1' },
  { color: '#6B4FC8', tint: '#EFEAFF' },
  { color: '#D07A1F', tint: '#FFF4E5' },
];

export function PrescriptionSection({
  appointmentId,
  reloadKey = 0,
  readOnly = false,
  onDirtyChange,
  onSnapshotChange,
}: Props) {
  const rx = usePrescription(appointmentId, reloadKey);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DraftMedication | null>(null);

  const editable = rx.editable && !readOnly;

  useEffect(() => {
    onDirtyChange?.(editable && rx.dirty);
  }, [editable, rx.dirty, onDirtyChange]);

  useEffect(() => {
    onSnapshotChange?.({
      dirty: editable && rx.dirty,
      hasSavedPrescription: Boolean(rx.prescription && rx.prescription.items.length > 0),
      itemsCount: rx.items.length,
      generatingPdf: rx.generatingPdf,
      editable,
      canExportPdf: rx.canExportPdf,
      generatePdf: rx.generatePdf,
    });
  }, [
    editable,
    rx.dirty,
    rx.prescription,
    rx.items.length,
    rx.generatingPdf,
    rx.canExportPdf,
    rx.generatePdf,
    onSnapshotChange,
  ]);

  const openAddDialog = () => {
    setEditingItem(null);
    setDialogOpen(true);
  };

  const openEditDialog = (item: DraftMedication) => {
    setEditingItem(item);
    setDialogOpen(true);
  };

  const handleMedicationSubmit = (medication: Medication) => {
    const ok = rx.addOrUpdateMedication(medication, editingItem?.key ?? null);
    if (ok) {
      setDialogOpen(false);
      setEditingItem(null);
    }
  };

  const statusTag = !editable
    ? { tone: 'neutral' as const, label: 'Solo lectura' }
    : rx.dirty
      ? { tone: 'warning' as const, label: 'Sin guardar' }
      : rx.prescription
        ? { tone: 'success' as const, label: 'Guardada' }
        : { tone: 'info' as const, label: 'Opcional' };

  return (
    <section className="rx-pad vm-scope" aria-labelledby="rx-pad-title">
      <header className="rx-pad__header">
        <div className="rx-pad__brand">
          <span className="rx-pad__badge" aria-hidden="true">Rx</span>
          <div className="rx-pad__title-copy">
            <h3 id="rx-pad-title">Receta médica</h3>
            <p className="rx-pad__meta">
              <span>{rx.veterinarian || 'Veterinario'}</span>
              <span aria-hidden="true">·</span>
              <span className="vm-table__num">{rx.issuedAt}</span>
            </p>
          </div>
        </div>
        {rx.view ? <StatusTag tone={statusTag.tone}>{statusTag.label}</StatusTag> : null}
      </header>

      <div className="rx-pad__body">
        {rx.loading ? <p className="rx-pad__state">Cargando receta médica…</p> : null}

        {!rx.loading && rx.loadError ? (
          <p className="rx-pad__error" role="alert">
            <InfoIcon size={15} />
            <span>{rx.loadError}</span>
          </p>
        ) : null}

        {!rx.loading && rx.view ? (
          <>
            {!editable && rx.view.readOnlyReason ? (
              <p className="rx-pad__notice" role="status">
                <LockIcon size={15} />
                <span>{rx.view.readOnlyReason}. La receta se muestra en modo solo lectura.</span>
              </p>
            ) : null}

            {rx.error ? (
              <p className="rx-pad__error" role="alert">
                <InfoIcon size={15} />
                <span>{rx.error}</span>
              </p>
            ) : null}

            {rx.items.length > 0 ? (
              <div className="rx-table-wrap">
                <table className="rx-table" aria-label="Medicamentos de la receta">
                  <thead>
                    <tr>
                      <th scope="col">Medicamento</th>
                      <th scope="col">Dosis</th>
                      <th scope="col">Frecuencia</th>
                      <th scope="col">Duración</th>
                      <th scope="col">Vía</th>
                      {editable ? (
                        <th scope="col" className="rx-table__actions">
                          <span className="vm-sr-only">Acciones</span>
                        </th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {rx.items.map((item, index) => {
                      const palette = PILL_TINTS[index % PILL_TINTS.length];
                      return (
                        <tr key={item.key} aria-label={item.medicationName}>
                          <td>
                            <div className="rx-med">
                              <span
                                className="rx-med__pill"
                                style={{ background: palette.tint, color: palette.color }}
                                aria-hidden="true"
                              >
                                <PillIcon size={16} />
                              </span>
                              <div className="rx-med__copy">
                                <strong>{item.medicationName}</strong>
                                <span>
                                  {item.presentation}
                                  {item.concentration ? ` · ${item.concentration}` : ''}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>{formatDose(item)}</td>
                          <td>{item.frequency}</td>
                          <td>{item.duration}</td>
                          <td>{ROUTE_LABELS[item.route]}</td>
                          {editable ? (
                            <td className="rx-table__actions">
                              <div className="rx-table__buttons">
                                <button
                                  type="button"
                                  className="rx-icon-btn"
                                  aria-label={`Editar ${item.medicationName}`}
                                  title="Editar"
                                  onClick={() => openEditDialog(item)}
                                >
                                  <PencilIcon size={15} />
                                </button>
                                <button
                                  type="button"
                                  className="rx-icon-btn rx-icon-btn--danger"
                                  aria-label={`Retirar ${item.medicationName}`}
                                  title="Retirar"
                                  onClick={() => void rx.removeMedication(item)}
                                >
                                  <TrashIcon size={15} />
                                </button>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : !editable ? (
              <p className="rx-pad__empty">No hay medicamentos registrados en esta receta.</p>
            ) : null}

            {editable ? (
              <button type="button" className="rx-pad__add-btn" onClick={openAddDialog}>
                <PlusIcon size={17} />
                Agregar medicamento
              </button>
            ) : null}

            {editable ? (
              <div className="rx-pad__notes-form">
                <div className="vm-field">
                  <label className="rx-field-label" htmlFor="prescription-generalIndications">
                    Indicaciones generales
                  </label>
                  <div className="rx-textarea-wrap">
                    <textarea
                      id="prescription-generalIndications"
                      rows={2}
                      maxLength={L.indicationsMax + 20}
                      value={rx.generalIndications}
                      placeholder="Opcional"
                      onChange={(event) => rx.setGeneralIndications(event.target.value)}
                    />
                    <span
                      className={`rx-textarea-counter vm-table__num${rx.generalIndications.trim().length > L.indicationsMax ? ' is-error' : ''}`}
                    >
                      {rx.generalIndications.trim().length}/{L.indicationsMax}
                    </span>
                  </div>
                </div>

                <div className="vm-field">
                  <label className="rx-field-label" htmlFor="prescription-observations">
                    Observaciones de la receta
                  </label>
                  <div className="rx-textarea-wrap">
                    <textarea
                      id="prescription-observations"
                      rows={2}
                      maxLength={L.observationsMax + 20}
                      value={rx.observations}
                      placeholder="Opcional"
                      onChange={(event) => rx.setObservations(event.target.value)}
                    />
                    <span
                      className={`rx-textarea-counter vm-table__num${rx.observations.trim().length > L.observationsMax ? ' is-error' : ''}`}
                    >
                      {rx.observations.trim().length}/{L.observationsMax}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              (rx.prescription?.generalIndications || rx.prescription?.observations) ? (
                <div className="rx-pad__notes-readonly">
                  <div>
                    <span className="rx-field-label">Indicaciones generales</span>
                    <div className="rx-ro-box">{rx.prescription?.generalIndications || '—'}</div>
                  </div>
                  <div>
                    <span className="rx-field-label">Observaciones de la receta</span>
                    <div className="rx-ro-box">{rx.prescription?.observations || '—'}</div>
                  </div>
                </div>
              ) : null
            )}

            {editable && rx.dirty ? (
              <div className="rx-pad__unsaved-bar">
                <span className="rx-pad__unsaved">
                  <InfoIcon size={14} /> Cambios sin guardar
                </span>
                <button type="button" className="rx-pad__discard-link" onClick={rx.discardChanges}>
                  Descartar
                </button>
              </div>
            ) : null}

            {(editable || rx.canExportPdf) ? (
              <div className="rx-pad__actions">
                {rx.canExportPdf ? (
                  <button
                    type="button"
                    className="vm-btn vm-btn--secondary vm-btn--sm"
                    disabled={rx.generatingPdf || rx.saving}
                    onClick={() => void rx.generatePdf()}
                  >
                    <DownloadIcon size={15} />
                    {rx.generatingPdf ? 'Generando PDF…' : 'Generar PDF'}
                  </button>
                ) : null}
                {editable ? (
                  <button
                    type="button"
                    className="vm-btn vm-btn--primary vm-btn--sm"
                    disabled={rx.saving}
                    onClick={() => void rx.save()}
                  >
                    {rx.saving ? 'Guardando…' : 'Guardar receta médica'}
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>

      <MedicationDialog
        open={dialogOpen}
        initialMedication={editingItem}
        onSubmit={handleMedicationSubmit}
        onCancel={() => {
          setDialogOpen(false);
          setEditingItem(null);
        }}
      />
    </section>
  );
}
