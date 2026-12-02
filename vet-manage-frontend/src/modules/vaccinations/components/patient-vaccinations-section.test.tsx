import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { vaccinationsApi } from '../services/vaccinations-api';
import type { Vaccination } from '../types';
import { PatientVaccinationsSection } from './patient-vaccinations-section';

vi.mock('../services/vaccinations-api', () => ({
  vaccinationsApi: { listVaccines: vi.fn(), listByPatient: vi.fn(), register: vi.fn() },
}));

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({ useAuth: () => ({ hasPermission: (key: string) => permissions.has(key) }) }));

const showToast = vi.fn();
const patient: { id: string; name: string; status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED'; birthDate: string; weightKg: number } = {
  id: 'pt-1', name: 'Firulais', status: 'ACTIVE', birthDate: '10-05-2024', weightKg: 12.5,
};

const rabia: Vaccination = {
  id: 'v-1',
  vaccineName: 'Rabia',
  laboratory: 'Zoetis',
  lot: 'A123',
  dose: '1 ml',
  doseAmount: 1,
  doseUnit: 'ML',
  applicationDate: '15-05-2026',
  nextDoseDate: '15-05-2027',
  observations: null,
  appliedBy: { id: 'u-vet', fullName: 'Valeria Veterinaria QA' },
  registeredAt: '2026-05-15T16:30:00.000Z',
};

const VET = ['vaccinations:read', 'vaccinations:create'];

function renderSection(keys: string[], overrides: Partial<typeof patient> = {}) {
  permissions = new Set(keys);
  render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <PatientVaccinationsSection patient={{ ...patient, ...overrides }} />
    </ToastContext.Provider>,
  );
}

async function openForm() {
  renderSection(VET);
  await userEvent.click(await screen.findByRole('button', { name: 'Registrar vacunación' }));
  const form = screen.getByRole('form', { name: 'Registrar vacunación' });
  await within(form).findByRole('option', { name: 'Rabia' });
  return form;
}

async function fillValid(form: HTMLElement) {
  await userEvent.selectOptions(within(form).getByLabelText(/Vacuna/), 'static-rabia');
  await userEvent.type(within(form).getByLabelText(/Fecha de aplicación/), '15052026');
  await userEvent.type(within(form).getByLabelText(/Lote/), 'A123');
  await userEvent.type(within(form).getByLabelText(/Dosis/), '1 ml');
}

