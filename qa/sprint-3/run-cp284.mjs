import path from 'node:path';
import { chromium } from 'playwright';

const WEB_URL = 'http://localhost:5184';
const PASS = 'QaVet2026';
const OUT_DIR = path.resolve('sprint-3/evidencias');

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/home/axlmd/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();

  try {
    // 1. Login como Veterinario
    await page.goto(`${WEB_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"], input[name="email"]', 'qa.veterinario@vetmanage.test');
    await page.fill('input[type="password"], input[name="password"]', PASS);
    await page.click('button[type="submit"]');
    await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15000 });
    await page.waitForLoadState('networkidle');

    // 2. Ir a Pacientes y abrir "+ Nuevo paciente"
    await page.goto(`${WEB_URL}/pets`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Nuevo paciente/i }).click();
    await page.waitForSelector('#patient-name');

    // 3. Completar datos de Rocky
    await page.fill('#patient-name', 'Rocky QA');
    await page.waitForTimeout(400);
    await page.locator('#patient-species').selectOption({ label: 'Canino' });
    await page.waitForTimeout(800);
    await page.locator('#patient-breed').selectOption({ index: 1 });
    await page.locator('#patient-gender').selectOption({ index: 1 });
    await page.fill('#patient-birth-date', '10-05-2024');
    await page.locator('#patient-reproductive-status').selectOption({ index: 1 });
    await page.fill('#patient-weight', '12.5');
    await page.fill('#patient-height', '45');
    await page.fill('#patient-color', 'Café con blanco');

    // Seleccionar cliente activo en ClientPicker
    const pickerInput = page.locator('.modal-card input[placeholder*="Buscar"], .modal-card input[placeholder*="cédula"], .modal-card input[placeholder*="cliente"]').first();
    await pickerInput.fill('Ana');
    await page.waitForTimeout(700);
    const firstClientOption = page.locator('.modal-card [role="option"], .modal-card .client-picker__option, .modal-card ul li button').first();
    await firstClientOption.click();
    await page.waitForTimeout(300);

    // 4. Guardar paciente
    await page.locator('.modal-card button[type="submit"]').click();
    await page.waitForTimeout(1000);

    // 5. Buscar "Rocky QA" en la tabla de pacientes y abrir su "Historial Clínico"
    await page.fill('input[type="search"], .patients-filter input', 'Rocky QA');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await page.waitForTimeout(600);
    const rockyRow = page.locator('table.patients-table tbody tr', { hasText: 'Rocky QA' }).first();
    await rockyRow.getByRole('button', { name: 'Historial Clínico' }).click();
    await page.waitForSelector('#clinical-history-title');

    // 6. Registrar historia clínica
    await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
    const areas = page.locator('.modal-card textarea');
    await areas.nth(0).fill('Sin alergias conocidas, vacunas iniciales completas en otra clínica');
    await areas.nth(1).fill('Paciente joven activo con buen apetito y signos vitales normales');
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(900);

    const modalText = await page.locator('.modal-card').innerText();
    const shotPath = path.join(OUT_DIR, 'CP-284_HU-29_nuevo_paciente_e_historia.png');
    await page.screenshot({ path: shotPath, fullPage: false });
    console.log('CP-284 OK! HC creada:', /HC-\d+/.exec(modalText)?.[0]);
    console.log('Captura:', shotPath);
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
