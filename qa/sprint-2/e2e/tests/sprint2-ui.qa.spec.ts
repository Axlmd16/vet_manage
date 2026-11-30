import { chromium, expect, firefox, test, webkit, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { API_URL, USERS, apiGet, apiLogin, login, toast } from '../support/helpers';

const RESTORE_SCRIPT = fileURLToPath(new URL('../../../staging/scripts/restore-staging.sh', import.meta.url));
const IDENTIFICATION = {
  activeClient: '1105021073',
  inactiveClient: '1105021065',
  carlos: '1105013336',
  luisRios: '1105013708',
  luisTorresActive: '1105021016',
} as const;
const SPECIES = {
  active: 'Especie QA Activa',
  inactive: 'Especie QA Inactiva',
} as const;
const BREEDS = {
  active: 'Raza QA Activa',
  inactive: 'Raza QA Inactiva',
} as const;

let stagingDirty = false;
const tokenCache = new Map<string, Promise<string>>();

test.setTimeout(120000);

function tokenFor(email: string): Promise<string> {
  let token = tokenCache.get(email);
  if (!token) {
    token = apiLogin(email);
    tokenCache.set(email, token);
  }
  return token;
}

type Role = { id: string; name: string; displayName: string; permissionKeys: string[] };
type PermissionCatalog = {
  roles: Role[];
  permissions: { key: string; displayName: string }[];
  protectedPermissionKeys: string[];
};
type List<T> = { items: T[]; total: number };
type Client = {
  id: string;
  identification: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  address: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED';
};
type User = {
  id: string;
  identification: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED';
  deactivatedAt?: string | null;
  deactivationReason?: string | null;
};
type Species = { id: string; name: string; description: string | null; isActive: boolean };
type Breed = { id: string; name: string; description: string | null; isActive: boolean };
type ApiResult<T> = { status: number; data: T | null };

test.afterEach(() => {
  if (!stagingDirty) return;
  execFileSync('bash', [RESTORE_SCRIPT], { stdio: 'pipe' });
  stagingDirty = false;
});

async function apiRequest<T>(path: string, token: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      ...init.headers,
    },
  });
  const body = (await response.json().catch(() => null)) as { data?: T } | null;
  return { status: response.status, data: body?.data ?? null };
}

async function getPermissionCatalog(token: string): Promise<PermissionCatalog> {
  return apiGet<PermissionCatalog>('/roles/permissions', token);
}

function roleByName(catalog: PermissionCatalog, name: string): Role {
  const role = catalog.roles.find((item) => item.name === name);
  expect(role, `Rol ${name} no encontrado`).toBeDefined();
  return role!;
}

async function setRolePermission(roleName: string, permissionKey: string, granted: boolean, adminToken: string) {
  const catalog = await getPermissionCatalog(adminToken);
  const role = roleByName(catalog, roleName);
  const keys = new Set(role.permissionKeys);
  if (granted) keys.add(permissionKey);
  else keys.delete(permissionKey);
  const response = await apiRequest<Role>(`/roles/${role.id}/permissions`, adminToken, {
    method: 'PUT',
    body: JSON.stringify({ permissionKeys: [...keys].sort() }),
  });
  expect(response.status, `No se pudo actualizar ${roleName}`).toBe(200);
  stagingDirty = true;
}

async function findClient(identification: string, token?: string): Promise<Client> {
  const result = await apiGet<List<Client>>(`/clients?search=${identification}`, token ?? (await tokenFor(USERS.receptionist)));
  const client = result.items.find((item) => item.identification === identification);
  expect(client, `Cliente ${identification} no encontrado`).toBeDefined();
  return client!;
}

async function findUser(identification: string, token: string): Promise<User> {
  const result = await apiGet<List<User>>(`/users?q=${identification}`, token);
  const user = result.items.find((item) => item.identification === identification);
  expect(user, `Usuario ${identification} no encontrado`).toBeDefined();
  return user!;
}

async function findSpecies(name: string, token?: string): Promise<Species> {
  const species = await apiGet<Species[]>('/pets/species', token ?? (await tokenFor(USERS.veterinarian)));
  const found = species.find((item) => item.name === name);
  expect(found, `Especie ${name} no encontrada`).toBeDefined();
  return found!;
}

async function findBreed(name: string, token?: string): Promise<Breed> {
  const breeds = await apiGet<Breed[]>('/pets/breeds', token ?? (await tokenFor(USERS.veterinarian)));
  const found = breeds.find((item) => item.name === name);
  expect(found, `Raza ${name} no encontrada`).toBeDefined();
  return found!;
}

