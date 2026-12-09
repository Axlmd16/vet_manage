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
  return `${name}.png`;
}

const results = [];
function rec(cp, hu, pass, obs, ev) {
  results.push({ cp, hu, pass, obs, ev });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${cp} (${hu}) -> ${obs} [${ev}]`);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    executablePath: '/home/axlmd/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });

  try {
    // =========================================================================
    // HU-29: CP-287 (10 chars), CP-288 (150 chars), CP-289 (151 chars)
    // =========================================================================
    let ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    let page = await ctx.newPage();
    await uiLogin(page, 'qa.veterinario@vetmanage.test');
    await page.goto(`${WEB_URL}/pets`, { waitUntil: 'networkidle' });
    await page.waitForSelector('table.patients-table tbody tr');

    // CP-287: exactamente 10 caracteres
    await page.locator('table.patients-table tbody tr').nth(0).getByRole('button', { name: 'Historial Clínico' }).click();
    await page.waitForSelector('#clinical-history-title');
    await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
    await page.locator('.modal-card textarea').nth(0).fill('Asma leve.');
    await page.locator('.modal-card textarea').nth(1).fill('Sin fiebre');
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(700);
    const txt287 = await page.locator('.modal-card').innerText();
    const ev287 = await shot(page, 'CP-287_HU-29_10chars');
    rec('CP-287', 'HU-29', /HC-/.test(txt287) && /Asma leve\./.test(txt287),
      /HC-/.test(txt287) ? 'Aceptó exactamente 10 caracteres ("Asma leve.") y generó historia clínica.' : 'Rechazó 10 caracteres válidos.',
      ev287);
    await page.getByRole('button', { name: 'Cerrar historial clínico' }).click();

    // CP-288: exactamente 150 caracteres
    const str150 = 'Paciente canino con alergia confirmada a penicilina y antecedentes de dermatitis leve controlada con dieta hipoalergenica desde enero del anio pasado.';
    console.assert(str150.length === 150, `str150 len=${str150.length}`);
    await page.locator('table.patients-table tbody tr').nth(1).getByRole('button', { name: 'Historial Clínico' }).click();
    await page.waitForSelector('#clinical-history-title');
    await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
    await page.locator('.modal-card textarea').nth(0).fill(str150);
    await page.locator('.modal-card textarea').nth(1).fill('Estado clinico estable sin complicaciones');
    await page.getByRole('button', { name: 'Guardar historia clínica' }).click();
    await page.waitForTimeout(700);
    const txt288 = await page.locator('.modal-card').innerText();
    const ev288 = await shot(page, 'CP-288_HU-29_150chars');
    rec('CP-288', 'HU-29', /HC-/.test(txt288) && txt288.includes(str150),
      /HC-/.test(txt288) ? 'Aceptó exactamente 150 caracteres sin truncamiento.' : 'Falló al guardar 150 caracteres.',
      ev288);
    await page.getByRole('button', { name: 'Cerrar historial clínico' }).click();

    // CP-289: 151 caracteres (UI + API)
    const str151 = str150 + 'X';
    await page.locator('table.patients-table tbody tr').nth(2).getByRole('button', { name: 'Historial Clínico' }).click();
    await page.waitForSelector('#clinical-history-title');
    await page.getByRole('button', { name: 'Registrar historia clínica' }).click();
    await page.locator('.modal-card textarea').nth(0).fill(str151);
    const valLen = (await page.locator('.modal-card textarea').nth(0).inputValue()).length;
    const ev289 = await shot(page, 'CP-289_HU-29_151chars');
    const vetTok = await apiLogin('qa.veterinario@vetmanage.test');
    const pats = (await apiReq('GET', '/pets', vetTok)).json.data.items.filter((p) => p.status === 'ACTIVE');
    const api289 = await apiReq('POST', `/pets/${pats[3].id}/clinical-history`, vetTok, {
      antecedents: str151, currentStatus: 'Paciente estable sin signos de fiebre'
    });
    rec('CP-289', 'HU-29', valLen <= 150 && api289.status === 400,
      `UI limita maxLength a ${valLen} chars (0/150) y API rechaza 151 chars con HTTP ${api289.status}.`,
      ev289);
    await ctx.close();

    // =========================================================================
    // HU-37: CP-305 (duplicado exacto), CP-309 (F5 persistencia)
    // HU-39: CP-327, CP-328, CP-329, CP-330, CP-332, CP-333, CP-335
    // =========================================================================
    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await ctx.newPage();
    await uiLogin(page, 'qa.gerente@vetmanage.test');
    await page.goto(`${WEB_URL}/catalogs`, { waitUntil: 'networkidle' });
    await page.getByText('Tipos de procedimiento', { exact: true }).click();
    await page.waitForTimeout(400);

    // Crear Eutanasia, Odontología y Dermatología para pruebas
    for (const [n, d] of [['Eutanasia', 'Procedimiento humanitario'], ['Odontología', 'Limpieza y extracción'], ['Dermatología', 'Cuidado de piel']]) {
      await page.getByRole('button', { name: 'Nuevo tipo' }).click();
      await page.fill('#procedure-type-name', n);
      await page.fill('#procedure-type-description', d);
      await page.getByRole('button', { name: 'Guardar tipo' }).click();
      await page.waitForTimeout(500);
    }

    // CP-305: duplicado exacto 'Eutanasia'
    await page.getByRole('button', { name: 'Nuevo tipo' }).click();
    await page.fill('#procedure-type-name', 'Eutanasia');
    await page.fill('#procedure-type-description', 'Duplicado exacto');
    await page.getByRole('button', { name: 'Guardar tipo' }).click();
    await page.waitForTimeout(600);
    const ev305 = await shot(page, 'CP-305_HU-37_duplicado_exacto');
    const txt305 = await page.locator('body').innerText();
    rec('CP-305', 'HU-37', /existe/i.test(txt305),
      'Duplicado exacto "Eutanasia" bloqueado: ' + (txt305.match(/.*existe.*/i)?.[0] || 'revisar captura'),
      ev305);
    await page.getByRole('button', { name: 'Cancelar' }).click();

    // CP-309: persistencia tras F5
    await page.reload({ waitUntil: 'networkidle' });
    await page.getByText('Tipos de procedimiento', { exact: true }).click();
    await page.waitForTimeout(500);
    const ev309 = await shot(page, 'CP-309_HU-37_persistencia_F5');
    const txt309 = await page.locator('main').innerText();
    rec('CP-309', 'HU-37', /Eutanasia/.test(txt309) && /Odontología/.test(txt309) && /Activo/.test(txt309),
      'Tras recargar con F5, los tipos registrados persisten en la tabla con estado Activo.',
      ev309);

    // Cambiar a Procedimientos clínicos (HU-39)
    await page.getByText('Procedimientos clínicos', { exact: true }).click();
    await page.waitForTimeout(400);

    // CP-327: sin hospitalización y sin campos opcionales
    await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    await page.locator('#procedure-type').selectOption({ label: 'Odontología' });
    await page.fill('#procedure-name', 'Limpieza Profunda');
    await page.fill('#procedure-price', '30.00');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(700);
    const ev327 = await shot(page, 'CP-327_HU-39_sin_opcionales');
    const txt327 = await page.locator('main').innerText();
    rec('CP-327', 'HU-39', /Limpieza Profunda/.test(txt327) && /No/.test(txt327),
      'Registrado "Limpieza Profunda" sin hospitalización (No) ni campos opcionales.',
      ev327);

    // CP-328: nombre vacío y solo espacios
    await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    await page.locator('#procedure-type').selectOption({ label: 'Odontología' });
    await page.fill('#procedure-name', '     ');
    await page.fill('#procedure-price', '25.00');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(500);
    const ev328 = await shot(page, 'CP-328_HU-39_nombre_vacio');
    const txt328 = await page.locator('.modal-card').innerText();
    rec('CP-328', 'HU-39', /obligatorio/i.test(txt328),
      'Nombre vacío/espacios bloqueado: ' + (txt328.match(/.*obligatorio.*/i)?.[0] || 'revisar captura'),
      ev328);

    // CP-329: sin seleccionar Tipo de procedimiento
    await page.locator('#procedure-type').selectOption({ index: 0 });
    await page.fill('#procedure-name', 'Sutura simple');
    await page.fill('#procedure-price', '20.00');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(500);
    const ev329 = await shot(page, 'CP-329_HU-39_sin_tipo');
    const txt329 = await page.locator('.modal-card').innerText();
    rec('CP-329', 'HU-39', /tipo|seleccione|obligatorio/i.test(txt329),
      'Sin tipo seleccionado bloqueado: ' + (txt329.match(/.*tipo.*|.*seleccione.*/i)?.[0] || 'revisar captura'),
      ev329);

    // CP-330: precio no numérico ('veinte')
    await page.locator('#procedure-type').selectOption({ label: 'Odontología' });
    await page.fill('#procedure-price', 'veinte');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(500);
    const ev330 = await shot(page, 'CP-330_HU-39_precio_invalido');
    const txt330 = await page.locator('.modal-card').innerText();
    rec('CP-330', 'HU-39', /precio|numéric|válid/i.test(txt330),
      'Precio no numérico bloqueado: ' + (txt330.match(/.*precio.*/i)?.[0] || 'revisar captura'),
      ev330);

    // CP-332 + CP-333: múltiples insumos + cantidad 0/-2
    await page.fill('#procedure-name', 'Extracción Dental');
    await page.fill('#procedure-price', '55.00');
    await page.fill('#procedure-supply-search', 'a');
    await page.waitForTimeout(500);
    const addBtns = page.locator('.modal-card button:has-text("Agregar")');
    const addCount = await addBtns.count();
    for (let i = 0; i < Math.min(3, addCount); i++) {
      await addBtns.nth(0).click();
      await page.waitForTimeout(200);
    }
    const qtyInputs = page.locator('.modal-card input[type="number"]');
    const qCount = await qtyInputs.count();
    // Probar CP-333 con cantidad 0 primero
    if (qCount > 0) {
      await qtyInputs.nth(0).fill('0');
      await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
      await page.waitForTimeout(500);
    }
    const ev333 = await shot(page, 'CP-333_HU-39_insumo_cantidad_cero');
    const txt333 = await page.locator('.modal-card').innerText();
    const stillOpen333 = await page.locator('#procedure-name').isVisible();
    rec('CP-333', 'HU-39', stillOpen333,
      stillOpen333 ? 'Bloqueó cantidad 0 en insumo manteniendo abierto el modal.' : 'Permitió guardar insumo con cantidad 0.',
      ev333);

    // Ahora corregir cantidades a 2, 1, 5 para CP-332
    if (stillOpen333) {
      const vals = ['2', '1', '5'];
      for (let i = 0; i < Math.min(3, qCount); i++) {
        await qtyInputs.nth(i).fill(vals[i]);
      }
      await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
      await page.waitForTimeout(700);
    }
    const ev332 = await shot(page, 'CP-332_HU-39_multiples_insumos');
    const txt332 = await page.locator('main').innerText();
    rec('CP-332', 'HU-39', /Extracción Dental/.test(txt332) && /2 ×/.test(txt332),
      `Múltiples insumos (${qCount}) vinculados y visibles en tabla de procedimientos.`,
      ev332);

    // CP-335: mismo nombre 'Limpieza Profunda' en tipo distinto ('Dermatología')
    await page.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    await page.locator('#procedure-type').selectOption({ label: 'Dermatología' });
    await page.fill('#procedure-name', 'Limpieza Profunda');
    await page.fill('#procedure-price', '20.00');
    await page.getByRole('button', { name: 'Guardar procedimiento' }).click();
    await page.waitForTimeout(700);
    const ev335 = await shot(page, 'CP-335_HU-39_mismo_nombre_otro_tipo');
    const txt335 = await page.locator('main').innerText();
    const matches335 = (txt335.match(/Limpieza Profunda/g) || []).length;
    rec('CP-335', 'HU-39', matches335 >= 2,
      `Permitió registrar 'Limpieza Profunda' en Dermatología además de Odontología (${matches335} registros).`,
      ev335);
    await ctx.close();

    // =========================================================================
    // HU-23: CP-343 (desempate misma fecha 09:00 vs 14:30), CP-347 (sin campos opcionales)
    // =========================================================================
    const vcat = (await apiReq('GET', '/vaccinations/vaccines', vetTok)).json.data;
    const vac1 = vcat[0].id;
    const vac2 = (vcat[1] || vcat[0]).id;
    const pTest = pats[4];

    const rEarly = await apiReq('POST', `/pets/${pTest.id}/vaccinations`, vetTok, {
      applicationDate: '15-05-2026', vaccineId: vac1, lot: 'HORA-0900', dose: '1 ml'
    });
    const rLate = await apiReq('POST', `/pets/${pTest.id}/vaccinations`, vetTok, {
      applicationDate: '15-05-2026', vaccineId: vac2, lot: 'HORA-1430', dose: '2 ml'
    });
    // Ajustar created_at en BD para simular 09:00 y 14:30 exactos del mismo día
    psql(`UPDATE vaccinations SET created_at = '2026-05-15 09:00:00' WHERE id = '${rEarly.json.data.id}';`);
    psql(`UPDATE vaccinations SET created_at = '2026-05-15 14:30:00' WHERE id = '${rLate.json.data.id}';`);

    ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    page = await ctx.newPage();
    await uiLogin(page, 'qa.tecnico@vetmanage.test');
    await page.goto(`${WEB_URL}/pets`, { waitUntil: 'networkidle' });
    await page.locator('table.patients-table tbody tr', { hasText: pTest.code }).locator('.patients-row-button').click();
    await page.waitForSelector('#patient-vaccinations-title');
    await page.locator('#patient-vaccinations-title').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const ev343 = await shot(page, 'CP-343_HU-23_desempate_misma_fecha');
    const vRows = await page.locator('.patient-vaccinations__table tbody tr').allInnerTexts();
    const ok343 = vRows.length >= 2 && /HORA-1430/.test(vRows[0]) && /HORA-0900/.test(vRows[1]);
    rec('CP-343', 'HU-23', ok343,
      `Desempate misma fecha: 1ra fila='${vRows[0]?.replace(/\s+/g,' ').slice(0,80)}' | 2da fila='${vRows[1]?.replace(/\s+/g,' ').slice(0,80)}'`,
      ev343);

    // CP-347: abrir detalle de vacunación sin campos opcionales (sin próxima vacuna ni observaciones)
    await page.locator('.patient-vaccinations__table tbody tr').first().getByRole('button', { name: 'Ver detalle' }).click();
    await page.waitForTimeout(500);
    const ev347 = await shot(page, 'CP-347_HU-23_sin_opcionales');
    const det347 = await page.locator('.patient-vaccinations').innerText();
    const hasNullStr = /\b(null|undefined)\b/i.test(det347);
    rec('CP-347', 'HU-23', !hasNullStr,
      !hasNullStr ? 'Detalle sin próxima vacuna ni observaciones renderiza limpio (sin null/undefined).' : 'Aparece texto null/undefined en detalle.',
      ev347);

    await ctx.close();
    console.log('\n=== TOTAL EJECUTADOS EN ESTA RONDA:', results.length, '===');
    fs.writeFileSync(path.join(OUT_DIR, 'remaining-14-results.json'), JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
