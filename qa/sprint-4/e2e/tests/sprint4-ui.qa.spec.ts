// Suite E2E / Interfaz del Sprint 4 (Módulo 1 · Historial Clínico): HU-30, HU-32 y HU-43.
// Matriz: qa/sprint-4/casos-prueba.md. Ejecución: bash qa/sprint-4/run-e2e.sh
//
// Pruebas escritas antes de la implementación: los textos de botones y mensajes son los de las HU.
// Mientras la interfaz de Atención Clínica no exista, los casos se omiten con el motivo «pendiente de
// implementación»; con QA_S4_STRICT=1 (cierre del sprint) fallan.
// Punto de entrada supuesto: Pacientes → «Consultar historia clínica» → «Registrar atención».
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const PASS = 'QaVet2026';
const STRICT = process.env.QA_S4_STRICT === '1';
const EMAIL = {
  veterinarian: 'qa.veterinario@vetmanage.test',
  receptionist: 'qa.recepcion@vetmanage.test',
};
const DATE_FMT_RE = /\b\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2}\b/;
const OPEN_ATTENTION = /registrar atenci[oó]n|atenci[oó]n cl[ií]nica/i;
const SAVE = /guardar atenci[oó]n cl[ií]nica/i;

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

const brunoCode = () =>
  psql(`SELECT pa.code FROM patients pa JOIN clients c ON c.id = pa.client_id JOIN persons pe ON pe.id = c.person_id
        WHERE pa.name = 'Bruno' AND pe.identification = '1105022402'`);
const brunoAppointmentState = () => psql(`SELECT estado FROM citas WHERE motivo = 'QA SP-04: consulta en curso (HU-30, HU-43)'`);

async function login(page: Page, email: string) {
  await page.goto('/login', { waitUntil: 'networkidle' });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15_000 });
}

async function openClinicalHistory(page: Page, code: string) {
  await page.goto('/pets', { waitUntil: 'networkidle' });
  await page.getByLabel('Buscar pacientes').fill(code);
  await page.getByRole('button', { name: 'Buscar' }).click();
  const row = page.locator('table.patients-table tbody tr', { hasText: code }).first();
  await row.getByRole('button', { name: 'Consultar historia clínica' }).click();
  await page.getByRole('dialog').last().waitFor({ state: 'visible' });
}

/** Abre la interfaz de Atención Clínica de Bruno; omite (o falla en modo estricto) si todavía no existe. */
async function openAttention(page: Page) {
  await login(page, EMAIL.veterinarian);
  await openClinicalHistory(page, brunoCode());
  const entry = page.getByRole('button', { name: OPEN_ATTENTION }).first();
  const exists = await entry.isVisible({ timeout: 5_000 }).catch(() => false);
  if (!exists) {
    const note = 'Pendiente de implementación: interfaz de Atención Clínica (HU-30)';
    if (STRICT) throw new Error(note);
    test.skip(true, note);
  }
  await entry.click();
}

const field = (page: Page, label: RegExp) => page.getByLabel(label).first();

test.beforeEach(() => {
  restoreStaging();
});

