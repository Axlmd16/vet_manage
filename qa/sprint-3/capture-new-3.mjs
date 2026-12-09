import { createRequire } from 'module';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/axlmd/Proyectos/vet_manage/qa/node_modules/playwright');

const WEB = 'http://localhost:5184';
const API = 'http://localhost:3180/api/v1';
const EV_DIR = '/home/axlmd/Proyectos/vet_manage/qa/sprint-3/evidencias';

async function apiLogin(email, password) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  return data.accessToken || data.data?.accessToken;
}

async function run() {
  const token = await apiLogin('qa.veterinario@vetmanage.test', 'QaVet2026');
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  // Ensure base types "Cirugía" and "Imagenología" exist (idempotent)
  await fetch(`${API}/procedure-types`, {
    method: 'POST', headers,
    body: JSON.stringify({ name: 'Cirugía', description: 'Procedimientos quirúrgicos' }),
  });
  await fetch(`${API}/procedure-types`, {
    method: 'POST', headers,
    body: JSON.stringify({ name: 'Imagenología', description: 'Estudios por imágenes' }),
  });
  const listRes = await (await fetch(`${API}/procedure-types`, { headers })).json();
  const types = Array.isArray(listRes) ? listRes : (listRes.data || listRes.items || []);
  const imgTypeId = types.find((x) => x.name === 'Imagenología')?.id;

  // Seed base procedure "Ecografía Abdominal" in Imagenología
  if (imgTypeId) {
    await fetch(`${API}/procedures`, {
      method: 'POST', headers,
      body: JSON.stringify({
        name: 'Ecografía Abdominal',
        procedureTypeId: imgTypeId,
        basePrice: 45.00,
        requiresHospitalization: false,
      }),
    });
  }

  const browser = await chromium.launch({
    headless: true,
    executablePath: '/home/axlmd/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Login in UI
  await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'qa.veterinario@vetmanage.test');
  await page.fill('input[type="password"]', 'QaVet2026');
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15000 });

  // 2) CP-337: HU-39 duplicado sin tilde ("Ecografia Abdominal" en Imagenología)
  await page.goto(`${WEB}/catalogs`, { waitUntil: 'networkidle' });
  await page.getByText('Procedimientos clínicos', { exact: true }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
  await page.waitForSelector('#procedure-name');
  await page.locator('#procedure-type').selectOption({ label: 'Imagenología' });
  await page.fill('#procedure-name', 'Ecografia Abdominal');
  await page.fill('#procedure-price', '45');
  await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(EV_DIR, 'CP-337_HU-39_duplicado_sin_tilde.png'), fullPage: false });
  console.log('Saved CP-337_HU-39_duplicado_sin_tilde.png');

  // 3) CP-333: HU-39 precio extremo superior (999999999.99)
  await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
  await page.waitForSelector('#procedure-name');
  await page.locator('#procedure-type').selectOption({ label: 'Cirugía' });
  await page.fill('#procedure-name', 'Cirugía Precio Extremo');
  await page.fill('#procedure-price', '999999999.99');
  await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(EV_DIR, 'CP-333_HU-39_precio_extremo.png'), fullPage: false });
  console.log('Saved CP-333_HU-39_precio_extremo.png');

  await browser.close();
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
