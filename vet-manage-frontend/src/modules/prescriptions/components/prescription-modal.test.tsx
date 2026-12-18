import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../infrastructure/api/http-client';
import type { PrescriptionView } from '../types';
import { PrescriptionModal } from './prescription-modal';

const { getMock, saveMock, showToastMock, confirmMock } = vi.hoisted(() => ({
  getMock: vi.fn(),
  saveMock: vi.fn(),
  showToastMock: vi.fn(),
  confirmMock: vi.fn(),
}));

vi.mock('../services/prescriptions-api', () => ({ prescriptionsApi: { get: getMock, save: saveMock } }));
vi.mock('../../../common/components/toast-context', () => ({
  useToast: () => ({ showToast: showToastMock, confirm: confirmMock }),
}));
vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ session: { user: { firstName: 'Valeria', lastName: 'Vet' } } }),
}));

const amoxicillin = {
  id: 'it-1',
  position: 0,
  medicationName: 'Amoxicilina',
  presentation: 'Tabletas',
  concentration: '250 mg',
  doseAmount: 1,
  doseUnit: 'TABLET' as const,
  route: 'ORAL' as const,
  frequency: 'Cada 12 horas',
  duration: '7 días',
};

const meloxicam = { ...amoxicillin, id: 'it-2', position: 1, medicationName: 'Meloxicam', presentation: 'Suspensión oral', concentration: null, doseAmount: 0.5, doseUnit: 'ML' as const };

function view(overrides: Partial<PrescriptionView> = {}): PrescriptionView {
  return {
    appointmentId: 'appt-1',
    appointmentStatus: 'EN_CURSO',
    editable: true,
    readOnlyReason: null,
    clinicalAttentionId: null,
    patient: { id: 'p1', name: 'Luna' },
    client: { id: 'c1', name: 'Ana López' },
    prescription: null,
    ...overrides,
  };
}

const saved = (items = [amoxicillin, meloxicam]) => ({
  id: 'rx-1',
  generalIndications: 'Dar con comida',
  observations: null,
  issuedAt: '2026-12-17T15:00:00.000Z',
  issuedAtLabel: '17-12-2026 10:00',
  issuedBy: { id: 'u1', name: 'Valeria Vet' },
  updatedAt: null,
  updatedAtLabel: null,
  updatedBy: null,
  items,
});