async function searchClient(page: Page, identification: string, fullName: string) {
  await page.goto('/clients');
  await page.getByLabel('Buscar clientes').fill(identification);
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByRole('button', { name: `Editar a ${fullName}` })).toBeVisible();
}

async function searchUser(page: Page, identification: string, fullName: string) {
  await page.goto('/users');
  await page.getByLabel('Buscar usuarios').fill(identification);
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page.getByRole('button', { name: new RegExp(`(Editar a|Ver datos de) ${fullName}$`) })).toBeVisible();
}

async function openCatalog(page: Page, tab: 'species' | 'breeds') {
  await page.goto('/catalogs');
  await page.locator(`#catalog-tab-${tab}`).click();
}

async function searchSpecies(page: Page, term: string) {
  await page.getByLabel('Buscar especies por nombre').fill(term);
}

async function searchBreeds(page: Page, term: string) {
  await page.getByLabel('Buscar raza por nombre').fill(term);
  await page.waitForTimeout(400);
}

async function speciesRow(page: Page, name: string) {
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: `Ver información de ${name}`, exact: true }) });
}

async function breedRow(page: Page, name: string) {
  return page.getByRole('row').filter({ has: page.getByRole('button', { name: `Ver detalle de ${name}`, exact: true }) });
}

async function selectRole(page: Page, displayName: string) {
  await page.goto('/roles/permissions');
  await page.getByLabel('Seleccionar rol').selectOption({ label: displayName });
  await expect(page.getByRole('heading', { name: 'Gestionar permisos por rol' })).toBeVisible();
}

async function expectDenied(page: Page) {
  await expect(page.getByText('Acceso restringido')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No tiene permisos para realizar esta acción' })).toBeVisible();
}

test('CP-182 La cédula del cliente no se modifica desde la UI ni desde la API', async ({ page }) => {
  const clientToken = await tokenFor(USERS.receptionist);
  const client = await findClient(IDENTIFICATION.activeClient, clientToken);
  await login(page, USERS.receptionist);
  await searchClient(page, IDENTIFICATION.activeClient, 'Cliente Activo Sprint 2 QA');
  await page.getByRole('button', { name: 'Editar a Cliente Activo Sprint 2 QA', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar cliente' });
  const cedula = dialog.getByLabel('Cédula');
  await expect(cedula).toBeDisabled();
  await expect(cedula).toHaveValue(IDENTIFICATION.activeClient);
  await dialog.getByRole('button', { name: 'Cancelar' }).click();

  const changed = await apiRequest<Client>(`/clients/${client.id}`, clientToken, {
    method: 'PATCH',
    body: JSON.stringify({
      identification: '1105999999',
      firstName: client.firstName,
      lastName: client.lastName,
      email: client.email,
      phone: client.phone,
      address: client.address,
    }),
  });
  expect(changed.status).toBe(200);
  const after = await findClient(IDENTIFICATION.activeClient, clientToken);
  expect(after.identification).toBe(IDENTIFICATION.activeClient);
});

test('CP-186 El botón Activar no aparece para un cliente activo', async ({ page }) => {
  const clientToken = await tokenFor(USERS.receptionist);
  const client = await findClient(IDENTIFICATION.activeClient, clientToken);
  await login(page, USERS.receptionist);
  await searchClient(page, IDENTIFICATION.activeClient, 'Cliente Activo Sprint 2 QA');
  await expect(page.getByRole('button', { name: 'Activar', exact: true })).toHaveCount(0);
  const response = await apiRequest(`/clients/${client.id}/activate`, clientToken, { method: 'PATCH' });
  await expect.soft(toast(page)).not.toContainText('error');
  expect.soft([400, 409], 'La API debería rechazar la transición redundante').toContain(response.status);
});

test('CP-191 Cancelar la activación de un cliente conserva el estado inactivo', async ({ page }) => {
  const clientToken = await tokenFor(USERS.receptionist);
  const client = await findClient(IDENTIFICATION.inactiveClient, clientToken);
  await login(page, USERS.manager);
  await searchClient(page, IDENTIFICATION.inactiveClient, 'Cliente Inactivo Sprint 2 QA');
  const row = page.getByRole('row').filter({ hasText: IDENTIFICATION.inactiveClient });
  await row.getByRole('button', { name: 'Activar', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Activar cliente' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(row).toContainText('Inactivo');
  await expect(toast(page)).not.toContainText('Cliente activado correctamente');
  const after = await findClient(IDENTIFICATION.inactiveClient, clientToken);
  expect(after.status).toBe(client.status);
  expect(after.status).toBe('INACTIVE');
});

test('CP-195 El botón de cambio de estado de especie es condicional', async ({ page }) => {
  const vetToken = await tokenFor(USERS.veterinarian);
  const active = await findSpecies(SPECIES.active, vetToken);
  const inactive = await findSpecies(SPECIES.inactive, vetToken);
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'species');
  const activeRow = await speciesRow(page, SPECIES.active);
  const inactiveRow = await speciesRow(page, SPECIES.inactive);
  await expect(activeRow.getByRole('button', { name: `Inactivar ${SPECIES.active}`, exact: true })).toBeVisible();
  await expect(activeRow.getByRole('button', { name: `Activar ${SPECIES.active}`, exact: true })).toHaveCount(0);
  await expect(inactiveRow.getByRole('button', { name: `Activar ${SPECIES.inactive}`, exact: true })).toBeVisible();
  await expect(inactiveRow.getByRole('button', { name: `Inactivar ${SPECIES.inactive}`, exact: true })).toHaveCount(0);

  for (const role of [USERS.receptionist, USERS.technician]) {
    await login(page, role);
    await openCatalog(page, 'species');
    const readOnlyRow = await speciesRow(page, SPECIES.active);
    await expect(readOnlyRow.getByRole('button', { name: `Inactivar ${SPECIES.active}`, exact: true })).toHaveCount(0);
    await expect(readOnlyRow.getByRole('button', { name: `Activar ${SPECIES.active}`, exact: true })).toHaveCount(0);
    const roleToken = await apiLogin(role);
    const response = await apiRequest(`/pets/species/${active.id}/status`, roleToken, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: false }),
    });
    expect(response.status).toBe(403);
  }

  const redundant = await apiRequest(`/pets/species/${active.id}/status`, vetToken, {
    method: 'PATCH',
    body: JSON.stringify({ isActive: true }),
  });
  expect.soft([400, 409], 'La API debería rechazar la transición redundante').toContain(redundant.status);
  expect(inactive.id).not.toBe(active.id);
});

test('CP-196 Solo el Veterinario puede cambiar el estado de las especies', async ({ page }) => {
  const vetToken = await tokenFor(USERS.veterinarian);
  const active = await findSpecies(SPECIES.active, vetToken);
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'species');
  await expect((await speciesRow(page, SPECIES.active)).getByRole('button', { name: `Inactivar ${SPECIES.active}`, exact: true })).toBeVisible();

  for (const role of [USERS.receptionist, USERS.technician, USERS.cashier]) {
    await login(page, role);
    if (role === USERS.cashier) {
      await page.goto('/catalogs');
      await expect(page.getByRole('button', { name: `Inactivar ${SPECIES.active}`, exact: true })).toHaveCount(0);
      await expect(page.getByRole('button', { name: `Activar ${SPECIES.active}`, exact: true })).toHaveCount(0);
    } else {
      await openCatalog(page, 'species');
      await expect((await speciesRow(page, SPECIES.active)).getByRole('button', { name: `Inactivar ${SPECIES.active}`, exact: true })).toHaveCount(0);
    }
    const roleToken = await apiLogin(role);
    const response = await apiRequest(`/pets/species/${active.id}/status`, roleToken, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: false }),
    });
    expect(response.status).toBe(403);
  }
});

