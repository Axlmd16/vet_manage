// Suite E2E / Interfaz del Sprint 3 (Jostin Jimenez): HU-09, HU-29, HU-37, HU-38, HU-39 y HU-23.
// Ejecución: bash qa/sprint-3/run-e2e.sh
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const PASS = 'QaVet2026';
const EMAIL = {
  manager: 'qa.gerente@vetmanage.test',
  veterinarian: 'qa.veterinario@vetmanage.test',
};

const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
const DATE_FMT_RE = /\b\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}\b/;

const composeFile = fileURLToPath(new URL('../../../staging/docker-compose.staging.yml', import.meta.url));
const restoreScript = fileURLToPath(new URL('../../../staging/scripts/restore-staging.sh', import.meta.url));

function restoreStaging() {
  execFileSync('bash', [restoreScript], { stdio: 'ignore' });
}

function psql(sql: string): string {
  return execFileSync(
    'docker',
    ['compose', '-f', composeFile, 'exec', '-T', 'postgres', 'psql', '-U', 'vetmanage', '-h', '127.0.0.1', '-d', 'vet_manage_staging', '-p', '56432', '-tAc', sql],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  ).trim();
}

async function login(page: Page, email: string) {
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15_000 });
}

async function openPatientDetail(page: Page, code: string) {
  await page.goto('/pets', { waitUntil: 'networkidle' });
  await page.waitForSelector('table.patients-table tbody tr');
  const row = page.locator('table.patients-table tbody tr', { hasText: code }).first();
  await row.locator('td').first().click();
  await page.getByRole('dialog').last().waitFor({ state: 'visible' });
}