// fireEvent.change llena cada campo de una vez; userEvent.type escribe letra por letra y es lento.
function typeInto(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function fillMedication(user: ReturnType<typeof userEvent.setup>) {
  typeInto(/Nombre del medicamento/, 'Amoxicilina');
  typeInto(/Presentación/, 'Tabletas');
  typeInto(/^Dosis/, '1');
  await user.selectOptions(screen.getByLabelText(/Unidad de medida/), 'TABLET');
  await user.selectOptions(screen.getByLabelText(/Vía de administración/), 'ORAL');
  typeInto(/Frecuencia/, 'Cada 12 horas');
  typeInto(/Duración del tratamiento/, '7 días');
}

describe('PrescriptionModal (HU-34)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    confirmMock.mockResolvedValue(true);
  });

  it('agrega un medicamento al listado y muestra fecha de emisión y veterinario responsable (Esc. 2)', async () => {
    getMock.mockResolvedValue(view());
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);

    await screen.findByText('Aún no se han agregado medicamentos a la receta.');
    expect(screen.getByText('Valeria Vet')).toBeInTheDocument();
    expect(screen.getByText(/^\d{2}-\d{2}-\d{4} \d{2}:\d{2}$/)).toBeInTheDocument();

    await fillMedication(user);
    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    const row = screen.getByRole('listitem', { name: /Amoxicilina/ });
    expect(within(row).getByText('1 tableta(s)')).toBeInTheDocument();
    expect(within(row).getByText('Oral')).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre del medicamento/)).toHaveValue('');
  });

  it('no agrega el medicamento si faltan datos obligatorios', async () => {
    getMock.mockResolvedValue(view());
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);
    await screen.findByText('Aún no se han agregado medicamentos a la receta.');

    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(screen.getByText('El nombre del medicamento es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('Seleccione la vía de administración')).toBeInTheDocument();
    expect(screen.getByText('Aún no se han agregado medicamentos a la receta.')).toBeInTheDocument();
  });

  it('guarda la receta completa con indicaciones generales (Esc. 1)', async () => {
    getMock.mockResolvedValue(view());
    saveMock.mockResolvedValue(view({ prescription: saved([amoxicillin]) }));
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);
    await screen.findByText('Aún no se han agregado medicamentos a la receta.');

    await fillMedication(user);
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    typeInto(/Indicaciones generales/, 'Dar con comida');
    await user.click(screen.getByRole('button', { name: 'Guardar receta médica' }));

    expect(saveMock).toHaveBeenCalledWith('appt-1', {
      generalIndications: 'Dar con comida',
      observations: undefined,
      items: [
        {
          medicationName: 'Amoxicilina',
          presentation: 'Tabletas',
          concentration: null,
          doseAmount: 1,
          doseUnit: 'TABLET',
          route: 'ORAL',
          frequency: 'Cada 12 horas',
          duration: '7 días',
        },
      ],
    });
    expect(showToastMock).toHaveBeenCalledWith('Receta médica guardada exitosamente', 'success');
    expect(await screen.findByText('17-12-2026 10:00')).toBeInTheDocument();
  });

  it('no guarda una receta sin medicamentos', async () => {
    getMock.mockResolvedValue(view());
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);
    await screen.findByText('Aún no se han agregado medicamentos a la receta.');

    await user.click(screen.getByRole('button', { name: 'Guardar receta médica' }));

    expect(saveMock).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith('Agregue al menos un medicamento a la receta', 'error');
  });

  it('edita un medicamento y refleja los cambios en el listado (Esc. 3 y 5)', async () => {
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Editar Amoxicilina' }));
    expect(screen.getByLabelText(/Nombre del medicamento/)).toHaveValue('Amoxicilina');
    typeInto(/Frecuencia/, 'Cada 8 horas');
    await user.click(screen.getByRole('button', { name: 'Actualizar' }));

    const row = screen.getByRole('listitem', { name: /Amoxicilina/ });
    expect(within(row).getByText('Cada 8 horas')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: /Meloxicam/ })).toBeInTheDocument();
  });

  it('retira solo el medicamento elegido tras confirmar (Esc. 6)', async () => {
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Retirar Amoxicilina' }));

    expect(confirmMock).toHaveBeenCalledWith('¿Desea retirar "Amoxicilina" de la receta?', 'Retirar', 'danger');
    await waitFor(() => expect(screen.queryByRole('listitem', { name: /Amoxicilina/ })).not.toBeInTheDocument());
    expect(screen.getByRole('listitem', { name: /Meloxicam/ })).toBeInTheDocument();
  });

  it('conserva el medicamento si se cancela la confirmación', async () => {
    confirmMock.mockResolvedValue(false);
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Retirar Amoxicilina' }));

    expect(screen.getByRole('listitem', { name: /Amoxicilina/ })).toBeInTheDocument();
  });

  it('muestra la receta en solo lectura si la atención está finalizada (Esc. 4)', async () => {
    getMock.mockResolvedValue(
      view({
        appointmentStatus: 'FINALIZADA',
        editable: false,
        readOnlyReason: 'La receta no se puede modificar porque la atención clínica está finalizada',
        prescription: saved(),
      }),
    );
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);

    expect(await screen.findByText(/La receta se muestra en modo solo lectura/)).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: /Amoxicilina/ })).toBeInTheDocument();
    expect(screen.getByText('Dar con comida')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Retirar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar receta médica' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Nombre del medicamento/)).not.toBeInTheDocument();
  });

  it('recarga en solo lectura si la API rechaza el guardado por atención finalizada', async () => {
    const message = 'La receta no se puede modificar porque la atención clínica está finalizada';
    getMock
      .mockResolvedValueOnce(view({ prescription: saved() }))
      .mockResolvedValueOnce(view({ editable: false, readOnlyReason: message, prescription: saved() }));
    saveMock.mockRejectedValue(new ApiError(message, 409, { code: "PRESCRIPTION_READ_ONLY" }));
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={vi.fn()} />);

    await user.click(await screen.findByRole('button', { name: 'Guardar receta médica' }));

    expect(showToastMock).toHaveBeenCalledWith(message, 'error');
    expect(await screen.findByText(/La receta se muestra en modo solo lectura/)).toBeInTheDocument();
  });

  it('pide confirmación antes de cerrar con cambios sin guardar', async () => {
    confirmMock.mockResolvedValue(false);
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={onClose} />);

    await screen.findByLabelText(/Observaciones/);
    typeInto(/Observaciones/, 'Control en 7 días');
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(confirmMock).toHaveBeenCalledWith(
      'La receta tiene cambios sin guardar. ¿Desea cerrar sin guardar?',
      'Cerrar sin guardar',
      'danger',
      'Seguir editando',
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