test('CP-198 El detalle de especie muestra nombre, descripción y estado', async ({ page }) => {
  const vetToken = await tokenFor(USERS.veterinarian);
  const species = await findSpecies(SPECIES.active, vetToken);
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'species');
  await searchSpecies(page, SPECIES.active);
  await page.getByRole('button', { name: `Ver información de ${SPECIES.active}`, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Información de la especie' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(SPECIES.active);
  await expect(dialog).toContainText(species.description ?? 'Especie activa dedicada a Sprint 2.');
  await expect(dialog).toContainText('Activa');
});

test('CP-199 Un veterinario busca especies por término exacto, parcial y con mayúsculas', async ({ page }) => {
  const roles = [USERS.manager, USERS.veterinarian, USERS.technician];
  const terms = [SPECIES.active, 'Especie QA', 'especie qa activa', 'ESPECIE QA ACTIVA'];
  for (const role of roles) {
    await login(page, role);
    await openCatalog(page, 'species');
    for (const term of terms) {
      await searchSpecies(page, term);
      await expect(page.getByRole('button', { name: `Ver información de ${SPECIES.active}`, exact: true })).toBeVisible();
    }
  }
});

test('CP-200 La búsqueda de especies controla caracteres y longitud', async ({ page }) => {
  const vetToken = await tokenFor(USERS.veterinarian);
  const total = (await apiGet<Species[]>('/pets/species', vetToken)).length;
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'species');
  const search = page.getByLabel('Buscar especies por nombre');
  await search.fill('');
  await expect(page.getByRole('button', { name: /Ver información de/ })).toHaveCount(total);
  await search.fill('E');
  await expect(page.getByRole('button', { name: /Ver información de/ })).not.toHaveCount(0);
  const hundred = 'E'.repeat(100);
  await search.fill(hundred);
  await expect(toast(page)).not.toContainText('Error');
  await expect.soft(search).toHaveAttribute('maxlength', '100');
  await search.fill(`${hundred}E`);
  await expect(toast(page)).not.toContainText('Error');
  await expect.soft(search).toHaveAttribute('maxlength', '100');
});

