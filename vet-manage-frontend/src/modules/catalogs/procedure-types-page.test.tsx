import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../common/components/toast-context';
import { procedureTypesApi } from './procedure-types.service';
import { ProcedureTypesPage } from './procedure-types-page';

vi.mock('./procedure-types.service', () => ({
  procedureTypesApi: {
    list: vi.fn(),
    register: vi.fn(),
  },
}));

let permissions = new Set<string>();
vi.mock('../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (permission: string) => permissions.has(permission) }),
}));

const createdType = {
  id: 'pt-1',
  name: 'Cirugía',
  description: 'Procedimientos quirúrgicos',
  isActive: true,
  createdAt: '2026-12-03T00:00:00.000Z',
  updatedAt: '2026-12-03T00:00:00.000Z',
};

function renderPage() {
  const showToast = vi.fn();
  render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <ProcedureTypesPage />
    </ToastContext.Provider>,
  );
  return { showToast };
}

describe('ProcedureTypesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions = new Set(['procedure-types:read', 'procedure-types:create']);
    vi.mocked(procedureTypesApi.list).mockResolvedValue([]);
  });

  it('requires a non-blank name before registering', async () => {
    renderPage();
    await screen.findByText('No hay tipos de procedimiento registrados');
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo tipo' }));
    await userEvent.type(screen.getByLabelText(/nombre/i), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar tipo' }));

    expect(screen.getByRole('alert')).toHaveTextContent('El nombre es obligatorio');
    expect(procedureTypesApi.register).not.toHaveBeenCalled();
  });

  it('registers a type and confirms its active default state', async () => {
    vi.mocked(procedureTypesApi.register).mockResolvedValue(createdType);
    const { showToast } = renderPage();
    await screen.findByText('No hay tipos de procedimiento registrados');
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo tipo' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/nombre/i), '  Cirugía  ');
    await userEvent.type(within(dialog).getByLabelText(/descripción/i), ' Procedimientos quirúrgicos ');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar tipo' }));

    await waitFor(() => {
      expect(procedureTypesApi.register).toHaveBeenCalledWith({
        name: 'Cirugía',
        description: 'Procedimientos quirúrgicos',
      });
    });
    expect(await screen.findByText('Cirugía')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(showToast).toHaveBeenCalledWith('Tipo de procedimiento registrado exitosamente', 'success');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('surfaces a duplicate-name conflict from the API', async () => {
    vi.mocked(procedureTypesApi.register).mockRejectedValue(new Error('La categoría "Eutanasia" ya existe'));
    const { showToast } = renderPage();
    await screen.findByText('No hay tipos de procedimiento registrados');
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo tipo' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/nombre/i), 'Eutanasia');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar tipo' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('La categoría "Eutanasia" ya existe');
    expect(showToast).toHaveBeenCalledWith('La categoría "Eutanasia" ya existe', 'error');
  });
});
