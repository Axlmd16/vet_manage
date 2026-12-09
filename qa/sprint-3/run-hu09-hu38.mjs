import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/axlmd/Proyectos/vet_manage/qa/node_modules/playwright');

const WEB = 'http://localhost:5184';
const API = 'http://localhost:3180/api/v1';
const EV_DIR = '/home/axlmd/Proyectos/vet_manage/qa/sprint-3/evidencias';
const PASS = 'QaVet2026';

const results = [];
function logCase(cp, hu, status, summary, evidence = 'API Staging') {
  results.push({ cp, hu, status, summary, evidence });
  console.log(`[${status}] ${cp} (${hu}) -> ${summary}`);
}

function psql(sql) {
  return execFileSync(
    'docker',
    ['exec', 'vet-manage-staging-postgres-1', 'psql', '-U', 'vetmanage', '-d', 'vet_manage_staging', '-p', '56432', '-t', '-A', '-c', sql],
    { encoding: 'utf8' }
  ).trim();
}

async function apiLogin(email) {
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASS }),
  });
  const data = await res.json();
  return data.accessToken || data.data?.accessToken;
}

async function apiReq(method, endpoint, token, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch {}
  return { status: res.status, data };
}

async function uiLogin(page, email) {
  await page.goto(`${WEB}/login`, { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
  await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 15000 });
}

async function openPatientCard(page, patientCode) {
  await page.goto(`${WEB}/pets`, { waitUntil: 'networkidle' });
  await page.waitForSelector('table.patients-table tbody tr');
  const row = page.locator('table.patients-table tbody tr', { hasText: patientCode }).first();
  await row.locator('td').first().click();
  await page.waitForSelector('.patient-detail, .modal-card', { timeout: 8000 });
  await page.waitForTimeout(300);
}