test('CP-201 La búsqueda de especies sin coincidencias muestra el mensaje vacío', async ({ page }) => {
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'species');
  await expect(page.getByRole('button', { name: /Ver información de/ }).first()).toBeVisible();
  const search = page.getByLabel('Buscar especies por nombre');
  for (const term of ['Especie inexistente QA', '###', '   ']) {
    await search.fill(term);
    await expect.soft(page.getByText('No se encontraron especies')).toBeVisible();
    await expect(toast(page)).not.toContainText('500');
  }
});

test('CP-202 El detalle de especie conserva descripción vacía y extensa', async ({ page }) => {
  const vetToken = await tokenFor(USERS.veterinarian);
  const longDescription = 'Descripción extensa de especie QA. '.repeat(20);
  for (const [name, description] of [
    ['Especie QA Descripción Vacía', ''],
    ['Especie QA Descripción Larga', longDescription],
  ] as const) {
    const response = await apiRequest<Species>('/pets/species', vetToken, {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    });
    expect(response.status).toBe(201);
    stagingDirty = true;
  }
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'species');
  for (const [name, description] of [
    ['Especie QA Descripción Vacía', ''],
    ['Especie QA Descripción Larga', longDescription],
  ] as const) {
    await searchSpecies(page, name);
    await page.getByRole('button', { name: `Ver información de ${name}`, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Información de la especie' });
    await expect(dialog).toContainText(name);
    if (description) await expect(dialog).toContainText(description);
    else await expect(dialog.getByText('Sin descripción')).toBeVisible();
    await dialog.getByRole('button', { name: 'Cerrar información' }).dispatchEvent('click');
    await expect(dialog).toHaveCount(0);
  }
});

test('CP-207 El botón de cambio de estado de raza es condicional', async ({ page }) => {
  const vetToken = await tokenFor(USERS.veterinarian);
  const active = await findBreed(BREEDS.active, vetToken);
  const inactive = await findBreed(BREEDS.inactive, vetToken);
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'breeds');
  await searchBreeds(page, BREEDS.active);
  const activeRow = await breedRow(page, BREEDS.active);
  await expect(activeRow.getByRole('button', { name: `Inactivar ${BREEDS.active}`, exact: true })).toBeVisible();
  await expect(activeRow.getByRole('button', { name: `Activar ${BREEDS.active}`, exact: true })).toHaveCount(0);
  await searchBreeds(page, BREEDS.inactive);
  const inactiveRow = await breedRow(page, BREEDS.inactive);
  await expect(inactiveRow.getByRole('button', { name: `Activar ${BREEDS.inactive}`, exact: true })).toBeVisible();
  await expect(inactiveRow.getByRole('button', { name: `Inactivar ${BREEDS.inactive}`, exact: true })).toHaveCount(0);

  for (const role of [USERS.receptionist, USERS.technician]) {
    await login(page, role);
    await openCatalog(page, 'breeds');
    await searchBreeds(page, BREEDS.active);
    const readOnlyRow = await breedRow(page, BREEDS.active);
    await expect(readOnlyRow.getByRole('button', { name: `Inactivar ${BREEDS.active}`, exact: true })).toHaveCount(0);
    await expect(readOnlyRow.getByRole('button', { name: `Activar ${BREEDS.active}`, exact: true })).toHaveCount(0);
    const roleToken = await apiLogin(role);
    const response = await apiRequest(`/pets/breeds/${active.id}/inactivate`, roleToken, { method: 'PATCH' });
    expect(response.status).toBe(403);
  }

  const redundantInactive = await apiRequest(`/pets/breeds/${inactive.id}/inactivate`, vetToken, { method: 'PATCH' });
  expect.soft([400, 409], 'La API debería rechazar la transición redundante').toContain(redundantInactive.status);
  const redundantActive = await apiRequest(`/pets/breeds/${active.id}/activate`, vetToken, { method: 'PATCH' });
  expect.soft([400, 409], 'La API debería rechazar la transición redundante').toContain(redundantActive.status);
});