test.beforeEach(() => {
  restoreStaging();
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-09 · Dar de baja a un paciente
// ═════════════════════════════════════════════════════════════════════════════
test.describe('HU-09 · Dar de baja a un paciente (UI)', () => {
  test('CP-270 · Bloquea dar de baja con motivo vacío o solo espacios', async ({ page }) => {
    await login(page, EMAIL.manager);
    await openPatientDetail(page, 'PAC-000003');
    await page.getByRole('button', { name: 'Dar de baja' }).click();

    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await expect(page.getByText(/motivo/i).first()).toBeVisible();

    await page.locator('textarea').last().fill('     ');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await expect(page.getByText(/motivo/i).first()).toBeVisible();
    expect(psql(`SELECT status FROM patients WHERE code = 'PAC-000003'`)).toBe('ACTIVE');
  });

  test('CP-272 · Cancelar baja conserva al paciente en estado Activo', async ({ page }) => {
    await login(page, EMAIL.manager);
    await openPatientDetail(page, 'PAC-000003');
    await page.getByRole('button', { name: 'Dar de baja' }).click();
    await page.locator('textarea').last().fill('Motivo temporal');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    expect(psql(`SELECT status FROM patients WHERE code = 'PAC-000003'`)).toBe('ACTIVE');
  });

  test('CP-268 · Gerente da de baja paciente Activo y se muestra estado, motivo y responsable', async ({ page }) => {
    await login(page, EMAIL.manager);
    await openPatientDetail(page, 'PAC-000003');
    await page.getByRole('button', { name: 'Dar de baja' }).click();
    await page.locator('textarea').last().fill('Fallecimiento por causas naturales');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();

    const dialog = page.getByRole('dialog').last();
    await expect(dialog).toContainText('De baja');
    await expect(dialog).toContainText('Fallecimiento por causas naturales');
    expect(psql(`SELECT status FROM patients WHERE code = 'PAC-000003'`)).toBe('DEACTIVATED');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-29 · Registrar historia clínica
// ═════════════════════════════════════════════════════════════════════════════
test.describe('HU-29 · Registrar historia clínica (UI)', () => {
  test('CP-285 · Rechaza antecedentes vacíos y con menos de 10 caracteres', async ({ page }) => {
    await login(page, EMAIL.veterinarian);
    await page.goto('/pets', { waitUntil: 'networkidle' });
    await page.waitForSelector('table.patients-table tbody tr');
    const row = page.locator('table.patients-table tbody tr', { hasText: 'PAC-000003' }).first();
    await row.getByRole('button', { name: /historia/i }).click();

    const dialog = page.getByRole('dialog').last();
    await dialog.getByRole('button', { name: /registrar historia cl/i }).click();
    await dialog.getByRole('button', { name: /guardar historia cl/i }).click();
    await expect(dialog).toContainText(/obligatorio|10|caracteres/i);

    await dialog.locator('textarea').nth(0).fill('Sin dolor');
    await dialog.locator('textarea').nth(1).fill('Paciente estable sin fiebre hoy');
    await dialog.getByRole('button', { name: /guardar historia cl/i }).click();
    await expect(dialog).toContainText(/10/i);
  });

  test('CP-283 · Registro exitoso muestra nombre (sin UUID), fecha DD-MM-AAAA HH:mm, sin texto interno y toast visible (DEF-S3-01..04)', async ({ page }) => {
    await login(page, EMAIL.veterinarian);
    await page.goto('/pets', { waitUntil: 'networkidle' });
    await page.waitForSelector('table.patients-table tbody tr');
    const row = page.locator('table.patients-table tbody tr', { hasText: 'PAC-000003' }).first();
    await row.getByRole('button', { name: /historia/i }).click();

    const dialog = page.getByRole('dialog').last();
    const initialText = await dialog.innerText();
    expect(initialText).not.toMatch(/\bHU-\d+\b/i);

    await dialog.getByRole('button', { name: /registrar historia cl/i }).click();
    await dialog.locator('textarea').nth(0).fill('Alergia leve a penicilina registrada en consulta.');
    await dialog.locator('textarea').nth(1).fill('Paciente estable y con apetito normal.');
    await dialog.getByRole('button', { name: /guardar historia cl/i }).click();

    await expect(dialog).toContainText(/HC-\d+/);
    const savedText = await dialog.innerText();
    expect(savedText).not.toMatch(UUID_RE);
    expect(savedText).toMatch(/Valeria/i);
    expect(savedText).toMatch(DATE_FMT_RE);
    expect(savedText).not.toMatch(/\bHU-\d+\b/i);

    const zCheck = await page.evaluate(() => {
      const overlay = document.querySelector('.modal-overlay, .modal-backdrop');
      const toast = document.querySelector('.toast-region');
      return {
        overlayZ: overlay ? Number(getComputedStyle(overlay).zIndex) || 0 : 0,
        toastZ: toast ? Number(getComputedStyle(toast).zIndex) || 0 : 0,
      };
    });
    expect(zCheck.toastZ).toBeGreaterThan(zCheck.overlayZ);
  });

  test('CP-292 · Corrección de antecedentes muestra nombre del usuario (sin UUID) y fecha DD-MM-AAAA HH:mm (DEF-S3-07, DEF-S3-08)', async ({ page }) => {
    await login(page, EMAIL.veterinarian);
    await page.goto('/pets', { waitUntil: 'networkidle' });
    await page.waitForSelector('table.patients-table tbody tr');
    const row = page.locator('table.patients-table tbody tr', { hasText: 'PAC-000003' }).first();
    await row.getByRole('button', { name: /historia/i }).click();

    const dialog = page.getByRole('dialog').last();
    await dialog.getByRole('button', { name: /registrar historia cl/i }).click();
    await dialog.locator('textarea').nth(0).fill('Alergia leve a penicilina registrada en consulta.');
    await dialog.locator('textarea').nth(1).fill('Paciente estable y con apetito normal.');
    await dialog.getByRole('button', { name: /guardar historia cl/i }).click();
    await expect(dialog).toContainText(/HC-\d+/);

    await dialog.getByRole('button', { name: /corregir/i }).first().click();
    await dialog.locator('textarea').nth(0).fill('Corrección de antecedentes alergia confirmada.');
    if ((await dialog.locator('textarea').count()) > 1) {
      await dialog.locator('textarea').nth(1).fill('Actualización tras revisión de exámenes.');
    }
    await dialog.getByRole('button', { name: /guardar correcci/i }).click();
    await expect(dialog).toContainText(/Correcciones registradas/i);

    const text = await dialog.innerText();
    expect(text).not.toMatch(UUID_RE);
    expect(text).toMatch(/Valeria/i);
    expect((text.match(/\b\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}\b/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-37 y HU-38 · Tipos de procedimiento clínico
// ═════════════════════════════════════════════════════════════════════════════
test.describe('HU-37 y HU-38 · Tipos de procedimiento clínico (UI)', () => {
  test('CP-301 · Registra tipo de procedimiento, valida vacío y persiste tras F5', async ({ page }) => {
    await login(page, EMAIL.veterinarian);
    await page.goto('/catalogs', { waitUntil: 'networkidle' });
    await page.getByText('Tipos de procedimiento', { exact: true }).click();

    await page.getByRole('button', { name: 'Nuevo tipo' }).click();
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await expect(page.getByRole('alert').first()).toContainText(/obligatorio/i);

    await page.fill('#procedure-type-name', 'Odontología E2E');
    await page.fill('#procedure-type-description', 'Limpieza y extracción dental');
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await expect(page.locator('main')).toContainText('Odontología E2E');

    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText('Tipos de procedimiento', { exact: true }).click();
    await expect(page.locator('main')).toContainText('Odontología E2E');
  });

  test('CP-314 · Inactivar y reactivar tipo de procedimiento desde el catálogo', async ({ page }) => {
    await login(page, EMAIL.veterinarian);
    await page.goto('/catalogs', { waitUntil: 'networkidle' });
    await page.getByText('Tipos de procedimiento', { exact: true }).click();

    const row = page.locator('table tbody tr', { hasText: 'Cirugía QA' }).first();
    await expect(row).toContainText('Activo');

    await row.getByRole('button', { name: /inactivar/i }).click();
    await page.locator('.confirm-modal .confirm-actions button').last().click();
    await expect(row).toContainText('Inactivo');

    await row.getByRole('button', { name: /activar/i }).click();
    await page.locator('.confirm-modal .confirm-actions button').last().click();
    await expect(row).toContainText('Activo');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-39 · Procedimientos clínicos
// ═════════════════════════════════════════════════════════════════════════════
test.describe('HU-39 · Procedimientos clínicos (UI)', () => {
  test('CP-327 · Valida obligatorios y registra procedimiento clínico en tipo activo', async ({ page }) => {
    await login(page, EMAIL.veterinarian);
    await page.goto('/catalogs', { waitUntil: 'networkidle' });
    await page.getByText('Procedimientos clínicos', { exact: true }).click();

    await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    const dialog = page.getByRole('dialog').last();
    await dialog.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await expect(dialog.getByRole('alert').first()).toBeVisible();

    await dialog.locator('#procedure-type').selectOption({ label: 'Cirugía QA' });
    await dialog.locator('#procedure-name').fill('Limpieza Profunda E2E');
    await dialog.locator('#procedure-price').fill('35.00');
    await dialog.getByRole('button', { name: 'Guardar procedimiento' }).click();

    await expect(page.locator('main')).toContainText('Limpieza Profunda E2E');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-23 · Consultar vacunaciones de un paciente
// ═════════════════════════════════════════════════════════════════════════════
test.describe('HU-23 · Consultar vacunaciones de un paciente (UI)', () => {
  test('CP-347 · Tabla de vacunaciones sin recorte horizontal y con columna Responsable (DEF-S3-20)', async ({ page }) => {
    const id = psql(`SELECT id FROM patients WHERE code = 'PAC-000003'`);
    const vetId = psql(`SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.email = '${EMAIL.veterinarian}'`);
    psql(
      `INSERT INTO vaccinations (id, patient_id, vaccine_id, vaccine_name, laboratory, lot, dose_amount, dose_unit, application_date, applied_by_id, status)
       VALUES (gen_random_uuid(), '${id}'::uuid, 'static-rabia', 'Rabia', 'Zoetis', 'E2E-1', 1, 'ML', '2026-11-10', '${vetId}'::uuid, 'ACTIVE')`,
    );

    await login(page, EMAIL.veterinarian);
    await openPatientDetail(page, 'PAC-000003');
    await page.waitForSelector('table[aria-label="Vacunaciones del paciente"]');

    const info = await page.evaluate(() => {
      const table = document.querySelector('table[aria-label="Vacunaciones del paciente"]')!;
      const wrap = table.closest('.product-table-wrap') || table.parentElement!;
      const headers = Array.from(table.querySelectorAll('thead th')).map((th) => th.textContent?.trim() ?? '');
      return {
        headers,
        tableWidth: table.scrollWidth,
        wrapWidth: wrap.clientWidth,
      };
    });

    const hasResponsable = info.headers.some((h) => /responsable/i.test(h));
    expect(info.tableWidth, `Tabla desborda: ${info.tableWidth}px > ${info.wrapWidth}px`).toBeLessThanOrEqual(info.wrapWidth + 2);
    expect(hasResponsable, `Falta columna Responsable (actuales: ${info.headers.join(', ')})`).toBe(true);
  });

  test('CP-351 · Vacunación Anulada no permite edición en UI (DEF-S3-21)', async ({ page }) => {
    const id = psql(`SELECT id FROM patients WHERE code = 'PAC-000003'`);
    const vetId = psql(`SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.email = '${EMAIL.veterinarian}'`);
    psql(
      `INSERT INTO vaccinations (id, patient_id, vaccine_id, vaccine_name, laboratory, lot, dose_amount, dose_unit, application_date, applied_by_id, status, void_reason, voided_at)
       VALUES (gen_random_uuid(), '${id}'::uuid, 'static-rabia', 'Rabia Anulada', 'Zoetis', 'E2E-V1', 1, 'ML', '2026-11-05', '${vetId}'::uuid, 'VOIDED', 'Error de registro', NOW())`,
    );

    await login(page, EMAIL.veterinarian);
    await openPatientDetail(page, 'PAC-000003');
    await page.waitForSelector('table[aria-label="Vacunaciones del paciente"]');

    const voidedRow = page.locator('table[aria-label="Vacunaciones del paciente"] tbody tr', { hasText: 'Anulada' }).first();
    await expect(voidedRow).toBeVisible();
    const editBtn = voidedRow.locator('button[aria-label^="Editar vacunación"]');
    if ((await editBtn.count()) > 0) {
      await expect(editBtn).toBeDisabled();
    }
  });
});