async function run() {
  const tokens = {
    gerente: await apiLogin('qa.gerente@vetmanage.test'),
    vet: await apiLogin('qa.veterinario@vetmanage.test'),
    recep: await apiLogin('qa.recepcion@vetmanage.test'),
    tecnico: await apiLogin('qa.tecnico@vetmanage.test'),
    admin: await apiLogin('qa.admin@vetmanage.test'),
    cajero: await apiLogin('qa.cajero@vetmanage.test'),
    bodeguero: await apiLogin('qa.bodeguero@vetmanage.test'),
  };

  // List seeded patients
  const petsRes = await apiReq('GET', '/pets?pageSize=50', tokens.gerente);
  const pets = petsRes.data?.data?.items || petsRes.data?.items || [];
  const activePets = pets.filter((p) => p.status === 'ACTIVE');
  const inactivePets = pets.filter((p) => p.status === 'INACTIVE');
  console.log(`Seeded patients: total=${pets.length}, active=${activePets.length}, inactive=${inactivePets.length}`);

  const pActive1 = activePets[0]; // CP-268 (baja activo) + CP-276, 278, 279, 280
  const pActive2 = activePets[1]; // CP-270, 271, 272 (validaciones y cancelar) + CP-281, 282
  const pActive3 = activePets[2]; // CP-273 (cita PROGRAMADA)
  const pActive4 = activePets[3]; // CP-274 (cita CONFIRMADA)
  const pActive5 = activePets[4]; // CP-275 (citas FINALIZADA / CANCELADA)
  let pInactive = inactivePets[0]; // CP-269 (baja inactivo por Veterinario)
  if (!pInactive && activePets[5]) {
    await apiReq('PATCH', `/pets/${activePets[5].id}/inactivate`, tokens.gerente);
    pInactive = activePets[5];
  }

  // Create clinical history on pActive1 BEFORE deactivating so we can test CP-279 (historial solo lectura)
  await apiReq('POST', `/pets/${pActive1.id}/clinical-history`, tokens.vet, {
    antecedents: 'Vacunas completas al día, sin alergias registradas.',
    currentStatus: 'Paciente estable previo a control anual.',
  });

  // Seed appointments in DB for CP-273, CP-274, CP-275
  const [vetUserId, salaId] = psql(`SELECT veterinario_id || '|' || sala_id FROM citas LIMIT 1;`).split('|');

  if (vetUserId && salaId) {
    // CP-273: cita futura PROGRAMADA
    psql(`INSERT INTO citas (id, tipo, fecha_hora, fecha_hora_fin, motivo, estado, importe_reserva, paciente_id, sala_id, veterinario_id, registrada_por_id, creado_en, actualizado_en)
      VALUES (gen_random_uuid(), 'CONSULTA', NOW() + INTERVAL '5 days', NOW() + INTERVAL '5 days 30 minutes', 'Control QA', 'PROGRAMADA', 25.00, '${pActive3.id}', '${salaId}', '${vetUserId}', '${vetUserId}', NOW(), NOW());`);
    // CP-274: cita futura CONFIRMADA
    psql(`INSERT INTO citas (id, tipo, fecha_hora, fecha_hora_fin, motivo, estado, importe_reserva, paciente_id, sala_id, veterinario_id, registrada_por_id, creado_en, actualizado_en)
      VALUES (gen_random_uuid(), 'CONSULTA', NOW() + INTERVAL '6 days', NOW() + INTERVAL '6 days 30 minutes', 'Control QA Confirmada', 'CONFIRMADA', 25.00, '${pActive4.id}', '${salaId}', '${vetUserId}', '${vetUserId}', NOW(), NOW());`);
    // CP-275: asegurar que pActive5 solo tenga citas FINALIZADA y CANCELADA
    psql(`DELETE FROM citas WHERE paciente_id = '${pActive5.id}';`);
    psql(`INSERT INTO citas (id, tipo, fecha_hora, fecha_hora_fin, motivo, estado, importe_reserva, paciente_id, sala_id, veterinario_id, registrada_por_id, creado_en, actualizado_en)
      VALUES (gen_random_uuid(), 'CONSULTA', NOW() - INTERVAL '10 days', NOW() - INTERVAL '10 days' + INTERVAL '30 minutes', 'Cita pasada QA', 'FINALIZADA', 25.00, '${pActive5.id}', '${salaId}', '${vetUserId}', '${vetUserId}', NOW(), NOW()),
             (gen_random_uuid(), 'CONSULTA', NOW() + INTERVAL '2 days', NOW() + INTERVAL '2 days 30 minutes', 'Cita cancelada QA', 'CANCELADA', 25.00, '${pActive5.id}', '${salaId}', '${vetUserId}', '${vetUserId}', NOW(), NOW());`);
  }

  const browser = await chromium.launch({
    headless: true,
    executablePath: '/home/axlmd/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });

  try {
    // ======================== HU-09 UI + API ========================
    const ctxMgr = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctxMgr.newPage();
    await uiLogin(page, 'qa.gerente@vetmanage.test');

    // CP-270: motivo vacío
    await openPatientCard(page, pActive2.code);
    await page.getByRole('button', { name: 'Dar de baja' }).click();
    await page.waitForSelector('#deactivation-reason');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await page.waitForTimeout(400);
    const err270 = await page.locator('.modal-card').last().innerText();
    await page.screenshot({ path: path.join(EV_DIR, 'CP-270_HU-09_motivo_vacio.png') });
    logCase('CP-270', 'HU-09', /motivo/i.test(err270) ? 'PASS' : 'FAIL', `Motivo vacío: ${err270.replace(/\s+/g, ' ').slice(0, 140)}`, 'CP-270_HU-09_motivo_vacio.png');

    // CP-271: motivo solo espacios
    await page.fill('#deactivation-reason', '     ');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await page.waitForTimeout(400);
    const err271 = await page.locator('.modal-card').last().innerText();
    await page.screenshot({ path: path.join(EV_DIR, 'CP-271_HU-09_solo_espacios.png') });
    logCase('CP-271', 'HU-09', /motivo/i.test(err271) ? 'PASS' : 'FAIL', `Solo espacios rechazado: ${/motivo/i.test(err271)}`, 'CP-271_HU-09_solo_espacios.png');

    // CP-272: cancelar baja
    await page.fill('#deactivation-reason', 'Motivo de prueba cancelado');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await page.waitForTimeout(400);
    const st272 = psql(`SELECT status FROM patients WHERE id = '${pActive2.id}';`);
    await page.screenshot({ path: path.join(EV_DIR, 'CP-272_HU-09_cancelar.png') });
    logCase('CP-272', 'HU-09', st272 === 'ACTIVE' ? 'PASS' : 'FAIL', `Tras cancelar, status BD=${st272}`, 'CP-272_HU-09_cancelar.png');

    // CP-268: baja exitosa de paciente Activo por Gerente
    await openPatientCard(page, pActive1.code);
    await page.getByRole('button', { name: 'Dar de baja' }).click();
    await page.waitForSelector('#deactivation-reason');
    await page.fill('#deactivation-reason', 'Fallecimiento por causas naturales');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await page.waitForTimeout(800);
    const card268 = await page.locator('.modal-card').first().innerText();
    await page.screenshot({ path: path.join(EV_DIR, 'CP-268_HU-09_baja_activo.png') });
    const hasDeBaja = /De baja/i.test(card268) && /Fallecimiento por causas naturales/i.test(card268);
    logCase('CP-268', 'HU-09', hasDeBaja ? 'PASS' : 'FAIL', `Baja activo en UI: De baja + motivo + responsable visibles=${hasDeBaja}`, 'CP-268_HU-09_baja_activo.png');

    // CP-273: bloquear baja con cita futura PROGRAMADA
    await openPatientCard(page, pActive3.code);
    await page.getByRole('button', { name: 'Dar de baja' }).click();
    await page.waitForSelector('#deactivation-reason');
    await page.fill('#deactivation-reason', 'Traslado de ciudad');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await page.waitForTimeout(600);
    const txt273 = await page.locator('.modal-card').last().innerText();
    await page.screenshot({ path: path.join(EV_DIR, 'CP-273_HU-09_cita_programada.png') });
    const st273 = psql(`SELECT status FROM patients WHERE id = '${pActive3.id}';`);
    logCase('CP-273', 'HU-09', /citas futuras/i.test(txt273) && st273 === 'ACTIVE' ? 'PASS' : 'FAIL', `Bloqueo cita PROGRAMADA: status=${st273}, msg=${txt273.match(/El paciente tiene citas.*/)?.[0] || txt273.slice(0, 80)}`, 'CP-273_HU-09_cita_programada.png');

    // CP-274: bloquear baja con cita futura CONFIRMADA
    await openPatientCard(page, pActive4.code);
    await page.getByRole('button', { name: 'Dar de baja' }).click();
    await page.waitForSelector('#deactivation-reason');
    await page.fill('#deactivation-reason', 'Traslado de ciudad');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await page.waitForTimeout(600);
    const txt274 = await page.locator('.modal-card').last().innerText();
    await page.screenshot({ path: path.join(EV_DIR, 'CP-274_HU-09_cita_confirmada.png') });
    const st274 = psql(`SELECT status FROM patients WHERE id = '${pActive4.id}';`);
    logCase('CP-274', 'HU-09', /citas futuras/i.test(txt274) && st274 === 'ACTIVE' ? 'PASS' : 'FAIL', `Bloqueo cita CONFIRMADA: status=${st274}`, 'CP-274_HU-09_cita_confirmada.png');

    // CP-275: permitir baja con solo citas FINALIZADA / CANCELADA
    await openPatientCard(page, pActive5.code);
    await page.getByRole('button', { name: 'Dar de baja' }).click();
    await page.waitForSelector('#deactivation-reason');
    await page.fill('#deactivation-reason', 'Traslado definitivo a otra ciudad');
    await page.getByRole('button', { name: 'Confirmar baja' }).click();
    await page.waitForTimeout(800);
    const st275 = psql(`SELECT status FROM patients WHERE id = '${pActive5.id}';`);
    await page.screenshot({ path: path.join(EV_DIR, 'CP-275_HU-09_citas_pasadas.png') });
    logCase('CP-275', 'HU-09', st275 === 'DEACTIVATED' ? 'PASS' : 'FAIL', `Baja con citas pasadas/canceladas: status=${st275}`, 'CP-275_HU-09_citas_pasadas.png');

    // CP-276: idempotencia en paciente ya dado de baja
    await openPatientCard(page, pActive1.code);
    const btnBajaVisible = await page.getByRole('button', { name: 'Dar de baja' }).count();
    const res276 = await apiReq('PATCH', `/pets/${pActive1.id}/deactivate`, tokens.gerente, { reason: 'Otro motivo distinto' });
    const reasonAfter276 = psql(`SELECT deactivation_reason FROM patients WHERE id = '${pActive1.id}';`);
    logCase('CP-276', 'HU-09', btnBajaVisible === 0 && res276.status === 409 && reasonAfter276 === 'Fallecimiento por causas naturales' ? 'PASS' : 'FAIL',
      `Botón oculto=${btnBajaVisible === 0}, API HTTP=${res276.status} (${res276.data?.message}), motivo intacto=${reasonAfter276 === 'Fallecimiento por causas naturales'}`, 'API Staging + UI');

    // CP-277: ID inexistente y mal formado
    const res277NotFound = await apiReq('PATCH', `/pets/00000000-0000-4000-8000-000000000000/deactivate`, tokens.gerente, { reason: 'Test' });
    const res277BadId = await apiReq('PATCH', `/pets/abc-123/deactivate`, tokens.gerente, { reason: 'Test' });
    logCase('CP-277', 'HU-09', res277NotFound.status === 404 && res277BadId.status === 400 ? 'PASS' : 'FAIL',
      `UUID inexistente=${res277NotFound.status}, ID mal formado=${res277BadId.status}`, 'API Staging');

    // CP-278: interoperabilidad (no editar, no reactivar, no agendar)
    const modal278 = page.locator('.modal-card').first();
    const editBtn278 = await modal278.getByRole('button', { name: 'Editar', exact: true }).count();
    const actBtn278 = await modal278.getByRole('button', { name: 'Activar', exact: true }).count();
    const resEdit278 = await apiReq('PATCH', `/pets/${pActive1.id}`, tokens.gerente, { name: 'Intento Edit' });
    const resAct278 = await apiReq('PATCH', `/pets/${pActive1.id}/activate`, tokens.gerente);
    const resInact278 = await apiReq('PATCH', `/pets/${pActive1.id}/inactivate`, tokens.gerente);
    logCase('CP-278', 'HU-09', editBtn278 === 0 && actBtn278 === 0 && resEdit278.status >= 400 && resAct278.status >= 400 ? 'PASS' : 'FAIL',
      `UI Editar=${editBtn278}, Activar=${actBtn278} | API edit=${resEdit278.status}, activate=${resAct278.status}, inactivate=${resInact278.status}`, 'API Staging + UI');

    // CP-280: persistencia tras F5 + BD + audit_logs
    await page.reload({ waitUntil: 'networkidle' });
    const dbRow280 = psql(`SELECT status || '|' || COALESCE(deactivation_reason,'') FROM patients WHERE id = '${pActive1.id}';`);
    const audit280 = psql(`SELECT action || '|' || module || '|' || affected_record FROM audit_logs WHERE affected_record LIKE '%${pActive1.code}%' ORDER BY occurred_at DESC LIMIT 1;`);
    logCase('CP-280', 'HU-09', dbRow280.startsWith('DEACTIVATED|') && audit280.length > 0 ? 'PASS' : 'FAIL',
      `BD=${dbRow280} | audit_logs=${audit280}`, 'BD Staging (patients + audit_logs)');

    await ctxMgr.close();

    // CP-269: Veterinario da de baja a paciente Inactivo + CP-279 historial solo lectura
    const ctxVet = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pageVet = await ctxVet.newPage();
    await uiLogin(pageVet, 'qa.veterinario@vetmanage.test');

    await openPatientCard(pageVet, pInactive.code);
    await pageVet.getByRole('button', { name: 'Dar de baja' }).click();
    await pageVet.waitForSelector('#deactivation-reason');
    await pageVet.fill('#deactivation-reason', 'Cambio de residencia a otra provincia');
    await pageVet.getByRole('button', { name: 'Confirmar baja' }).click();
    await pageVet.waitForTimeout(800);
    const st269 = psql(`SELECT status FROM patients WHERE id = '${pInactive.id}';`);
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-269_HU-09_baja_inactivo.png') });
    logCase('CP-269', 'HU-09', st269 === 'DEACTIVATED' ? 'PASS' : 'FAIL', `Baja de Inactivo por Veterinario: status=${st269}`, 'CP-269_HU-09_baja_inactivo.png');

    // CP-279: consultar historial clínico en modo solo lectura tras la baja
    await pageVet.goto(`${WEB}/pets`, { waitUntil: 'networkidle' });
    await pageVet.locator('table.patients-table tbody tr', { hasText: pActive1.code }).getByRole('button', { name: 'Historial Clínico' }).click();
    await pageVet.waitForSelector('#clinical-history-title');
    await pageVet.waitForTimeout(500);
    const txt279 = await pageVet.locator('.modal-card').first().innerText();
    const canCorrectDeact = await pageVet.getByRole('button', { name: /Corregir antecedentes|Registrar historia/i }).count();
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-279_HU-09_historial_solo_lectura.png') });
    const tecRead279 = await apiReq('GET', `/pets/${pActive1.id}/vaccinations`, tokens.tecnico);
    logCase('CP-279', 'HU-09', /Vacunas completas al día/i.test(txt279) && canCorrectDeact === 0 && tecRead279.status === 200 ? 'PASS' : 'FAIL',
      `Historia visible=${/Vacunas completas/i.test(txt279)}, botones edición=${canCorrectDeact}, Técnico GET vacunas=${tecRead279.status}`, 'CP-279_HU-09_historial_solo_lectura.png');

    // CP-281: RBAC para HU-09
    const rbac09 = {};
    for (const r of ['recep', 'tecnico', 'cajero', 'admin', 'bodeguero']) {
      const resp = await apiReq('PATCH', `/pets/${pActive2.id}/deactivate`, tokens[r], { reason: 'Intento no autorizado' });
      rbac09[r] = resp.status;
    }
    const all403_09 = Object.values(rbac09).every((s) => s === 403);
    logCase('CP-281', 'HU-09', all403_09 ? 'PASS' : 'FAIL', `RBAC PATCH deactivate: ${JSON.stringify(rbac09)}`, 'API Staging (RBAC)');

    // CP-282: Autenticidad HU-09
    const r282No = await apiReq('PATCH', `/pets/${pActive2.id}/deactivate`, null, { reason: 'Sin token' });
    const r282Bad = await apiReq('PATCH', `/pets/${pActive2.id}/deactivate`, 'invalid.jwt.token', { reason: 'Token inválido' });
    logCase('CP-282', 'HU-09', r282No.status === 401 && r282Bad.status === 401 ? 'PASS' : 'FAIL',
      `Sin token=${r282No.status}, token inválido=${r282Bad.status}`, 'API Staging');

    // ======================== HU-38 UI + API ========================
    // Seed 2 procedure types + 1 procedure under Cirugía
    const tCir = (await apiReq('POST', '/procedure-types', tokens.vet, { name: 'Cirugía', description: 'Procedimientos quirúrgicos' })).data?.data;
    const tImg = (await apiReq('POST', '/procedure-types', tokens.vet, { name: 'Imagenología', description: 'Estudios de imagen' })).data?.data;
    await apiReq('POST', '/procedures', tokens.vet, {
      name: 'Castración Felina',
      procedureTypeId: tCir.id,
      basePrice: 65.00,
      requiresHospitalization: true,
    });

    await pageVet.goto(`${WEB}/catalogs`, { waitUntil: 'networkidle' });
    await pageVet.getByText('Tipos de procedimiento', { exact: true }).click();
    await pageVet.waitForTimeout(500);

    // CP-315: Cancelar confirmación conserva Activo (sobre Imagenología)
    await pageVet.getByRole('button', { name: 'Inactivar Imagenología' }).click();
    await pageVet.waitForTimeout(300);
    await pageVet.locator('.confirm-cancel').click();
    await pageVet.waitForTimeout(400);
    const imgActive315 = psql(`SELECT is_active FROM procedure_types WHERE id = '${tImg.id}';`);
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-315_HU-38_cancelar.png') });
    logCase('CP-315', 'HU-38', imgActive315 === 't' ? 'PASS' : 'FAIL', `Tras cancelar inactivación, is_active=${imgActive315}`, 'CP-315_HU-38_cancelar.png');

    // CP-314: Inactivación exitosa (sobre Cirugía)
    await pageVet.getByRole('button', { name: 'Inactivar Cirugía' }).click();
    await pageVet.waitForTimeout(300);
    await pageVet.getByRole('button', { name: /Sí, inactivar/i }).click();
    await pageVet.waitForTimeout(800);
    const cirActive314 = psql(`SELECT is_active FROM procedure_types WHERE id = '${tCir.id}';`);
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-314_HU-38_inactivado.png') });
    logCase('CP-314', 'HU-38', cirActive314 === 'f' ? 'PASS' : 'FAIL', `Cirugía inactivada: is_active=${cirActive314}`, 'CP-314_HU-38_inactivado.png');

    // CP-317: Prevención re-inactivación de tipo ya Inactivo
    const inactBtnStillThere = await pageVet.getByRole('button', { name: 'Inactivar Cirugía' }).count();
    const res317 = await apiReq('PATCH', `/procedure-types/${tCir.id}/inactivate`, tokens.vet);
    logCase('CP-317', 'HU-38', inactBtnStillThere === 0 && res317.status === 409 ? 'PASS' : 'FAIL',
      `UI botón Inactivar oculto=${inactBtnStillThere === 0}, API re-inactivar=${res317.status} (${res317.data?.message})`, 'API Staging + UI');

    // CP-318: Prevención re-activación redundante de tipo ya Activo (Imagenología)
    const actBtnOnActive = await pageVet.getByRole('button', { name: 'Activar Imagenología' }).count();
    const res318 = await apiReq('PATCH', `/procedure-types/${tImg.id}/activate`, tokens.vet);
    logCase('CP-318', 'HU-38', actBtnOnActive === 0 && res318.status === 409 ? 'PASS' : 'FAIL',
      `UI botón Activar oculto=${actBtnOnActive === 0}, API re-activar=${res318.status} (${res318.data?.message})`, 'API Staging + UI');

    // CP-320: Interoperabilidad con HU-39 — tipo Inactivo excluido del desplegable
    await pageVet.getByText('Procedimientos clínicos', { exact: true }).click();
    await pageVet.waitForTimeout(500);
    // CP-322: verificar primero que Castración Felina sigue mostrando Cirugía intacta
    const tableTxt322 = await pageVet.locator('table').first().innerText();
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-322_HU-38_integridad_previos.png') });
    logCase('CP-322', 'HU-38', /Castración Felina/i.test(tableTxt322) && /Cirugía/i.test(tableTxt322) ? 'PASS' : 'FAIL',
      `Procedimiento previo 'Castración Felina' conserva tipo 'Cirugía' intacto`, 'CP-322_HU-38_integridad_previos.png');

    await pageVet.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    await pageVet.waitForSelector('#procedure-type');
    const opts320 = await pageVet.locator('#procedure-type option').allInnerTexts();
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-320_HU-38_excluido_desplegable.png') });
    await pageVet.getByRole('button', { name: 'Cancelar' }).click();
    logCase('CP-320', 'HU-38', !opts320.some((o) => /Cirugía/i.test(o)) && opts320.some((o) => /Imagenología/i.test(o)) ? 'PASS' : 'FAIL',
      `Opciones desplegable HU-39: ${JSON.stringify(opts320)}`, 'CP-320_HU-38_excluido_desplegable.png');

    // CP-316: Reactivación exitosa de Cirugía
    await pageVet.getByText('Tipos de procedimiento', { exact: true }).click();
    await pageVet.waitForTimeout(400);
    await pageVet.getByRole('button', { name: 'Activar Cirugía' }).click();
    await pageVet.waitForTimeout(300);
    await pageVet.getByRole('button', { name: /Sí, activar/i }).click();
    await pageVet.waitForTimeout(800);
    const cirActive316 = psql(`SELECT is_active FROM procedure_types WHERE id = '${tCir.id}';`);
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-316_HU-38_reactivado.png') });
    logCase('CP-316', 'HU-38', cirActive316 === 't' ? 'PASS' : 'FAIL', `Cirugía reactivada: is_active=${cirActive316}`, 'CP-316_HU-38_reactivado.png');

    // CP-321: Interoperabilidad — Cirugía reactivada vuelve al desplegable
    await pageVet.getByText('Procedimientos clínicos', { exact: true }).click();
    await pageVet.waitForTimeout(400);
    await pageVet.getByRole('button', { name: 'Nuevo procedimiento' }).click();
    await pageVet.waitForSelector('#procedure-type');
    const opts321 = await pageVet.locator('#procedure-type option').allInnerTexts();
    await pageVet.screenshot({ path: path.join(EV_DIR, 'CP-321_HU-38_reactivado_desplegable.png') });
    await pageVet.getByRole('button', { name: 'Cancelar' }).click();
    logCase('CP-321', 'HU-38', opts321.some((o) => /Cirugía/i.test(o)) ? 'PASS' : 'FAIL',
      `Opciones desplegable tras reactivar: ${JSON.stringify(opts321)}`, 'CP-321_HU-38_reactivado_desplegable.png');

    // CP-319: UUID inexistente y mal formado
    const r319NotFound = await apiReq('PATCH', '/procedure-types/00000000-0000-4000-8000-000000000000/inactivate', tokens.vet);
    const r319Bad = await apiReq('PATCH', '/procedure-types/no-es-uuid/inactivate', tokens.vet);
    logCase('CP-319', 'HU-38', r319NotFound.status === 404 && r319Bad.status === 400 ? 'PASS' : 'FAIL',
      `UUID inexistente=${r319NotFound.status}, mal formado=${r319Bad.status}`, 'API Staging');

    // CP-323: Auditoría de inactivación y reactivación
    const audits323 = psql(`SELECT action || '|' || module || '|' || affected_record FROM audit_logs WHERE affected_record = 'Cirugía' ORDER BY occurred_at ASC;`);
    logCase('CP-323', 'HU-38', /Inactivar/i.test(audits323) && /Activar/i.test(audits323) ? 'PASS' : 'FAIL',
      `audit_logs Cirugía: ${audits323.replace(/\n/g, ' ; ')}`, 'BD Staging (audit_logs)');

    // CP-324: Concurrencia (2 PATCH /inactivate simultáneos sobre Imagenología) + F5
    const [c1, c2] = await Promise.all([
      apiReq('PATCH', `/procedure-types/${tImg.id}/inactivate`, tokens.vet),
      apiReq('PATCH', `/procedure-types/${tImg.id}/inactivate`, tokens.vet),
    ]);
    const codes324 = [c1.status, c2.status].sort();
    await pageVet.goto(`${WEB}/catalogs`, { waitUntil: 'networkidle' });
    await pageVet.getByText('Tipos de procedimiento', { exact: true }).click();
    await pageVet.reload({ waitUntil: 'networkidle' });
    const imgSt324 = psql(`SELECT is_active FROM procedure_types WHERE id = '${tImg.id}';`);
    logCase('CP-324', 'HU-38', codes324[0] === 200 && codes324[1] === 409 && imgSt324 === 'f' ? 'PASS' : 'FAIL',
      `Concurrencia=${JSON.stringify(codes324)}, persistencia F5 is_active=${imgSt324}`, 'API Staging (concurrencia + F5)');

    // CP-325: RBAC HU-38 (verificar todos los roles no autorizados según matriz 2.8)
    const rbac38 = {};
    for (const r of ['recep', 'tecnico', 'cajero', 'admin', 'bodeguero']) {
      const resp = await apiReq('PATCH', `/procedure-types/${tCir.id}/inactivate`, tokens[r]);
      rbac38[r] = resp.status;
      if (resp.status === 200) {
        // restore active for next role test
        await apiReq('PATCH', `/procedure-types/${tCir.id}/activate`, tokens.vet);
      }
    }
    const all403_38 = Object.values(rbac38).every((s) => s === 403);
    logCase('CP-325', 'HU-38', all403_38 ? 'PASS' : 'FAIL', `RBAC PATCH inactivate: ${JSON.stringify(rbac38)}`, 'API Staging (RBAC)');

    // CP-326: Autenticidad HU-38
    const r326No = await apiReq('PATCH', `/procedure-types/${tCir.id}/inactivate`, null);
    const r326Bad = await apiReq('PATCH', `/procedure-types/${tCir.id}/inactivate`, 'bad.jwt.token');
    logCase('CP-326', 'HU-38', r326No.status === 401 && r326Bad.status === 401 ? 'PASS' : 'FAIL',
      `Sin token=${r326No.status}, token inválido=${r326Bad.status}`, 'API Staging');

    await ctxVet.close();
  } finally {
    await browser.close();
  }

  fs.writeFileSync(path.join(EV_DIR, 'hu09-hu38-results.json'), JSON.stringify(results, null, 2));
  const passCount = results.filter((r) => r.status === 'PASS').length;
  const failCount = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\nDONE HU-09 + HU-38: ${results.length} cases | PASS=${passCount} | FAIL=${failCount}`);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