test('CP-210 Cancelar el cambio de estado de una raza no modifica el estado', async ({ page }) => {
  const vetToken = await tokenFor(USERS.veterinarian);
  const active = await findBreed(BREEDS.active, vetToken);
  const inactive = await findBreed(BREEDS.inactive, vetToken);
  await login(page, USERS.veterinarian);
  await openCatalog(page, 'breeds');

  await searchBreeds(page, BREEDS.active);
  await page.getByRole('button', { name: `Inactivar ${BREEDS.active}`, exact: true }).click();
  const confirm = page.getByRole('alertdialog');
  await expect(confirm).toContainText(BREEDS.active);
  await expect.soft(confirm.getByRole('button', { name: 'Cancelar', exact: true })).toBeVisible();
  await confirm.getByRole('button', { name: 'No', exact: true }).dispatchEvent('click');
  await expect(confirm).toHaveCount(0);
  await expect((await breedRow(page, BREEDS.active))).toContainText('Activa');

  await openCatalog(page, 'breeds');
  await searchBreeds(page, BREEDS.inactive);
  await expect((await breedRow(page, BREEDS.inactive))).toBeVisible();
  await page.getByRole('button', { name: `Activar ${BREEDS.inactive}`, exact: true }).click();
  await expect.soft(confirm.getByRole('button', { name: 'Cancelar', exact: true })).toBeVisible();
  await confirm.getByRole('button', { name: 'No', exact: true }).dispatchEvent('click');
  await expect(confirm).toHaveCount(0);
  await expect((await breedRow(page, BREEDS.inactive))).toContainText('Inactiva');
  await expect(toast(page)).not.toContainText('Raza activada correctamente');

  expect((await findBreed(BREEDS.active, vetToken)).isActive).toBe(active.isActive);
  expect((await findBreed(BREEDS.inactive, vetToken)).isActive).toBe(inactive.isActive);
});

test('CP-222 La cédula del usuario no se modifica desde la UI ni desde la API', async ({ page }) => {
  const adminToken = await apiLogin(USERS.admin);
  const user = await findUser(IDENTIFICATION.carlos, adminToken);
  await login(page, USERS.admin);
  await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
  await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar usuario' });
  const cedula = dialog.getByLabel('Cédula');
  await expect(cedula).toBeDisabled();
  await expect(cedula).toHaveValue(IDENTIFICATION.carlos);
  await dialog.getByRole('button', { name: 'Cerrar' }).click();

  const response = await apiRequest<User>(`/users/${user.id}`, adminToken, {
    method: 'PATCH',
    body: JSON.stringify({
      identification: '1105999998',
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
    }),
  });
  expect(response.status).toBe(200);
  const after = await findUser(IDENTIFICATION.carlos, adminToken);
  expect(after.identification).toBe(IDENTIFICATION.carlos);
});

test('CP-223 Cancelar la edición de un usuario conserva los datos anteriores', async ({ page }) => {
  await login(page, USERS.admin);
  await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
  await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar usuario' });
  const phone = dialog.getByLabel('Teléfono');
  const originalPhone = await phone.inputValue();
  await phone.fill('0998888888');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  await expect(dialog.getByLabel('Teléfono')).toHaveValue(originalPhone);
  await expect(toast(page)).not.toContainText('Datos actualizados correctamente');
});

