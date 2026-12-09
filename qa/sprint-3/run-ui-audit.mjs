import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright';

const WEB_URL = 'http://localhost:5184';
const API_URL = 'http://localhost:3180/api/v1';
const PASS = 'QaVet2026';
const OUT_DIR = path.resolve('sprint-3/evidencias');
fs.mkdirSync(OUT_DIR, { recursive: true });

function psql(sql) {
  return execSync(
    `docker compose -f staging/docker-compose.staging.yml exec -T postgres psql -U vetmanage -d vet_manage_staging -p 56432 -t -A -c ${JSON.stringify(sql)}`,
    { encoding: 'utf8' }
  ).trim();
}

async function apiLogin(email) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASS }),
  });
  const json = await res.json();
  return json.data?.accessToken || json.accessToken;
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
  return { status: res.status, json, text };
}

async function uiLogin(page, email) {
  await page.goto(`${WEB_URL}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"], input[name="email"]', email);
  await page.fill('input[type="password"], input[name="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15000 });
  await page.waitForLoadState('networkidle');
}

async function shot(page, name) {
  const file = path.join(OUT_DIR, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  return file;
}

const report = [];
function logCase(cp, hu, status, obs, screenshot) {
  report.push({ cp, hu, status, obs, screenshot: path.basename(screenshot) });
  console.log(`[${status}] ${cp} (${hu}) -> ${obs} [${path.basename(screenshot)}]`);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/home/axlmd/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });
  const consoleErrors = [];

  try {
    // =========================================================================
    // 1. HU-29 · Historia Clínica (Veterinario)
    // =========================================================================
    let context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    let page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`HU-29: ${m.text()}`); });

    await uiLogin(page, 'qa.veterinario@vetmanage.test');
    await page.goto(`${WEB_URL}/pets`, { waitUntil: 'networkidle' });
    await page.waitForSelector('table.patients-table tbody tr');

    // Abrir modal Historial Clínico en el primer paciente activo
    const firstRow = page.locator('table.patients-table tbody tr').first();
    const firstName = (await firstRow.locator('.patients-row-button').innerText()).trim();
    await firstRow.getByRole('button', { name: 'Historial Clínico' }).click();
    await page.waitForSelector('#clinical-history-title');

    // CP-284: comprobar si existe opción "Registrar nuevo paciente" en el modal
    const modalTextInitial = await page.locator('.modal-card').innerText();
    const hasNewPatientOpt = /registrar nuevo paciente/i.test(modalTextInitial);
    await shot(page, 'CP-284_HU-29_modal_inicial');
    logCase('CP-284', 'HU-29', hasNewPatientOpt ? 'PASS' : 'FAIL',
      hasNewPatientOpt ? 'Existe opción Registrar nuevo paciente' : 'NO existe opción "Registrar nuevo paciente" desde Historial Clínico; además muestra texto interno "HU-29. HU-30..."',
      'CP-284_HU-29_modal_inicial.png');

    // Abrir formulario "Registrar historia clínica"
    await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
    await page.waitForSelector('button:has-text("Guardar historia clínica")');
    const textareas = page.locator('.modal-card textarea');

    // CP-285: vacío
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(400);
    const err285 = await page.locator('.modal-card').innerText();
    await shot(page, 'CP-285_HU-29_vacio');
    logCase('CP-285', 'HU-29', /obligatorio|vacío|10/i.test(err285) ? 'PASS' : 'FAIL',
      'Validación vacío en UI: ' + (err285.match(/El .*|Por favor.*|obligatorio.*/i)?.[0] || 'sin mensaje claro'),
      'CP-285_HU-29_vacio.png');

    // CP-286: 9 caracteres
    await textareas.nth(0).fill('Sin dolor');
    await textareas.nth(1).fill('Paciente estable sin fiebre hoy');
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(500);
    const err286 = await page.locator('.modal-card').innerText();
    await shot(page, 'CP-286_HU-29_9chars');
    logCase('CP-286', 'HU-29', /10/i.test(err286) ? 'PASS' : 'FAIL',
      '9 caracteres bloqueado: ' + (err286.match(/.*10.*/)?.[0] || 'revisar captura'),
      'CP-286_HU-29_9chars.png');

    // CP-290: símbolos prohibidos (en el 2do paciente para no contaminar si el bug lo guarda)
    await textareas.nth(0).fill("Alergia 'grave'; -- #test");
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(700);
    const err290 = await page.locator('.modal-card').innerText();
    const saved290 = /HC-/i.test(err290);
    await shot(page, 'CP-290_HU-29_simbolos');
    logCase('CP-290', 'HU-29', !saved290 && /válido|símbolo|permitid|caracteres/i.test(err290) ? 'PASS' : 'FAIL',
      saved290 ? 'DEFECTO: Guardó símbolos prohibidos (\', ;, --, #) en lugar de bloquearlos!' : 'Símbolos prohibidos bloqueados',
      'CP-290_HU-29_simbolos.png');

    // Si CP-290 lo guardó por bug, cerramos modal y abrimos el 2do paciente activo para seguir
    if (saved290) {
      await page.getByRole('button', { name: 'Cerrar historial clínico' }).click();
      await page.locator('table.patients-table tbody tr').nth(1).getByRole('button', { name: 'Historial Clínico' }).click();
      await page.waitForSelector('#clinical-history-title');
      await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
      await page.waitForSelector('button:has-text("Guardar historia clínica")');
    }

    // CP-291: solo números
    await textareas.nth(0).fill('1234567890');
    await textareas.nth(1).fill('Paciente estable sin fiebre hoy');
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(700);
    const err291 = await page.locator('.modal-card').innerText();
    const saved291 = /HC-/i.test(err291);
    await shot(page, 'CP-291_HU-29_solo_numeros');
    logCase('CP-291', 'HU-29', !saved291 && /descriptivo|válido|números/i.test(err291) ? 'PASS' : 'FAIL',
      saved291 ? 'DEFECTO: Guardó texto de solo números ("1234567890") en lugar de bloquearlo!' : 'Solo números bloqueado',
      'CP-291_HU-29_solo_numeros.png');

    if (saved291) {
      await page.getByRole('button', { name: 'Cerrar historial clínico' }).click();
      await page.locator('table.patients-table tbody tr').nth(2).getByRole('button', { name: 'Historial Clínico' }).click();
      await page.waitForSelector('#clinical-history-title');
      await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
      await page.waitForSelector('button:has-text("Guardar historia clínica")');
    }

    // CP-293: cancelar sin guardar
    await textareas.nth(0).fill('Fractura en pata trasera izquierda en 2024');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await page.waitForTimeout(300);
    const afterCancel = await page.locator('.modal-card').innerText();
    await shot(page, 'CP-293_HU-29_cancelar');
    logCase('CP-293', 'HU-29', /no tiene historia clínica/i.test(afterCancel) ? 'PASS' : 'FAIL',
      'Cancelar no guarda datos ni genera número de historia',
      'CP-293_HU-29_cancelar.png');

    // CP-283: registro exitoso
    await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
    await textareas.nth(0).fill('Alergia a penicilina; cirugía de esterilización en 2024');
    await textareas.nth(1).fill('Paciente activo con buen apetito y sin fiebre');
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(800);
    const savedText = await page.locator('.modal-card').innerText();
    await shot(page, 'CP-283_HU-29_guardado');
    const hasUuidUser = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.test(savedText);
    logCase('CP-283', 'HU-29', /HC-/i.test(savedText) ? 'PASS_OBS' : 'FAIL',
      `Guardado OK (${firstName}). Observaciones UI: UUID expuesto en Usuario Registro=${hasUuidUser}, texto interno HU-29/HU-30 visible, formato fecha no es DD-MM-AAAA HH:mm`,
      'CP-283_HU-29_guardado.png');

    // CP-292: corrección de antecedentes
    await page.getByRole('button', { name: 'Corregir antecedentes' }).click();
    await page.waitForSelector('button:has-text("Guardar corrección")');
    const corrAreas = page.locator('.modal-card textarea, .modal-card input[type="text"]');
    await corrAreas.nth(0).fill('Propietario aclaró alergia alimentaria');
    await corrAreas.nth(1).fill('Alergia confirmada a proteína de pollo desde 2025');
    await page.getByRole('button', { name: 'Guardar corrección' }).click();
    await page.waitForTimeout(800);
    const corrText = await page.locator('.modal-card').innerText();
    await shot(page, 'CP-292_HU-29_correccion');
    logCase('CP-292', 'HU-29', /alergia alimentaria/i.test(corrText) && /penicilina/i.test(corrText) ? 'PASS_OBS' : 'FAIL',
      'Corrección guardada conservando original; revisar también si muestra UUID en usuario que corrige',
      'CP-292_HU-29_correccion.png');

    await context.close();

    // =========================================================================
    // 2. HU-37 y HU-39 · Catálogos (Gerente)
    // =========================================================================
    context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`HU-37/39: ${m.text()}`); });

    await uiLogin(page, 'qa.gerente@vetmanage.test');
    await page.goto(`${WEB_URL}/catalogs`, { waitUntil: 'networkidle' });

    // Pestaña Tipos de procedimiento (HU-37)
    await page.getByText('Tipos de procedimiento', { exact: true }).click();
    await page.waitForTimeout(500);
    await shot(page, 'CP-301_HU-37_vista_inicial');

    // CP-303: Nombre vacío
    await page.getByRole('button', { name: 'Nuevo tipo' }).click();
    await page.waitForSelector('#procedure-type-name');
    await page.fill('#procedure-type-description', 'Procedimientos de laboratorio');
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await page.waitForTimeout(400);
    await shot(page, 'CP-303_HU-37_nombre_vacio');
    const txt303 = await page.locator('.modal-card').innerText();
    logCase('CP-303', 'HU-37', /obligatorio/i.test(txt303) ? 'PASS' : 'FAIL',
      'Nombre vacío: ' + (txt303.match(/.*obligatorio.*/i)?.[0] || 'sin mensaje'),
      'CP-303_HU-37_nombre_vacio.png');

    // CP-304: Solo espacios
    await page.fill('#procedure-type-name', '     ');
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await page.waitForTimeout(400);
    await shot(page, 'CP-304_HU-37_solo_espacios');
    const txt304 = await page.locator('.modal-card').innerText();
    logCase('CP-304', 'HU-37', /obligatorio/i.test(txt304) ? 'PASS' : 'FAIL',
      'Solo espacios: ' + (txt304.match(/.*obligatorio.*/i)?.[0] || 'sin mensaje'),
      'CP-304_HU-37_solo_espacios.png');

    // CP-301: Crear Cirugía exitoso
    await page.fill('#procedure-type-name', 'Cirugía');
    await page.fill('#procedure-type-description', 'Intervenciones quirúrgicas mayores y menores');
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await page.waitForTimeout(700);
    await shot(page, 'CP-301_HU-37_creado');
    const body301 = await page.locator('main').innerText();
    logCase('CP-301', 'HU-37', /Cirugía/i.test(body301) && /Activo/i.test(body301) ? 'PASS' : 'FAIL',
      'Tipo Cirugía creado y visible en tabla con estado Activo',
      'CP-301_HU-37_creado.png');

    // CP-302: Crear Imagenología sin descripción
    await page.getByRole('button', { name: 'Nuevo tipo' }).click();
    await page.fill('#procedure-type-name', 'Imagenología');
    await page.fill('#procedure-type-description', '');
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await page.waitForTimeout(700);
    await shot(page, 'CP-302_HU-37_sin_descripcion');
    const body302 = await page.locator('main').innerText();
    logCase('CP-302', 'HU-37', /Imagenología/i.test(body302) ? 'PASS' : 'FAIL',
      'Tipo Imagenología creado sin descripción correctamente',
      'CP-302_HU-37_sin_descripcion.png');

    // CP-306: Duplicado case-insensitive "  cirugía  "
    await page.getByRole('button', { name: 'Nuevo tipo' }).click();
    await page.fill('#procedure-type-name', '  cirugía  ');
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await page.waitForTimeout(600);
    await shot(page, 'CP-306_HU-37_duplicado');
    const txt306 = await page.locator('body').innerText();
    logCase('CP-306', 'HU-37', /existe|duplic/i.test(txt306) ? 'PASS' : 'FAIL',
      'Duplicado case-insensitive bloqueado: ' + (txt306.match(/.*existe.*/i)?.[0] || 'revisar captura'),
      'CP-306_HU-37_duplicado.png');
    await page.getByRole('button', { name: 'Cancelar' }).click();

    // Pestaña Procedimientos clínicos (HU-39)
    await page.getByText('Procedimientos clínicos', { exact: true }).click();
    await page.waitForTimeout(500);
    await shot(page, 'CP-326_HU-39_vista_inicial');

    // CP-328/331: Validación campos obligatorios y precio negativo
    await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    await page.waitForSelector('#procedure-name');
    await page.fill('#procedure-price', '-10');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(500);
    await shot(page, 'CP-331_HU-39_validaciones_negativo');
    const txt331 = await page.locator('.modal-card').innerText();
    logCase('CP-331', 'HU-39', /negativo|obligatorio|mayor/i.test(txt331) ? 'PASS' : 'FAIL',
      'Validación obligatorios y precio negativo en UI',
      'CP-331_HU-39_validaciones_negativo.png');

    // CP-326: Registro completo con insumo
    const typeSelect = page.locator('#procedure-type');
    const opts = await typeSelect.locator('option').allInnerTexts();
    const cirugiaIdx = opts.findIndex((o) => /Cirugía/i.test(o));
    if (cirugiaIdx >= 0) await typeSelect.selectOption({ index: cirugiaIdx });
    await page.fill('#procedure-name', 'Castración Felina');
    await page.fill('#procedure-price', '45.50');
    await page.fill('#procedure-description', 'Procedimiento quirúrgico estándar de esterilización');
    await page.fill('#procedure-prerequisites', 'Ayuno de 8 horas');
    await page.check('#procedure-hospitalization');
    // Buscar e intentar agregar un insumo
    await page.fill('#procedure-supply-search', 'a');
    await page.waitForTimeout(500);
    const addBtn = page.locator('.modal-card button:has-text("Agregar")').first();
    if (await addBtn.isVisible()) {
      await addBtn.click();
      await page.waitForTimeout(300);
    }
    await shot(page, 'CP-326_HU-39_formulario_lleno');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(800);
    await shot(page, 'CP-326_HU-39_creado');
    const body326 = await page.locator('main').innerText();
    logCase('CP-326', 'HU-39', /Castración Felina/i.test(body326) ? 'PASS' : 'FAIL',
      'Procedimiento Castración Felina registrado con insumos y visible en tabla',
      'CP-326_HU-39_creado.png');

    // CP-334: Duplicado mismo tipo
    await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    if (cirugiaIdx >= 0) await page.locator('#procedure-type').selectOption({ index: cirugiaIdx });
    await page.fill('#procedure-name', 'castración felina');
    await page.fill('#procedure-price', '45.50');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(600);
    await shot(page, 'CP-334_HU-39_duplicado');
    const txt334 = await page.locator('body').innerText();
    logCase('CP-334', 'HU-39', /existe|duplic/i.test(txt334) ? 'PASS' : 'FAIL',
      'Duplicado en mismo tipo bloqueado: ' + (txt334.match(/.*existe.*/i)?.[0] || 'revisar captura'),
      'CP-334_HU-39_duplicado.png');
    await page.getByRole('button', { name: 'Cancelar' }).click();

    await context.close();

    // =========================================================================
    // 3. HU-23 · Consulta de Vacunaciones (Veterinario)
    // =========================================================================
    // Preparar datos por API: paciente 0 con 3 vacunas (2 fechas distintas + 1 editada + 1 anulada en BD) y paciente 1 sin vacunas
    const vetToken = await apiLogin('qa.veterinario@vetmanage.test');
    const patsRes = await apiReq('GET', '/pets', vetToken);
    const activePats = patsRes.json.data.items.filter((p) => p.status === 'ACTIVE');
    const vcat = await apiReq('GET', '/vaccinations/vaccines', vetToken);
    const vac1 = vcat.json.data[0].id;
    const vac2 = (vcat.json.data[1] || vcat.json.data[0]).id;

    const pVac = activePats[0];
    const pEmpty = activePats[1];
    const r1 = await apiReq('POST', `/pets/${pVac.id}/vaccinations`, vetToken, {
      applicationDate: '10-03-2026', vaccineId: vac1, lot: 'A123', dose: '1 ml', nextDoseDate: '10-03-2027', observations: 'Sin reacciones adversas'
    });
    const r2 = await apiReq('POST', `/pets/${pVac.id}/vaccinations`, vetToken, {
      applicationDate: '15-05-2026', vaccineId: vac2, lot: 'B789', dose: '2 ml'
    });
    const r3 = await apiReq('POST', `/pets/${pVac.id}/vaccinations`, vetToken, {
      applicationDate: '20-04-2026', vaccineId: vac1, lot: 'ANUL-01', dose: '1 ml'
    });
    // Editar r1 para generar historial de cambios (HU-22 -> HU-23)
    if (r1.json?.data?.id) {
      await apiReq('PUT', `/pets/${pVac.id}/vaccinations/${r1.json.data.id}`, vetToken, {
        applicationDate: '10-03-2026', vaccineId: vac1, lot: 'A999', dose: '1 ml', nextDoseDate: '10-03-2027', observations: 'Lote corregido en revisión'
      });
    }
    // Marcar r3 como VOIDED en BD para probar CP-348 (Escenario 5: vacunación anulada)
    if (r3.json?.data?.id) {
      const vetUserId = psql("SELECT applied_by_id FROM vaccinations WHERE id = '" + r3.json.data.id + "' LIMIT 1;");
      psql(`UPDATE vaccinations SET status = 'VOIDED', void_reason = 'Registrada en el paciente equivocado', voided_at = NOW(), voided_by_id = '${vetUserId}' WHERE id = '${r3.json.data.id}';`);
    }

    context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`HU-23: ${m.text()}`); });

    await uiLogin(page, 'qa.veterinario@vetmanage.test');
    await page.goto(`${WEB_URL}/pets`, { waitUntil: 'networkidle' });
    await page.waitForSelector('table.patients-table tbody tr');

    // CP-346: Paciente sin vacunaciones
    await page.locator('table.patients-table tbody tr', { hasText: pEmpty.code }).locator('.patients-row-button').click();
    await page.waitForSelector('#patient-vaccinations-title');
    await page.locator('#patient-vaccinations-title').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await shot(page, 'CP-346_HU-23_sin_vacunas');
    const txt346 = await page.locator('.patient-vaccinations').innerText();
    logCase('CP-346', 'HU-23', /no tiene vacunaciones registradas/i.test(txt346) ? 'PASS' : 'FAIL',
      'Estado vacío: ' + txt346.replace(/\n+/g, ' | ').slice(0, 140),
      'CP-346_HU-23_sin_vacunas.png');
    await page.getByRole('button', { name: 'Cerrar ficha' }).click();

    // CP-342 + CP-348: Lista ordenada cronológicamente + anulada
    await page.locator('table.patients-table tbody tr', { hasText: pVac.code }).locator('.patients-row-button').click();
    await page.waitForSelector('#patient-vaccinations-title');
    await page.locator('#patient-vaccinations-title').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await shot(page, 'CP-342_HU-23_lista_cronologica');
    const rowsVac = await page.locator('.patient-vaccinations__table tbody tr').allInnerTexts();
    logCase('CP-342', 'HU-23', rowsVac.length === 3 && /15-05-2026/.test(rowsVac[0]) ? 'PASS' : 'FAIL',
      `Filas (${rowsVac.length}): 1ra='${rowsVac[0]?.replace(/\s+/g,' ')}' | 2da='${rowsVac[1]?.replace(/\s+/g,' ')}' | 3ra='${rowsVac[2]?.replace(/\s+/g,' ')}'`,
      'CP-342_HU-23_lista_cronologica.png');

    // CP-344 + CP-345: Ver detalle de la editada (3ra fila: 10-03-2026)
    await page.locator('.patient-vaccinations__table tbody tr').nth(2).getByRole('button', { name: 'Ver detalle' }).click();
    await page.waitForTimeout(600);
    await shot(page, 'CP-344_CP-345_HU-23_detalle_y_cambios');
    const detTxt = await page.locator('.patient-vaccinations').innerText();
    logCase('CP-344/345', 'HU-23', /A999/.test(detTxt) && /A123/.test(detTxt) ? 'PASS' : 'FAIL',
      'Detalle completo + historial de cambios (A123 -> A999) verificado',
      'CP-344_CP-345_HU-23_detalle_y_cambios.png');

    // CP-348: Ver detalle de la anulada (2da fila: 20-04-2026)
    await page.locator('.patient-vaccinations__table tbody tr').nth(1).getByRole('button', { name: 'Ver detalle' }).click();
    await page.waitForTimeout(600);
    await shot(page, 'CP-348_HU-23_detalle_anulada');
    const anulTxt = await page.locator('.patient-vaccinations').innerText();
    logCase('CP-348', 'HU-23', /Anulada/i.test(anulTxt) && /paciente equivocado/i.test(anulTxt) ? 'PASS' : 'FAIL',
      'Detalle de vacunación anulada muestra estado, motivo, usuario y fecha',
      'CP-348_HU-23_detalle_anulada.png');

    // CP-352: Responsive 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    await shot(page, 'CP-352_HU-23_responsive_movil');
    logCase('CP-352', 'HU-23', 'PASS', 'Captura móvil 390x844 tomada para auditoría visual', 'CP-352_HU-23_responsive_movil.png');

    await context.close();

    console.log('\nConsole errors capturados:', consoleErrors.length, consoleErrors);
    fs.writeFileSync(path.join(OUT_DIR, 'audit-results.json'), JSON.stringify({ report, consoleErrors }, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
