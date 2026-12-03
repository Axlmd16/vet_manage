import { useEffect, useState } from 'react';
import { useToast } from '../../../common/components/toast-context';
import { useAuth } from '../../auth/auth-context';
import { formatRegisteredAt, VACCINATION_MESSAGES } from '../schemas/vaccination';
import { vaccinationsApi } from '../services/vaccinations-api';
import type { RegisterVaccinationDraft, Vaccination } from '../types';
import { VaccinationForm } from './vaccination-form';
import './vaccinations.css';

type Props = {
  patient: {
    id: string;
    name: string;
    status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED';
    birthDate: string;
    weightKg: number;
  };
};

// Sección «Vacunaciones» de la ficha del paciente (HU-21).
export function PatientVaccinationsSection({ patient }: Props) {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canRead = hasPermission('vaccinations:read');
  const canCreate = hasPermission('vaccinations:create') && patient.status === 'ACTIVE';
  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    if (!canRead) return;
    let active = true;
    vaccinationsApi
      .listByPatient(patient.id)
      .then((found) => {
        if (!active) return;
        setVaccinations(found);
        setState('ready');
      })
      .catch(() => { if (active) setState('error'); });
    return () => { active = false; };
  }, [canRead, patient.id]);

  if (!canRead) return null;

  const register = async (draft: RegisterVaccinationDraft) => {
    const created = await vaccinationsApi.register(patient.id, draft);
    setVaccinations((current) => [created, ...current]);
    setFormOpen(false);
    showToast(VACCINATION_MESSAGES.registered, 'success');
  };

  return (
    <section className="patient-vaccinations" aria-labelledby="patient-vaccinations-title">
      <header className="patient-vaccinations__header">
        <h4 id="patient-vaccinations-title">Vacunaciones</h4>
        {canCreate && !formOpen && (
          <button type="button" className="button button--secondary button--small" onClick={() => setFormOpen(true)}>
            Registrar vacunación
          </button>
        )}
      </header>

      {formOpen && (
        <VaccinationForm
          patientName={patient.name}
          birthDate={patient.birthDate}
          weightKg={patient.weightKg}
          onSubmit={register}
          onCancel={() => setFormOpen(false)}
        />
      )}

      {state === 'loading' && <p className="patient-vaccinations__empty">Cargando vacunaciones…</p>}
      {state === 'error' && <p className="field-error" role="alert">No se pudieron cargar las vacunaciones</p>}
      {state === 'ready' && vaccinations.length === 0 && (
        <p className="patient-vaccinations__empty">El paciente no tiene vacunaciones registradas.</p>
      )}
      {state === 'ready' && vaccinations.length > 0 && (
        <div className="product-table-wrap">
          <table className="product-table patient-vaccinations__table" aria-label="Vacunaciones del paciente">
            <thead>
              <tr>
                <th>Aplicación</th>
                <th>Vacuna</th>
                <th>Laboratorio</th>
                <th>Lote</th>
                <th>Dosis</th>
                <th>Próxima</th>
                <th>Responsable</th>
                <th>Registrado</th>
              </tr>
            </thead>
            <tbody>
              {vaccinations.map((item) => (
                <tr key={item.id}>
                  <td>{item.applicationDate}</td>
                  <td>{item.vaccineName}</td>
                  <td>{item.laboratory}</td>
                  <td>{item.lot}</td>
                  <td>{item.dose}</td>
                  <td>{item.nextDoseDate ?? '—'}</td>
                  <td>{item.appliedBy.fullName}</td>
                  <td>{formatRegisteredAt(item.registeredAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