test('CP-227 El permiso Registrar cliente se puede quitar y restaurar desde la UI', async ({ page }) => {
  const adminToken = await apiLogin(USERS.admin);
  await setRolePermission('receptionist', 'clients:create', false, adminToken);
  await login(page, USERS.admin);
  await selectRole(page, 'Recepcionista');
  await expect.soft(page.getByRole('checkbox', { name: 'Registrar cliente', exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Registrar clientes', exact: true }).check();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(toast(page)).toContainText('Permisos del rol actualizados correctamente');

  await login(page, USERS.receptionist);
  await page.goto('/clients');
  await expect.soft(page.getByRole('link', { name: 'Registrar cliente', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Nuevo cliente' })).toBeVisible();
});

test('CP-228 El permiso Consultar historia clínica se puede revocar desde la UI', async ({ page }) => {
  const adminToken = await apiLogin(USERS.admin);
  await setRolePermission('cashier', 'medical-history:read', true, adminToken);
  await login(page, USERS.admin);
  await selectRole(page, 'Cajero');
  await expect.soft(page.getByRole('checkbox', { name: 'Consultar historia clínica', exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Ver historial clínico', exact: true }).uncheck();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(toast(page)).toContainText('Permisos del rol actualizados correctamente');

  await login(page, USERS.cashier);
  await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: /historial|historia clínica/i })).toHaveCount(0);
  await expect.soft(page.getByRole('button', { name: /Buscar historial/ })).toHaveCount(0);
});

test('CP-229 Al revocar permisos con sesión abierta se bloquea el acceso inmediato (parcial: sin módulo de historial clínico)', async ({ page }) => {
  const adminToken = await apiLogin(USERS.admin);
  await setRolePermission('cashier', 'medical-history:read', true, adminToken);
  await login(page, USERS.cashier);
  const cashierToken = await apiLogin(USERS.cashier);
  const granted = await apiGet<{ user: { permissions: string[] } }>('/auth/me', cashierToken);
  expect(granted.user.permissions).toContain('medical-history:read');

  await setRolePermission('cashier', 'medical-history:read', false, adminToken);
  const revoked = await apiGet<{ user: { permissions: string[] } }>('/auth/me', cashierToken);
  expect(revoked.user.permissions).not.toContain('medical-history:read');
  await expect.soft(page.getByRole('button', { name: /Buscar historial/ })).toHaveCount(0);
  const history = await apiRequest('/historias/2', cashierToken);
  expect.soft([403, 404], 'El módulo de historial clínico no existe en la API actual').toContain(history.status);
});

test('CP-233 El Cajero no ve Permisos por rol y el acceso directo se niega', async ({ page }) => {
  await login(page, USERS.cashier);
  await expect(page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Permisos por rol' })).toHaveCount(0);
  await page.goto('/roles/permissions');
  await expectDenied(page);
  await expect(page.getByRole('button', { name: 'Guardar' })).toHaveCount(0);
});

test('CP-235 Salir sin guardar cambios de permisos muestra la advertencia', async ({ page }) => {
  await login(page, USERS.admin);
  await selectRole(page, 'Recepcionista');
  await page.getByRole('checkbox', { name: 'Registrar clientes', exact: true }).uncheck();
  await expect(page.getByText('Tienes cambios sin guardar', { exact: false })).toBeVisible();
  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Usuarios' }).click();
  const blocker = page.getByRole('alertdialog', { name: 'Cambios sin guardar' });
  await expect(blocker).toBeVisible();
  await expect(blocker).toContainText('Tiene cambios sin guardar. ¿Desea salir?');
  await blocker.getByRole('button', { name: 'Salir sin guardar' }).click();
  await expect(page).toHaveURL(/\/users/);

  await selectRole(page, 'Recepcionista');
  await expect(page.getByRole('checkbox', { name: 'Registrar clientes', exact: true })).toBeChecked();
});

test('CP-236 El Gerente no entra a Permisos por rol aunque conozca la URL', async ({ page }) => {
  await login(page, USERS.manager);
  await page.goto('/roles/permissions');
  await expectDenied(page);
  await expect(page.getByRole('button', { name: 'Guardar' })).toHaveCount(0);
});

test('CP-242 Un usuario dado de baja se abre solo para consulta', async ({ page }) => {
  await login(page, USERS.admin);
  await searchUser(page, IDENTIFICATION.luisRios, 'Luis Ríos');
  await page.getByRole('button', { name: 'Ver datos de Luis Ríos' }).click();
  const dialog = page.getByRole('dialog', { name: 'Datos del usuario' });
  await expect(dialog).toContainText('Este usuario fue dado de baja: sus datos se muestran solo para consulta.');
  const inputs = dialog.locator('input');
  const count = await inputs.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    await expect(inputs.nth(index)).toBeDisabled();
  }
  await expect(dialog.getByRole('button', { name: 'Cerrar', exact: true }).last()).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Guardar' })).toHaveCount(0);
});

test('CP-244 Cancelar la baja de un usuario no modifica su estado', async ({ page }) => {
  const adminToken = await apiLogin(USERS.admin);
  const user = await findUser(IDENTIFICATION.luisTorresActive, adminToken);
  await login(page, USERS.admin);
  await searchUser(page, IDENTIFICATION.luisTorresActive, 'Luis Torres');
  const row = page.getByRole('row').filter({ hasText: IDENTIFICATION.luisTorresActive });
  await expect(row).toContainText('Luis Torres');
  await row.getByRole('button', { name: 'Dar de baja' }).click();
  const dialog = page.getByRole('dialog', { name: 'Dar de baja usuario' });
  await dialog.getByLabel('Motivo de la baja *').fill('Prueba cancelada QA');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(toast(page)).not.toContainText('Usuario dado de baja correctamente');
  await expect(row).toContainText('Activo');
  const after = await findUser(IDENTIFICATION.luisTorresActive, adminToken);
  expect(after.status).toBe(user.status);
  expect(after.status).toBe('ACTIVE');
});


async function expectNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
  }));
  expect.soft(metrics.documentWidth, `${label}: scrollWidth del documento`).toBeLessThanOrEqual(metrics.innerWidth + 1);
  expect.soft(metrics.bodyWidth, `${label}: scrollWidth del body`).toBeLessThanOrEqual(metrics.innerWidth + 1);
}

async function requiredLabelText(dialog: ReturnType<Page['getByRole']>, label: string) {
  const text = await dialog.locator('label').filter({ hasText: new RegExp(`^${label}`) }).first().innerText();
  expect.soft(text, `${label} debe marcar obligatoriedad con *`).toContain('*');
}

test('CP-259 conserva el diseño responsivo de las pantallas críticas en desktop y tablet', async ({ page }) => {
  test.setTimeout(240_000);
  const viewports = [
    { width: 1920, height: 1080, name: 'Desktop 1920x1080' },
    { width: 1366, height: 768, name: 'Desktop 1366x768' },
    { width: 768, height: 1024, name: 'Tablet 768x1024' },
  ];
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });

    await login(page, USERS.receptionist);
    await searchClient(page, IDENTIFICATION.activeClient, 'Cliente Activo Sprint 2 QA');
    await page.getByRole('button', { name: 'Editar a Cliente Activo Sprint 2 QA', exact: true }).click();
    const clientDialog = page.getByRole('dialog', { name: 'Editar cliente' });
    await expect(clientDialog).toBeVisible();
    await expectNoHorizontalOverflow(page, `${viewport.name} /clients + modal de edición`);
    await clientDialog.getByRole('button', { name: 'Cancelar' }).click();

    await login(page, USERS.veterinarian);
    await openCatalog(page, 'species');
    await expect(page.getByRole('searchbox', { name: 'Buscar especies por nombre' })).toBeVisible();
    await expectNoHorizontalOverflow(page, `${viewport.name} /catalogs/especies`);
    await openCatalog(page, 'breeds');
    await expect(page.getByRole('searchbox', { name: 'Buscar raza por nombre' })).toBeVisible();
    await expectNoHorizontalOverflow(page, `${viewport.name} /catalogs/razas`);

    await login(page, USERS.admin);
    await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
    await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
    const userDialog = page.getByRole('dialog', { name: 'Editar usuario' });
    await expect(userDialog).toBeVisible();
    await expectNoHorizontalOverflow(page, `${viewport.name} /users + modal de edición`);
    await userDialog.getByRole('button', { name: 'Cerrar' }).click();
    await page.goto('/roles/permissions');
    await expect(page.getByRole('heading', { name: 'Gestionar permisos por rol' })).toBeVisible();
    await expectNoHorizontalOverflow(page, `${viewport.name} /roles/permissions`);
  }
});