test.describe('HU-30 · Registro de atención clínica (UI)', () => {
  test('CP-519 y CP-521 · Guardar con datos válidos muestra el éxito y la fecha DD-MM-AAAA HH:mm', async ({ page }) => {
    await openAttention(page);
    await field(page, /raz[oó]n de cita/i).fill('Malestar desde ayer');
    await field(page, /diagn[oó]stico/i).fill('Gastroenteritis aguda probable');
    await page.getByRole('button', { name: SAVE }).click();
    await expect(page.getByText('Atención clínica registrada exitosamente')).toBeVisible();
    await expect(page.getByText(DATE_FMT_RE).first()).toBeVisible();
    expect(brunoAppointmentState()).toBe('FINALIZADA');
  });

  test('CP-523 · «Crear Receta», «Agregar Insumo» y «Adjuntar archivo» abren su modal', async ({ page }) => {
    await openAttention(page);
    for (const name of [/crear receta/i, /agregar insumo/i, /adjuntar archivo/i]) {
      const dialogs = await page.getByRole('dialog').count();
      await page.getByRole('button', { name }).click();
      await expect(page.getByRole('dialog')).toHaveCount(dialogs + 1);
      await page.keyboard.press('Escape'); // CP-600: los modales se cierran con Esc
      await expect(page.getByRole('dialog')).toHaveCount(dialogs);
    }
  });

  test('CP-528, CP-530 y CP-598 · Campos obligatorios: un mensaje por campo, sin duplicados', async ({ page }) => {
    await openAttention(page);
    await page.getByRole('button', { name: SAVE }).click();
    await expect(page.getByText('La razón de cita es obligatoria')).toHaveCount(1);
    await expect(page.getByText('El diagnóstico es obligatorio')).toHaveCount(1);
    expect(brunoAppointmentState()).toBe('EN_CURSO');
  });

  test('CP-534 y CP-536 · 101 palabras en observaciones: «Máximo 100 palabras» y se conserva el texto', async ({ page }) => {
    await openAttention(page);
    const observations = Array.from({ length: 101 }, (_, i) => `palabra${i + 1}`).join(' ');
    await field(page, /raz[oó]n de cita/i).fill('Malestar desde ayer');
    await field(page, /diagn[oó]stico/i).fill('Gastroenteritis aguda probable');
    await field(page, /observaciones/i).fill(observations);
    await page.getByRole('button', { name: SAVE }).click();
    await expect(page.getByText('Máximo 100 palabras').first()).toBeVisible();
    const close = page.getByRole('button', { name: /cerrar|aceptar|entendido/i }).last();
    if (await close.isVisible().catch(() => false)) await close.click();
    await expect(field(page, /observaciones/i)).toHaveValue(/palabra100/);
    expect(brunoAppointmentState()).toBe('EN_CURSO');
  });

  test('CP-552 · La recepcionista no ve la opción de registrar atención', async ({ page }) => {
    await login(page, EMAIL.receptionist);
    await page.goto('/pets', { waitUntil: 'networkidle' });
    const history = page.getByRole('button', { name: 'Consultar historia clínica' }).first();
    if (await history.isVisible().catch(() => false)) {
      await page.getByLabel('Buscar pacientes').fill(brunoCode());
      await page.getByRole('button', { name: 'Buscar' }).click();
      await page.locator('table.patients-table tbody tr').first().getByRole('button', { name: 'Consultar historia clínica' }).click();
    }
    await expect(page.getByRole('button', { name: OPEN_ATTENTION })).toHaveCount(0);
  });

  test('CP-592 · El diagnóstico con HTML se muestra como texto y no se ejecuta', async ({ page }) => {
    await openAttention(page);
    let alerted = false;
    page.on('dialog', async (dialog) => {
      alerted = true;
      await dialog.dismiss();
    });
    await field(page, /raz[oó]n de cita/i).fill('Malestar desde ayer');
    await field(page, /diagn[oó]stico/i).fill('<img src=x onerror=alert(1)> Gastritis');
    await page.getByRole('button', { name: SAVE }).click();
    await expect(page.getByText('Atención clínica registrada exitosamente')).toBeVisible();
    await expect(page.getByText('<img src=x onerror=alert(1)> Gastritis').first()).toBeVisible();
    expect(alerted).toBe(false);
  });

  for (const viewport of [{ width: 1366, height: 768 }, { width: 768, height: 1024 }]) {
    test(`CP-599 · La interfaz de Atención Clínica no desborda a ${viewport.width}×${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await openAttention(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await expect(page.getByRole('button', { name: SAVE })).toBeInViewport({ ratio: 0.5 }).catch(async () => {
        await page.getByRole('button', { name: SAVE }).scrollIntoViewIfNeeded();
        await expect(page.getByRole('button', { name: SAVE })).toBeVisible();
      });
    });
  }
});

test.describe('HU-43 · Insumos utilizados (UI)', () => {
  test('CP-570 · «Catéter 22G» no se puede seleccionar y se informa que no está en la farmacia', async ({ page }) => {
    await openAttention(page);
    await page.getByRole('button', { name: /agregar insumo/i }).click();
    const dialog = page.getByRole('dialog').last();
    await dialog.getByRole('combobox').or(dialog.getByRole('searchbox')).or(dialog.locator('input')).first().fill('Catéter 22G');
    await expect(dialog.getByText('El insumo no se encuentra disponible en la farmacia')).toBeVisible();
    await expect(dialog.getByRole('option', { name: /cat[eé]ter 22g/i })).toHaveCount(0);
  });

  test('CP-573 · Cantidad 0 resalta el campo con «Ingrese una cantidad mayor a cero»', async ({ page }) => {
    await openAttention(page);
    await page.getByRole('button', { name: /agregar insumo/i }).click();
    const dialog = page.getByRole('dialog').last();
    await dialog.locator('input').first().fill('Jeringa 3 ml');
    await dialog.getByRole('option', { name: /jeringa 3 ml/i }).first().click().catch(() => undefined);
    await dialog.getByLabel(/cantidad/i).fill('0');
    await dialog.getByRole('button', { name: /^agregar$/i }).click();
    await expect(dialog.getByText('Ingrese una cantidad mayor a cero')).toHaveCount(1);
    await expect(dialog.getByLabel(/cantidad/i)).toHaveAttribute('aria-invalid', 'true');
  });
});

test.describe('HU-32 · Corrección de atención clínica (UI)', () => {
  test('CP-558 y CP-563 · Corrección vacía se bloquea; una válida se muestra vinculada al original', async ({ page }) => {
    await openAttention(page);
    await field(page, /raz[oó]n de cita/i).fill('Malestar desde ayer');
    await field(page, /diagn[oó]stico/i).fill('Gastroenteritis aguda probable');
    await page.getByRole('button', { name: SAVE }).click();
    await expect(page.getByText('Atención clínica registrada exitosamente')).toBeVisible();

    await page.getByRole('button', { name: /^corregir$/i }).first().click();
    await page.getByRole('button', { name: /^guardar$/i }).last().click();
    await expect(page.getByText(/obligatori/i).first()).toBeVisible();

    await field(page, /motivo/i).fill('Error de transcripción del diagnóstico');
    await field(page, /descripci[oó]n/i).fill('El diagnóstico correcto es gastritis aguda');
    await page.getByRole('button', { name: /^guardar$/i }).last().click();
    await expect(page.getByText('Gastroenteritis aguda probable').first()).toBeVisible();
    await expect(page.getByText('El diagnóstico correcto es gastritis aguda').first()).toBeVisible();
  });
});
