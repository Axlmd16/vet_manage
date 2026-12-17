import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClinicalAttentionPage } from './clinical-attention-page';

const { getContextMock, startMock, registerMock, hasPermissionMock, showToastMock } = vi.hoisted(() => ({
  getContextMock: vi.fn(),
  startMock: vi.fn(),
  registerMock: vi.fn(),
  hasPermissionMock: vi.fn(),
  showToastMock: vi.fn(),
}));

vi.mock('./appointments-api', () => ({
  appointmentsApi: {
    getClinicalAttentionContext: getContextMock,
    startClinicalAttention: startMock,
    registerClinicalAttention: registerMock,
  },
}));

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: hasPermissionMock }),
}));

vi.mock('../../../common/components/toast-context', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

const baseContext = {
  appointmentId: 'appt-1',
  appointmentStatus: 'EN_CURSO',
  appointmentDate: '2026-12-16T10:00:00Z',
  canStart: false,
  canRegister: true,
  patient: { id: 'p1', name: 'Luna', status: 'ACTIVE' },
  client: { id: 'c1', name: 'Ana Lopez', status: 'ACTIVE' },
  clinicalHistory: { id: 'h1', historyNumber: 'HC-000001' },
  clinicalAttention: null,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/appointments/appointments/appt-1/clinical-attention']}>
      <Routes>
        <Route path="/appointments/appointments/:id/clinical-attention" element={<ClinicalAttentionPage />} />
        <Route path="/appointments/appointments" element={<div>lista citas</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ClinicalAttentionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hasPermissionMock.mockImplementation((p: string) => p === 'consultations:create');
  });

  it('muestra validación de razón vacía', async () => {
    getContextMock.mockResolvedValue(baseContext);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Registro de atención clínica');
    await user.click(screen.getByRole('button', { name: 'Guardar Atención Clínica' }));
    expect(await screen.findByText('La razón de cita es obligatoria')).toBeInTheDocument();
  });

  it('muestra validación de diagnóstico vacío', async () => {
    getContextMock.mockResolvedValue(baseContext);
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Registro de atención clínica');
    await user.type(screen.getByPlaceholderText('Describa la razón de la cita'), 'Malestar desde ayer');
    await user.click(screen.getByRole('button', { name: 'Guardar Atención Clínica' }));
    expect(await screen.findByText('El diagnóstico es obligatorio')).toBeInTheDocument();
  });

  it('muestra error de concurrencia del backend', async () => {
    getContextMock.mockResolvedValue(baseContext);
    const { ApiError } = await import('../../../infrastructure/api/http-client');
    registerMock.mockRejectedValue(new ApiError('La atención fue modificada por otro usuario. Recargue la información', 409));
    const user = userEvent.setup();
    renderPage();
    await screen.findByText('Registro de atención clínica');
    await user.type(screen.getByPlaceholderText('Describa la razón de la cita'), 'Malestar desde ayer');
    await user.type(screen.getByPlaceholderText('Ingrese el diagnóstico'), 'Gastroenteritis aguda probable');
    await user.click(screen.getByRole('button', { name: 'Guardar Atención Clínica' }));
    expect(await screen.findByText('La atención fue modificada por otro usuario. Recargue la información')).toBeInTheDocument();
  });
});