test('CP-260 muestra mensajes de validación claros y exactos antes de enviar', async ({ page }) => {
  await login(page, USERS.receptionist);
  await searchClient(page, IDENTIFICATION.activeClient, 'Cliente Activo Sprint 2 QA');
  await page.getByRole('button', { name: 'Editar a Cliente Activo Sprint 2 QA', exact: true }).click();
  const clientDialog = page.getByRole('dialog', { name: 'Editar cliente' });
  const clientPhone = clientDialog.locator('input[type="tel"]');
  const clientEmail = clientDialog.locator('input[type="email"]');
  await clientPhone.fill('');
  await clientEmail.fill('cliente@');
  await clientDialog.getByRole('button', { name: 'Guardar Cambios' }).click();
  await expect(clientDialog.getByRole('alert')).toContainText('Por favor, complete todos los campos obligatorios');
  await expect(clientPhone).toHaveAttribute('aria-invalid', 'true');
  await expect(clientEmail).toHaveAttribute('aria-invalid', 'true');

  await clientPhone.fill('0991234567');
  await clientDialog.getByRole('button', { name: 'Guardar Cambios' }).click();
  await expect(clientDialog.getByRole('alert')).toContainText('Por favor, ingrese un correo y número de teléfono válido');
  await expect(clientEmail).toHaveAttribute('aria-invalid', 'true');
  await clientDialog.getByRole('button', { name: 'Cancelar' }).click();

  await login(page, USERS.admin);
  await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
  await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  const userDialog = page.getByRole('dialog', { name: 'Editar usuario' });
  const userNames = userDialog.locator('label').filter({ hasText: /^Nombres/ }).locator('input');
  const userPhone = userDialog.locator('input[type="tel"]');
  await userNames.fill('');
  await userPhone.fill('099ABC1234');
  expect.soft(await userPhone.inputValue()).toBe('0991234');
  await userDialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(userDialog.getByRole('alert')).toContainText('Complete los campos obligatorios');
  await expect(userNames).toHaveAttribute('aria-invalid', 'true');

  await userNames.fill('Carlos');
  await userPhone.fill('123');
  await userDialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(userDialog.getByRole('alert')).toContainText('Formato no válido');
  await expect(userPhone).toHaveAttribute('aria-invalid', 'true');
  await userDialog.getByRole('button', { name: 'Cancelar' }).click();

  await searchUser(page, IDENTIFICATION.luisTorresActive, 'Luis Torres');
  const row = page.getByRole('row').filter({ hasText: IDENTIFICATION.luisTorresActive });
  await row.getByRole('button', { name: 'Dar de baja' }).click();
  const deactivateDialog = page.getByRole('dialog', { name: 'Dar de baja usuario' });
  await deactivateDialog.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(deactivateDialog.getByRole('alert')).toContainText('Ingrese el motivo de la baja');
  await expect(deactivateDialog.locator('textarea')).toHaveAttribute('aria-invalid', 'true');
  await deactivateDialog.getByRole('button', { name: 'Cancelar' }).click();
});

