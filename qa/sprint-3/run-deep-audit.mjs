import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const WEB_URL = 'http://localhost:5184';
const API_URL = 'http://localhost:3180/api/v1';
const PASS = 'QaVet2026';
const OUT_DIR = path.resolve('sprint-3/evidencias/deep-audit');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function apiLogin(email) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASS }),
  });
  const j = await res.json();
  return j.data?.accessToken || j.accessToken;
}

async function apiReq(method, p, token, body) {
  const res = await fetch(`${API_URL}${p}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  return { status: res.status, json };
}

async function uiLogin(page, email) {
  await page.goto(`${WEB_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
}

const findings = [];
function log(id, ok, msg) {
  findings.push({ id, ok, msg });
  console.log(`[${ok ? 'OK' : 'HALLAZGO'}] ${id}: ${msg}`);
}

async function main() {
  const vetTok = await apiLogin('qa.veterinario@vetmanage.test');
  const gerTok = await apiLogin('qa.gerente@vetmanage.test');
  const pats = (await apiReq('GET', '/pets', vetTok)).json.data.items.filter((p) => p.status === 'ACTIVE');

  // 1. HU-37: Duplicado con/sin tilde ("Cirugía" vs "Cirugia")
  const pt1 = await apiReq('POST', '/procedure-types', gerTok, { name: 'Cirugía', description: 'Con tilde' });
  const pt2 = await apiReq('POST', '/procedure-types', gerTok, { name: 'Cirugia', description: 'Sin tilde' });
  log('HU-37-TILDES', pt2.status === 409,
    `Crear "Cirugía"→HTTP ${pt1.status}; luego "Cirugia" (sin tilde)→HTTP ${pt2.status} (${pt2.json?.message || ''})`);
  const ptId = pt1.json?.data?.id;

  // 2. HU-39: Duplicado con/sin tilde + precios borde (45.555, 0, 999999999.99)
  const pr1 = await apiReq('POST', '/procedures', gerTok, { procedureTypeId: ptId, name: 'Ecografía Abdominal', basePrice: 30 });
  const pr2 = await apiReq('POST', '/procedures', gerTok, { procedureTypeId: ptId, name: 'Ecografia Abdominal', basePrice: 30 });
  log('HU-39-TILDES', pr2.status === 409,
    `"Ecografía Abdominal"→HTTP ${pr1.status}; "Ecografia Abdominal" (sin tilde)→HTTP ${pr2.status} (${pr2.json?.message || ''})`);

  const pr3dec = await apiReq('POST', '/procedures', gerTok, { procedureTypeId: ptId, name: 'Proc 3 Dec', basePrice: 45.555 });
  const prZero = await apiReq('POST', '/procedures', gerTok, { procedureTypeId: ptId, name: 'Proc Cero', basePrice: 0 });
  const prHuge = await apiReq('POST', '/procedures', gerTok, { procedureTypeId: ptId, name: 'Proc Extremo', basePrice: 999999999.99 });
  log('HU-39-PRECIOS', pr3dec.status === 400 && prHuge.status === 400,
    `45.555→HTTP ${pr3dec.status}; precio 0→HTTP ${prZero.status}; 999999999.99→HTTP ${prHuge.status} (${prHuge.json?.message || ''})`);

  // 3. HU-29: Estado actual vacío/<10, corrección vacía, 2 correcciones seguidas, inmutabilidad
  const pH = pats[0];
  const hcBadStatus = await apiReq('POST', `/pets/${pH.id}/clinical-history`, vetTok, {
    antecedents: 'Alergia confirmada a penicilina desde 2024', currentStatus: 'Corto'
  });
  log('HU-29-ESTADO-ACTUAL', hcBadStatus.status === 400,
    `Estado actual 5 chars→HTTP ${hcBadStatus.status} (${hcBadStatus.json?.message || ''})`);

  const hcCorrSinHist = await apiReq('POST', `/pets/${pH.id}/clinical-history/corrections`, vetTok, {
    reason: 'Motivo de prueba suficientemente largo', antecedents: 'Texto de prueba suficientemente largo'
  });
  log('HU-29-CORR-SIN-HIST', hcCorrSinHist.status === 409,
    `Corregir sin historia previa→HTTP ${hcCorrSinHist.status} (${hcCorrSinHist.json?.message || ''})`);

  await apiReq('POST', `/pets/${pH.id}/clinical-history`, vetTok, {
    antecedents: 'Alergia confirmada a penicilina desde 2024', currentStatus: 'Paciente activo sin fiebre ni dolor'
  });
  const hcPut = await apiReq('PUT', `/pets/${pH.id}/clinical-history`, vetTok, { antecedents: 'Intento sobrescribir' });
  const hcDel = await apiReq('DELETE', `/pets/${pH.id}/clinical-history`, vetTok);
  log('HU-29-INMUTABILIDAD', hcPut.status === 404 && hcDel.status === 404,
    `PUT→HTTP ${hcPut.status}, DELETE→HTTP ${hcDel.status} (inmutable en API)`);

  const corrEmpty = await apiReq('POST', `/pets/${pH.id}/clinical-history/corrections`, vetTok, { reason: '', antecedents: 'Texto valido de correccion' });
  const c1 = await apiReq('POST', `/pets/${pH.id}/clinical-history/corrections`, vetTok, { reason: 'Primera aclaración médica', antecedents: 'Alergia también a amoxicilina confirmada' });
  const c2 = await apiReq('POST', `/pets/${pH.id}/clinical-history/corrections`, vetTok, { reason: 'Segunda aclaración médica', antecedents: 'Cirugía dental realizada en octubre 2025' });
  const corrs = c2.json?.data?.corrections || [];
  log('HU-29-MULTI-CORR', corrEmpty.status === 400 && corrs.length === 2,
    `Razón vacía→HTTP ${corrEmpty.status}; 2 correcciones seguidas guardadas=${corrs.length}`);

  // 4. HU-23: Integridad IDOR cruzado (Paciente A pidiendo /changes de vacuna de Paciente B)
  const vcat = (await apiReq('GET', '/vaccinations/vaccines', vetTok)).json.data;
  const pA = pats[1], pB = pats[2];
  const vB = await apiReq('POST', `/pets/${pB.id}/vaccinations`, vetTok, {
    applicationDate: '10-03-2026', vaccineId: vcat[0].id, lot: 'SECRETO-B', dose: '1 ml'
  });
  const vBId = vB.json?.data?.id;
  const idor = await apiReq('GET', `/pets/${pA.id}/vaccinations/${vBId}/changes`, vetTok);
  log('HU-23-IDOR-CRUZADO', idor.status === 404,
    `GET /pets/PacienteA/vaccinations/VacunaDeB/changes → HTTP ${idor.status} (${idor.json?.message || ''})`);

  // 5. Auditoría UI: limpieza de modales + responsive 390x844 en HU-29, HU-37 y HU-39
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/home/axlmd/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });
  try {
    // 5a. Limpieza de modal en HU-37 (escribir -> Cancelar -> reabrir)
    let ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    let page = await ctx.newPage();
    await uiLogin(page, 'qa.gerente@vetmanage.test');
    await page.goto(`${WEB_URL}/catalogs`, { waitUntil: 'networkidle' });
    await page.getByText('Tipos de procedimiento', { exact: true }).click();
    await page.getByRole('button', { name: 'Nuevo tipo' }).click();
    await page.fill('#procedure-type-name', 'Texto Sucio Temporal');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await page.getByRole('button', { name: 'Nuevo tipo' }).click();
    const valReopen37 = await page.inputValue('#procedure-type-name');
    log('UI-LIMPIEZA-MODAL-HU37', valReopen37 === '',
      `Al cancelar y reabrir modal HU-37, campo Nombre="${valReopen37}"`);
    await page.getByRole('button', { name: 'Cancelar' }).click();

    // 5b. Responsive móvil 390x844 en HU-37 y HU-39
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT_DIR, 'movil_HU-37_tabla.png') });
    await page.getByText('Procedimientos clínicos', { exact: true }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, 'movil_HU-39_tabla.png') });
    await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, 'movil_HU-39_modal.png') });
    await ctx.close();

    // 5c. Responsive móvil 390x844 en HU-29 (con 2 correcciones)
    ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await ctx.newPage();
    await uiLogin(page, 'qa.veterinario@vetmanage.test');
    await page.goto(`${WEB_URL}/pets`, { waitUntil: 'networkidle' });
    await page.locator('table.patients-table tbody tr', { hasText: pH.code }).getByRole('button', { name: 'Historial Clínico' }).click();
    await page.waitForSelector('#clinical-history-title');
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, 'movil_HU-29_modal.png') });
    await ctx.close();
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