describe('PatientVaccinationsSection (HU-21)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(vaccinationsApi.listByPatient).mockResolvedValue([rabia]);
    vi.mocked(vaccinationsApi.listVaccines).mockResolvedValue([
      { id: 'static-rabia', name: 'Rabia', laboratory: 'Zoetis' },
      { id: 'static-triple-felina', name: 'Triple felina', laboratory: 'Boehringer Ingelheim' },
    ]);
  });

  // Visibilidad por rol y estado
  it('muestra la lista con responsable y fecha de registro DD-MM-AAAA HH:mm', async () => {
    renderSection(VET);

    const table = await screen.findByRole('table', { name: 'Vacunaciones del paciente' });
    expect(within(table).getByText('Rabia')).toBeInTheDocument();
    expect(within(table).getByText('Valeria Veterinaria QA')).toBeInTheDocument();
    expect(within(table).getByText('15-05-2026 11:30')).toBeInTheDocument();
  });

  it('no muestra la sección sin vaccinations:read (Recepcionista)', () => {
    renderSection(['pets:read', 'pets:update']);

    expect(screen.queryByRole('heading', { name: 'Vacunaciones' })).not.toBeInTheDocument();
    expect(vaccinationsApi.listByPatient).not.toHaveBeenCalled();
  });

  it.each([['Inactivo', 'INACTIVE'], ['De baja', 'DEACTIVATED']] as const)('no muestra «Registrar vacunación» para un paciente %s', async (_, status) => {
    renderSection(VET, { status });

    await screen.findByRole('table', { name: 'Vacunaciones del paciente' });
    expect(screen.queryByRole('button', { name: 'Registrar vacunación' })).not.toBeInTheDocument();
  });

  it('avisa cuando el paciente no tiene vacunaciones', async () => {
    vi.mocked(vaccinationsApi.listByPatient).mockResolvedValueOnce([]);
    renderSection(VET);

    expect(await screen.findByText('El paciente no tiene vacunaciones registradas.')).toBeInTheDocument();
  });

  // Formulario
  it('muestra el peso vigente en el encabezado (Esc. 9) y el aviso de selección en desarrollo para QA', async () => {
    const form = await openForm();

    expect(within(form).getByText('Peso vigente: 12,5 kg')).toBeInTheDocument();
    expect(within(form).getByRole('note')).toHaveTextContent(
      'Selección de vacuna en desarrollo: por ahora se usa una lista fija; se conectará con el inventario (Módulo 3). Este apartado no forma parte de las pruebas de QA.',
    );
    expect(within(form).queryByLabelText(/Responsable/)).not.toBeInTheDocument();
  });

  it('completa el laboratorio al elegir la vacuna (solo lectura)', async () => {
    const form = await openForm();

    await userEvent.selectOptions(within(form).getByLabelText(/Vacuna/), 'static-triple-felina');

    expect(within(form).getByLabelText(/Laboratorio/)).toHaveValue('Boehringer Ingelheim');
    expect(within(form).getByLabelText(/Laboratorio/)).toHaveAttribute('readonly');
  });

  it('registra, cierra el formulario, agrega la vacunación arriba y muestra el mensaje (Esc. 1)', async () => {
    vi.mocked(vaccinationsApi.register).mockResolvedValue({ ...rabia, id: 'v-2', applicationDate: '02-12-2026', lot: 'B77' });
    const form = await openForm();
    await fillValid(form);

    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));

    expect(vaccinationsApi.register).toHaveBeenCalledWith('pt-1', {
      applicationDate: '15-05-2026', vaccineId: 'static-rabia', lot: 'A123', dose: '1 ml',
    });
    expect(showToast).toHaveBeenCalledWith('Vacunación registrada exitosamente', 'success');
    expect(screen.queryByRole('form', { name: 'Registrar vacunación' })).not.toBeInTheDocument();
    const rows = within(screen.getByRole('table', { name: 'Vacunaciones del paciente' })).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('B77');
  });

  it('no envía con obligatorios vacíos y los resalta (Esc. 3)', async () => {
    const form = await openForm();

    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));

    expect(vaccinationsApi.register).not.toHaveBeenCalled();
    expect(within(form).getByRole('alert')).toHaveTextContent('Por favor, complete todos los campos obligatorios');
    expect(within(form).getByLabelText(/Lote/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('no envía una dosis «0 ml» y resalta el campo (Esc. 6)', async () => {
    const form = await openForm();
    await fillValid(form);
    await userEvent.clear(within(form).getByLabelText(/Dosis/));
    await userEvent.type(within(form).getByLabelText(/Dosis/), '0 ml');

    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));

    expect(vaccinationsApi.register).not.toHaveBeenCalled();
    expect(within(form).getByLabelText(/Dosis/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('si la API rechaza, mantiene el formulario con su mensaje', async () => {
    vi.mocked(vaccinationsApi.register).mockRejectedValue(
      new ApiError('Solo se pueden registrar vacunaciones de pacientes activos', 409),
    );
    const form = await openForm();
    await fillValid(form);

    await userEvent.click(within(form).getByRole('button', { name: 'Guardar' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent('Solo se pueden registrar vacunaciones de pacientes activos');
    expect(within(form).getByRole('button', { name: 'Guardar' })).toBeEnabled();
  });

  it('«Cancelar» cierra el formulario sin llamar a la API', async () => {
    const form = await openForm();

    await userEvent.click(within(form).getByRole('button', { name: 'Cancelar' }));

    expect(vaccinationsApi.register).not.toHaveBeenCalled();
    expect(screen.queryByRole('form', { name: 'Registrar vacunación' })).not.toBeInTheDocument();
  });
});