test('CP-261 facilita el aprendizaje con etiquetas, asteriscos y placeholders (parcial: inspección heurística)', async ({ page }) => {
  await login(page, USERS.receptionist);
  await searchClient(page, IDENTIFICATION.activeClient, 'Cliente Activo Sprint 2 QA');
  await page.getByRole('button', { name: 'Editar a Cliente Activo Sprint 2 QA', exact: true }).click();
  const clientDialog = page.getByRole('dialog', { name: 'Editar cliente' });
  for (const label of ['Teléfono', 'Nombres', 'Apellidos', 'Correo electrónico']) await requiredLabelText(clientDialog, label);
  expect.soft(await clientDialog.locator('input[placeholder]').count()).toBeGreaterThan(0);
  await clientDialog.getByRole('button', { name: 'Cancelar' }).click();

  await login(page, USERS.veterinarian);
  await openCatalog(page, 'species');
  await expect(page.getByRole('searchbox', { name: 'Buscar especies por nombre' })).toBeVisible();
  await expect(page.getByRole('button', { name: `Ver información de ${SPECIES.active}`, exact: true })).toBeVisible();
  await openCatalog(page, 'breeds');
  await expect(page.getByRole('searchbox', { name: 'Buscar raza por nombre' })).toBeVisible();
  await page.getByLabel('Buscar raza por nombre').fill(BREEDS.inactive);
  await expect(page.getByRole('button', { name: `Activar ${BREEDS.inactive}`, exact: true })).toBeVisible();

  await login(page, USERS.admin);
  await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
  await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  const userDialog = page.getByRole('dialog', { name: 'Editar usuario' });
  for (const label of ['Nombres', 'Apellidos', 'Correo electrónico']) await requiredLabelText(userDialog, label);
  expect.soft(await userDialog.locator('input[placeholder]').count()).toBeGreaterThan(0);
  await userDialog.getByRole('button', { name: 'Cerrar' }).click();
});

test('CP-264 valida la disponibilidad de motores para compatibilidad multi-navegador', async () => {
  const engines = [
    { name: 'Chromium', path: chromium.executablePath() },
    { name: 'Firefox', path: firefox.executablePath() },
    { name: 'WebKit/Safari', path: webkit.executablePath() },
  ];
  for (const engine of engines) {
    expect.soft(existsSync(engine.path), `${engine.name} debe estar instalado`).toBe(true);
  }
  expect.soft(existsSync(engines[0].path), 'Chromium es el único motor configurado en playwright.config.ts').toBe(true);
});

test('CP-266 informa el corte de conexión y conserva los datos del usuario (parcial: sin Toxiproxy)', async ({ page }) => {
  const adminToken = await apiLogin(USERS.admin);
  const before = await findUser(IDENTIFICATION.carlos, adminToken);
  await login(page, USERS.admin);
  await searchUser(page, IDENTIFICATION.carlos, 'Carlos Pérez');
  await page.getByRole('button', { name: 'Editar a Carlos Pérez' }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar usuario' });
  await dialog.getByLabel('Teléfono').fill('0998887777');
  await dialog.getByLabel('Correo electrónico').fill('corte@correo.com');

  const abortPatch = async (route: import('@playwright/test').Route) => {
    if (route.request().method() === 'PATCH') await route.abort('failed');
    else await route.continue();
  };
  await page.route('**/api/v1/users/**', abortPatch);
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  const alert = dialog.getByRole('alert');
  await expect(alert).toBeVisible();
  const actual = await alert.innerText();
  await expect.soft(alert, 'Mensaje exacto esperado por CP-266').toContainText('Error de conexión con el servidor. Intente nuevamente');
  expect.soft(actual).toContain('No se pudo conectar con el servidor. Intente nuevamente.');
  await page.unroute('**/api/v1/users/**', abortPatch);

  const after = await findUser(IDENTIFICATION.carlos, adminToken);
  expect(after.email).toBe(before.email);
  expect(after.phone).toBe(before.phone);
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
});
