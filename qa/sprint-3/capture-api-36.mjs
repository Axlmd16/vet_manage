import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/axlmd/Proyectos/vet_manage/qa/node_modules/playwright');

const API = 'http://localhost:3180/api/v1';
const EV_DIR = '/home/axlmd/Proyectos/vet_manage/qa/sprint-3/evidencias';
const PASS = 'QaVet2026';

function psqlRaw(sql) {
  return execFileSync(
    'docker',
    ['exec', 'vet-manage-staging-postgres-1', 'psql', '-U', 'vetmanage', '-d', 'vet_manage_staging', '-p', '56432', '-c', sql],
    { encoding: 'utf8' }
  ).trim();
}

function psqlScalar(sql) {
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

async function req(method, endpoint, token, body, roleLabel = '') {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const t0 = performance.now();
  const res = await fetch(`${API}${endpoint}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const ms = Math.round(performance.now() - t0);
  let text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return {
    method,
    url: `${API}${endpoint}`,
    roleLabel,
    authPreview: token ? `Bearer ${token.slice(0, 28)}...` : '(Sin cabecera Authorization)',
    reqBody: body,
    status: res.status,
    statusText: res.statusText || statusLabel(res.status),
    ms,
    resBody: json ? JSON.stringify(json, null, 2) : text,
    json,
  };
}

function statusLabel(code) {
  const m = {
    200: 'OK', 201: 'Created', 400: 'Bad Request', 401: 'Unauthorized',
    403: 'Forbidden', 404: 'Not Found', 409: 'Conflict', 500: 'Internal Server Error',
  };
  return m[code] || '';
}

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function statusColor(code) {
  if (code >= 200 && code < 300) return '#22c55e';
  if (code >= 400 && code < 500) return '#f59e0b';
  return '#ef4444';
}

function methodColor(m) {
  return { GET: '#22c55e', POST: '#eab308', PATCH: '#a855f7', PUT: '#3b82f6', DELETE: '#ef4444' }[m] || '#94a3b8';
}

async function renderShot(page, filename, { cp, hu, title, calls = [], sqlBlock = null }) {
  const callsHtml = calls.map((c, idx) => `
    <div class="call-card">
      <div class="url-bar">
        <span class="method" style="color:${methodColor(c.method)}">${esc(c.method)}</span>
        <span class="url">${esc(c.url)}</span>
        ${c.roleLabel ? `<span class="role-tag">${esc(c.roleLabel)}</span>` : ''}
        <span class="status-pill" style="border-color:${statusColor(c.status)};color:${statusColor(c.status)}">${c.status} ${esc(c.statusText)}</span>
        <span class="time-pill">${c.ms} ms</span>
      </div>
      <div class="meta-line">Authorization: <code>${esc(c.authPreview)}</code></div>
      <div class="panes ${c.reqBody !== undefined ? 'two-col' : 'one-col'}">
        ${c.reqBody !== undefined ? `
          <div class="pane">
            <div class="pane-title">Request Body (application/json)</div>
            <pre>${esc(JSON.stringify(c.reqBody, null, 2))}</pre>
          </div>` : ''}
        <div class="pane">
          <div class="pane-title">Response Body (JSON)</div>
          <pre>${esc(c.resBody.length > 1200 ? c.resBody.slice(0, 1200) + '\n... (truncado)' : c.resBody)}</pre>
        </div>
      </div>
    </div>
  `).join('');

  const sqlHtml = sqlBlock ? `
    <div class="sql-card">
      <div class="pane-title sql-title">PostgreSQL · vet_manage_staging (psql -p 56432 -U vetmanage)</div>
      <pre class="sql-cmd">vet_manage_staging=# ${esc(sqlBlock.query)}</pre>
      <pre class="sql-out">${esc(sqlBlock.output)}</pre>
    </div>
  ` : '';

  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #1e1e1e; color: #e2e8f0; font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; padding: 18px 22px; }
    .topbar { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #333; padding-bottom: 10px; margin-bottom: 14px; }
    .brand { display: flex; align-items: center; gap: 10px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: #ff6c37; display: inline-block; }
    .app-name { font-weight: 700; font-size: 14px; color: #f8fafc; letter-spacing: .2px; }
    .env-badge { background: #2d2d30; border: 1px solid #3f3f46; color: #94a3b8; font-size: 11px; padding: 3px 9px; border-radius: 4px; font-family: monospace; }
    .header-meta { font-size: 12px; color: #94a3b8; margin-bottom: 12px; }
    .header-meta strong { color: #f1f5f9; }
    .call-card { background: #252526; border: 1px solid #383838; border-radius: 6px; margin-bottom: 12px; overflow: hidden; }
    .url-bar { display: flex; align-items: center; gap: 10px; background: #2d2d30; padding: 8px 12px; border-bottom: 1px solid #383838; flex-wrap: wrap; }
    .method { font-weight: 800; font-family: monospace; font-size: 12px; min-width: 48px; }
    .url { font-family: monospace; font-size: 12px; color: #e2e8f0; flex: 1; word-break: break-all; }
    .role-tag { background: #1e293b; color: #93c5fd; border: 1px solid #334155; font-size: 11px; padding: 2px 7px; border-radius: 4px; }
    .status-pill { font-family: monospace; font-size: 11px; font-weight: 700; padding: 2px 8px; border: 1px solid; border-radius: 4px; background: rgba(0,0,0,.25); }
    .time-pill { font-family: monospace; font-size: 11px; color: #94a3b8; }
    .meta-line { font-size: 11px; color: #94a3b8; padding: 5px 12px; background: #222225; border-bottom: 1px solid #303033; font-family: monospace; }
    .meta-line code { color: #cbd5e1; }
    .panes { display: grid; gap: 0; }
    .two-col { grid-template-columns: 1fr 1.25fr; }
    .one-col { grid-template-columns: 1fr; }
    .pane { padding: 8px 12px; border-right: 1px solid #333; }
    .pane:last-child { border-right: none; }
    .pane-title { font-size: 10px; text-transform: uppercase; letter-spacing: .6px; color: #94a3b8; margin-bottom: 6px; font-weight: 600; }
    pre { font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11.5px; line-height: 1.45; color: #d4d4d4; white-space: pre-wrap; word-break: break-word; }
    .sql-card { background: #14181f; border: 1px solid #2b3544; border-radius: 6px; padding: 10px 12px; margin-top: 8px; }
    .sql-title { color: #60a5fa; }
    .sql-cmd { color: #93c5fd; margin-bottom: 6px; }
    .sql-out { color: #86efac; font-size: 11px; }
  </style></head><body>
    <div class="topbar">
      <div class="brand"><span class="dot"></span><span class="app-name">VetManage QA · API &amp; DB Client</span></div>
      <span class="env-badge">Env: Staging (localhost:3180) · ${new Date().toISOString().slice(0, 19).replace('T', ' ')}</span>
    </div>
    <div class="header-meta"><strong>${esc(cp)} (${esc(hu)})</strong> — ${esc(title)}</div>
    ${callsHtml}
    ${sqlHtml}
  </body></html>`;

  await page.setContent(html, { waitUntil: 'load' });
  const height = await page.evaluate(() => Math.min(1150, Math.max(460, document.body.scrollHeight + 24)));
  await page.setViewportSize({ width: 1280, height });
  await page.screenshot({ path: path.join(EV_DIR, filename), fullPage: true });
  console.log('Captured:', filename);
}

async function main() {
  const tok = {
    gerente: await apiLogin('qa.gerente@vetmanage.test'),
    vet: await apiLogin('qa.veterinario@vetmanage.test'),
    recep: await apiLogin('qa.recepcion@vetmanage.test'),
    tecnico: await apiLogin('qa.tecnico@vetmanage.test'),
    admin: await apiLogin('qa.admin@vetmanage.test'),
    cajero: await apiLogin('qa.cajero@vetmanage.test'),
    bodeguero: await apiLogin('qa.bodeguero@vetmanage.test'),
  };

  const pets = (await req('GET', '/pets?pageSize=50', tok.gerente)).json?.data?.items || [];
  const activePets = pets.filter((p) => p.status === 'ACTIVE');
  const inactivePet = pets.find((p) => p.status === 'INACTIVE') || activePets[6];
  const deactPet = pets.find((p) => p.status === 'DEACTIVATED');
  const p1 = activePets[0]; // Deactivate for HU-09 tests
  const p2 = activePets[1]; // Keep active for HU-09 RBAC/Auth
  const p3 = activePets[2]; // HU-29 clinical history + audit
  const p4 = activePets[3]; // HU-29 concurrency
  const p5 = activePets[4]; // HU-29 XSS
  const p6 = activePets[5]; // HU-23 vaccinations

  const browser = await chromium.launch({
    headless: true,
    executablePath: '/home/axlmd/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome',
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 780 } });

  try {
    // ===== HU-09 (6 API/BD cases: CP-276, 277, 278, 280, 281, 282) =====
    // First deactivate p1 cleanly
    const d1 = await req('PATCH', `/pets/${p1.id}/deactivate`, tok.gerente, { reason: 'Fallecimiento por causas naturales' }, 'Gerente');

    // CP-276: idempotencia en paciente ya dado de baja
    const c276 = await req('PATCH', `/pets/${p1.id}/deactivate`, tok.gerente, { reason: 'Segundo intento de baja' }, 'Gerente');
    const sql276 = `SELECT code, status, deactivation_reason FROM patients WHERE id = '${p1.id}';`;
    await renderShot(page, 'CP-276_HU-09_api.png', {
      cp: 'CP-276', hu: 'HU-09', title: 'Idempotencia al intentar dar de baja paciente ya dado de baja',
      calls: [c276], sqlBlock: { query: sql276, output: psqlRaw(sql276) },
    });

    // CP-277: UUID inexistente y mal formado
    const c277a = await req('PATCH', '/pets/00000000-0000-4000-8000-000000000000/deactivate', tok.gerente, { reason: 'Prueba UUID inexistente' }, 'Gerente');
    const c277b = await req('PATCH', '/pets/abc-123/deactivate', tok.gerente, { reason: 'Prueba ID mal formado' }, 'Gerente');
    await renderShot(page, 'CP-277_HU-09_api.png', {
      cp: 'CP-277', hu: 'HU-09', title: 'Manejo controlado de ID de paciente inexistente y mal formado',
      calls: [c277a, c277b],
    });

    // CP-278: interoperabilidad (no editar, no reactivar)
    const c278a = await req('PATCH', `/pets/${p1.id}`, tok.gerente, { name: 'Intento Editar' }, 'Gerente');
    const c278b = await req('PATCH', `/pets/${p1.id}/activate`, tok.gerente, undefined, 'Gerente');
    await renderShot(page, 'CP-278_HU-09_api.png', {
      cp: 'CP-278', hu: 'HU-09', title: 'Bloqueo de edición y reactivación en paciente dado de baja',
      calls: [c278a, c278b],
    });

    // CP-280: BD patients + audit_logs
    const sql280 = `SELECT action, module, affected_record, new_value FROM audit_logs WHERE affected_record LIKE '%${p1.code}%' ORDER BY occurred_at DESC LIMIT 2;`;
    await renderShot(page, 'CP-280_HU-09_bd.png', {
      cp: 'CP-280', hu: 'HU-09', title: 'Trazabilidad y auditoría completa de la baja en PostgreSQL',
      calls: [d1], sqlBlock: { query: sql280, output: psqlRaw(sql280) },
    });

    // CP-281: RBAC HU-09
    const c281 = await Promise.all([
      req('PATCH', `/pets/${p2.id}/deactivate`, tok.recep, { reason: 'Test RBAC' }, 'Recepcionista'),
      req('PATCH', `/pets/${p2.id}/deactivate`, tok.tecnico, { reason: 'Test RBAC' }, 'Técnico Veterinario'),
      req('PATCH', `/pets/${p2.id}/deactivate`, tok.cajero, { reason: 'Test RBAC' }, 'Cajero'),
    ]);
    await renderShot(page, 'CP-281_HU-09_api.png', {
      cp: 'CP-281', hu: 'HU-09', title: 'Restricción de acceso por rol (RBAC) en baja de paciente',
      calls: c281,
    });

    // CP-282: Autenticidad HU-09
    const c282a = await req('PATCH', `/pets/${p2.id}/deactivate`, null, { reason: 'Sin token' }, 'Sin sesión');
    const c282b = await req('PATCH', `/pets/${p2.id}/deactivate`, 'token.jwt.invalido', { reason: 'Token inválido' }, 'Token inválido');
    await renderShot(page, 'CP-282_HU-09_api.png', {
      cp: 'CP-282', hu: 'HU-09', title: 'Rechazo de baja sin autenticación válida',
      calls: [c282a, c282b],
    });

    // ===== HU-29 (7 API/BD cases: CP-294..CP-300) =====
    // CP-294: paciente Inactivo o De baja
    const c294a = await req('POST', `/pets/${inactivePet.id}/clinical-history`, tok.vet, {
      antecedents: 'Antecedentes válidos para prueba inactivo', currentStatus: 'Estado clínico estable',
    }, 'Paciente Inactivo');
    const c294b = await req('POST', `/pets/${p1.id}/clinical-history`, tok.vet, {
      antecedents: 'Antecedentes válidos para prueba de baja', currentStatus: 'Estado clínico estable',
    }, 'Paciente De baja');
    await renderShot(page, 'CP-294_HU-29_api.png', {
      cp: 'CP-294', hu: 'HU-29', title: 'Impedir registro de historia clínica en paciente Inactivo o De baja',
      calls: [c294a, c294b],
    });

    // CP-295: campos manipulados en API
    const c295 = await req('POST', `/pets/${p3.id}/clinical-history`, tok.vet, {
      antecedents: 'Antecedentes válidos con campos extra',
      currentStatus: 'Estado clínico estable',
      historyNumber: 'HC-999999',
      createdById: '00000000-0000-0000-0000-000000000000',
      createdAt: '2020-01-01T00:00:00Z',
    }, 'Veterinario');
    await renderShot(page, 'CP-295_HU-29_api.png', {
      cp: 'CP-295', hu: 'HU-29', title: 'Rechazo de manipulación de número de historia, fecha y usuario en API',
      calls: [c295],
    });

    // CP-296: auditoría en audit_logs
    const c296 = await req('POST', `/pets/${p3.id}/clinical-history`, tok.vet, {
      antecedents: 'Alergia leve a pulgas controlada con pipeta mensual.',
      currentStatus: 'Paciente activo y estable en revisión.',
    }, 'Veterinario');
    const sql296 = `SELECT action, module, affected_record, occurred_at FROM audit_logs WHERE module = 'Historia clínica' ORDER BY occurred_at DESC LIMIT 2;`;
    await renderShot(page, 'CP-296_HU-29_bd.png', {
      cp: 'CP-296', hu: 'HU-29', title: 'Trazabilidad y auditoría de historia clínica en PostgreSQL',
      calls: [c296], sqlBlock: { query: sql296, output: psqlRaw(sql296) },
    });

    // CP-297: doble envío concurrente (DEF-S3-09 -> 201 y 500)
    const [c297a, c297b] = await Promise.all([
      req('POST', `/pets/${p4.id}/clinical-history`, tok.vet, {
        antecedents: 'Prueba concurrencia historia clínica simultánea.',
        currentStatus: 'Estado estable para prueba.',
      }, 'Petición #1'),
      req('POST', `/pets/${p4.id}/clinical-history`, tok.vet, {
        antecedents: 'Prueba concurrencia historia clínica simultánea.',
        currentStatus: 'Estado estable para prueba.',
      }, 'Petición #2 (simultánea)'),
    ]);
    const sql297 = `SELECT count(*) AS historias_creadas FROM clinical_histories WHERE patient_id = '${p4.id}';`;
    await renderShot(page, 'CP-297_HU-29_api.png', {
      cp: 'CP-297', hu: 'HU-29', title: 'Doble envío concurrente al registrar historia clínica (DEF-S3-09)',
      calls: [c297a, c297b], sqlBlock: { query: sql297, output: psqlRaw(sql297) },
    });

    // CP-298: XSS en antecedentes (DEF-S3-10 -> 201)
    const c298 = await req('POST', `/pets/${p5.id}/clinical-history`, tok.vet, {
      antecedents: '<script>alert(1)</script> alergia severa',
      currentStatus: 'Paciente estable en consulta',
    }, 'Veterinario');
    await renderShot(page, 'CP-298_HU-29_api.png', {
      cp: 'CP-298', hu: 'HU-29', title: 'Payload XSS en campo antecedentes aceptado por API (DEF-S3-10)',
      calls: [c298],
    });

    // CP-299: RBAC HU-29
    const c299 = await Promise.all([
      req('POST', `/pets/${p2.id}/clinical-history`, tok.recep, { antecedents: 'Test RBAC valido', currentStatus: 'Estado valido' }, 'Recepcionista'),
      req('POST', `/pets/${p2.id}/clinical-history`, tok.tecnico, { antecedents: 'Test RBAC valido', currentStatus: 'Estado valido' }, 'Técnico Veterinario'),
      req('POST', `/pets/${p2.id}/clinical-history`, tok.gerente, { antecedents: 'Test RBAC valido', currentStatus: 'Estado valido' }, 'Gerente'),
    ]);
    await renderShot(page, 'CP-299_HU-29_api.png', {
      cp: 'CP-299', hu: 'HU-29', title: 'Denegar registro de historia clínica a roles distintos de Veterinario',
      calls: c299,
    });

    // CP-300: Autenticidad HU-29
    const c300a = await req('POST', `/pets/${p2.id}/clinical-history`, null, { antecedents: 'Sin token valido', currentStatus: 'Estado valido' }, 'Sin sesión');
    const c300b = await req('POST', `/pets/${p2.id}/clinical-history`, 'token.invalido', { antecedents: 'Token invalido', currentStatus: 'Estado valido' }, 'Token inválido');
    await renderShot(page, 'CP-300_HU-29_api.png', {
      cp: 'CP-300', hu: 'HU-29', title: 'Rechazo de creación de historia clínica sin sesión válida',
      calls: [c300a, c300b],
    });

    // ===== HU-37 (5 API/BD cases: CP-308, 309, 311, 312, 313) =====
    // CP-308: 150 chars + XSS (DEF-S3-12)
    const c308a = await req('POST', '/procedure-types', tok.vet, { name: 'A'.repeat(150) }, '150 chars');
    const c308b = await req('POST', '/procedure-types', tok.vet, { name: '<script>alert(1)</script>' }, 'Payload XSS');
    await renderShot(page, 'CP-308_HU-37_api.png', {
      cp: 'CP-308', hu: 'HU-37', title: 'Límite 150 chars (400 OK) y payload XSS aceptado con 201 (DEF-S3-12)',
      calls: [c308a, c308b],
    });

    // CP-309: Concurrencia HU-37
    const [c309a, c309b] = await Promise.all([
      req('POST', '/procedure-types', tok.vet, { name: 'Odontología QA', description: 'Dental' }, 'Petición #1'),
      req('POST', '/procedure-types', tok.vet, { name: 'Odontología QA', description: 'Dental' }, 'Petición #2 (simultánea)'),
    ]);
    const sql309 = `SELECT id, name, is_active FROM procedure_types WHERE name = 'Odontología QA';`;
    await renderShot(page, 'CP-309_HU-37_api.png', {
      cp: 'CP-309', hu: 'HU-37', title: 'Doble envío simultáneo de tipo de procedimiento (201 + 409)',
      calls: [c309a, c309b], sqlBlock: { query: sql309, output: psqlRaw(sql309) },
    });

    // CP-311: Auditoría HU-37
    const tCir = await req('POST', '/procedure-types', tok.vet, { name: 'Cirugía', description: 'Quirúrgico' }, 'Veterinario');
    const tCirId = tCir.json?.data?.id;
    const sql311 = `SELECT action, module, affected_record, occurred_at FROM audit_logs WHERE module = 'Tipos de procedimiento' ORDER BY occurred_at DESC LIMIT 3;`;
    await renderShot(page, 'CP-311_HU-37_bd.png', {
      cp: 'CP-311', hu: 'HU-37', title: 'Auditoría de creación de tipo de procedimiento en PostgreSQL',
      calls: [tCir], sqlBlock: { query: sql311, output: psqlRaw(sql311) },
    });

    // CP-312: RBAC HU-37 (DEF-S3-13)
    const c312 = await Promise.all([
      req('POST', '/procedure-types', tok.recep, { name: 'Tipo Recep' }, 'Recepcionista'),
      req('POST', '/procedure-types', tok.admin, { name: 'Tipo Admin QA' }, 'Administrador'),
      req('POST', '/procedure-types', tok.tecnico, { name: 'Tipo Tecnico QA' }, 'Técnico Veterinario'),
    ]);
    await renderShot(page, 'CP-312_HU-37_api.png', {
      cp: 'CP-312', hu: 'HU-37', title: 'RBAC creación de tipos: Admin y Técnico reciben 201 (DEF-S3-13)',
      calls: c312,
    });

    // CP-313: Autenticidad HU-37
    const c313a = await req('POST', '/procedure-types', null, { name: 'Sin Token' }, 'Sin sesión');
    const c313b = await req('POST', '/procedure-types', 'bad.jwt', { name: 'Token Invalido' }, 'Token inválido');
    await renderShot(page, 'CP-313_HU-37_api.png', {
      cp: 'CP-313', hu: 'HU-37', title: 'Rechazo de creación de tipo de procedimiento sin token válido',
      calls: [c313a, c313b],
    });

    // ===== HU-38 (7 API/BD cases: CP-317, 318, 319, 323, 324, 325, 326) =====
    const tImg = await req('POST', '/procedure-types', tok.vet, { name: 'Imagenología', description: 'Rayos X' }, 'Veterinario');
    const tImgId = tImg.json?.data?.id;
    await req('PATCH', `/procedure-types/${tCirId}/inactivate`, tok.vet);

    // CP-317: re-inactivar ya inactivo
    const c317 = await req('PATCH', `/procedure-types/${tCirId}/inactivate`, tok.vet, undefined, 'Veterinario');
    await renderShot(page, 'CP-317_HU-38_api.png', {
      cp: 'CP-317', hu: 'HU-38', title: 'Prevención de re-inactivación de un tipo ya inactivo (HTTP 409)',
      calls: [c317],
    });

    // CP-318: re-activar ya activo
    const c318 = await req('PATCH', `/procedure-types/${tImgId}/activate`, tok.vet, undefined, 'Veterinario');
    await renderShot(page, 'CP-318_HU-38_api.png', {
      cp: 'CP-318', hu: 'HU-38', title: 'Prevención de re-activación redundante de un tipo ya activo (HTTP 409)',
      calls: [c318],
    });

    // CP-319: UUID inexistente / mal formado
    const c319a = await req('PATCH', '/procedure-types/00000000-0000-4000-8000-000000000000/inactivate', tok.vet, undefined, 'UUID inexistente');
    const c319b = await req('PATCH', '/procedure-types/no-es-uuid/inactivate', tok.vet, undefined, 'ID mal formado');
    await renderShot(page, 'CP-319_HU-38_api.png', {
      cp: 'CP-319', hu: 'HU-38', title: 'Manejo controlado de inactivación con ID inexistente (404) y mal formado (400)',
      calls: [c319a, c319b],
    });

    // CP-323: Auditoría inactivar y reactivar
    const c323Act = await req('PATCH', `/procedure-types/${tCirId}/activate`, tok.vet, undefined, 'Veterinario');
    const sql323 = `SELECT action, module, affected_record, previous_value, new_value FROM audit_logs WHERE affected_record = 'Cirugía' ORDER BY occurred_at ASC;`;
    await renderShot(page, 'CP-323_HU-38_bd.png', {
      cp: 'CP-323', hu: 'HU-38', title: 'Auditoría de inactivación y reactivación de tipo de procedimiento en PostgreSQL',
      calls: [c323Act], sqlBlock: { query: sql323, output: psqlRaw(sql323) },
    });

    // CP-324: Concurrencia HU-38 (DEF-S3-14 -> [200, 200])
    const [c324a, c324b] = await Promise.all([
      req('PATCH', `/procedure-types/${tImgId}/inactivate`, tok.vet, undefined, 'Petición #1'),
      req('PATCH', `/procedure-types/${tImgId}/inactivate`, tok.vet, undefined, 'Petición #2 (simultánea)'),
    ]);
    const sql324 = `SELECT action, affected_record, occurred_at FROM audit_logs WHERE affected_record = 'Imagenología' AND action = 'Inactivar' ORDER BY occurred_at DESC;`;
    await renderShot(page, 'CP-324_HU-38_api.png', {
      cp: 'CP-324', hu: 'HU-38', title: 'Doble PATCH /inactivate concurrente responde [200, 200] (DEF-S3-14)',
      calls: [c324a, c324b], sqlBlock: { query: sql324, output: psqlRaw(sql324) },
    });

    // CP-325: RBAC HU-38 (DEF-S3-15)
    const c325a = await req('PATCH', `/procedure-types/${tCirId}/inactivate`, tok.recep, undefined, 'Recepcionista');
    const c325b = await req('PATCH', `/procedure-types/${tCirId}/inactivate`, tok.admin, undefined, 'Administrador');
    await req('PATCH', `/procedure-types/${tCirId}/activate`, tok.vet);
    const c325c = await req('PATCH', `/procedure-types/${tCirId}/inactivate`, tok.tecnico, undefined, 'Técnico Veterinario');
    await req('PATCH', `/procedure-types/${tCirId}/activate`, tok.vet);
    await renderShot(page, 'CP-325_HU-38_api.png', {
      cp: 'CP-325', hu: 'HU-38', title: 'RBAC inactivación de tipos: Admin y Técnico reciben 200 (DEF-S3-15)',
      calls: [c325a, c325b, c325c],
    });

    // CP-326: Autenticidad HU-38
    const c326a = await req('PATCH', `/procedure-types/${tCirId}/inactivate`, null, undefined, 'Sin sesión');
    const c326b = await req('PATCH', `/procedure-types/${tCirId}/inactivate`, 'jwt.invalido', undefined, 'Token inválido');
    await renderShot(page, 'CP-326_HU-38_api.png', {
      cp: 'CP-326', hu: 'HU-38', title: 'Rechazo de cambio de estado sin autenticación válida',
      calls: [c326a, c326b],
    });

    // ===== HU-39 (6 API/BD cases: CP-339..CP-344) =====
    // CP-339: tipo inactivo (tImgId is inactive now!)
    const c339 = await req('POST', '/procedures', tok.vet, {
      name: 'Ecografía con tipo inactivo', procedureTypeId: tImgId, basePrice: 40, requiresHospitalization: false,
    }, 'Veterinario');
    await renderShot(page, 'CP-339_HU-39_api.png', {
      cp: 'CP-339', hu: 'HU-39', title: 'Rechazo en API al asociar un Tipo de Procedimiento Inactivo (HTTP 409)',
      calls: [c339],
    });

    // CP-340: Atomicidad con insumo inválido
    const prodId = psqlScalar(`SELECT id FROM products LIMIT 1;`);
    const c340 = await req('POST', '/procedures', tok.vet, {
      name: 'Procedimiento Atómico QA',
      procedureTypeId: tCirId,
      basePrice: 80,
      requiresHospitalization: false,
      supplies: [
        { productId: prodId, quantity: 1 },
        { productId: '00000000-0000-4000-8000-000000000000', quantity: 1 },
      ],
    }, 'Veterinario');
    const sql340 = `SELECT count(*) AS huerfanos FROM procedures WHERE name = 'Procedimiento Atómico QA';`;
    await renderShot(page, 'CP-340_HU-39_api.png', {
      cp: 'CP-340', hu: 'HU-39', title: 'Atomicidad: insumo inexistente no deja procedimiento huérfano en BD',
      calls: [c340], sqlBlock: { query: sql340, output: psqlRaw(sql340) },
    });

    // CP-341: >2000 chars + XSS (DEF-S3-18)
    const c341a = await req('POST', '/procedures', tok.vet, {
      name: 'Proc Largo QA', procedureTypeId: tCirId, basePrice: 30, description: 'X'.repeat(2005), requiresHospitalization: false,
    }, '2005 chars');
    const c341b = await req('POST', '/procedures', tok.vet, {
      name: 'Proc XSS QA', procedureTypeId: tCirId, basePrice: 30, description: '<script>alert(1)</script>', requiresHospitalization: false,
    }, 'Payload XSS');
    await renderShot(page, 'CP-341_HU-39_api.png', {
      cp: 'CP-341', hu: 'HU-39', title: 'Límite 2005 chars (400 OK) y payload XSS aceptado con 201 (DEF-S3-18)',
      calls: [c341a, c341b],
    });

    // CP-342: Concurrencia HU-39
    const [c342a, c342b] = await Promise.all([
      req('POST', '/procedures', tok.vet, { name: 'Electrocardiograma QA', procedureTypeId: tCirId, basePrice: 55, requiresHospitalization: false }, 'Petición #1'),
      req('POST', '/procedures', tok.vet, { name: 'Electrocardiograma QA', procedureTypeId: tCirId, basePrice: 55, requiresHospitalization: false }, 'Petición #2 (simultánea)'),
    ]);
    const sql342 = `SELECT id, name, base_price FROM procedures WHERE name = 'Electrocardiograma QA';`;
    await renderShot(page, 'CP-342_HU-39_api.png', {
      cp: 'CP-342', hu: 'HU-39', title: 'Doble envío concurrente de procedimiento no duplica registro (201 + 409)',
      calls: [c342a, c342b], sqlBlock: { query: sql342, output: psqlRaw(sql342) },
    });

    // CP-343: RBAC HU-39 (DEF-S3-19)
    const c343 = await Promise.all([
      req('POST', '/procedures', tok.recep, { name: 'Proc Recep', procedureTypeId: tCirId, basePrice: 20, requiresHospitalization: false }, 'Recepcionista'),
      req('POST', '/procedures', tok.admin, { name: 'Proc Admin QA', procedureTypeId: tCirId, basePrice: 20, requiresHospitalization: false }, 'Administrador'),
      req('POST', '/procedures', tok.tecnico, { name: 'Proc Tecnico QA', procedureTypeId: tCirId, basePrice: 20, requiresHospitalization: false }, 'Técnico Veterinario'),
    ]);
    await renderShot(page, 'CP-343_HU-39_api.png', {
      cp: 'CP-343', hu: 'HU-39', title: 'RBAC creación de procedimientos: Admin y Técnico reciben 201 (DEF-S3-19)',
      calls: c343,
    });

    // CP-344: Autenticidad HU-39
    const c344a = await req('POST', '/procedures', null, { name: 'Sin token', procedureTypeId: tCirId, basePrice: 20, requiresHospitalization: false }, 'Sin sesión');
    const c344b = await req('POST', '/procedures', 'jwt.invalido', { name: 'Token inválido', procedureTypeId: tCirId, basePrice: 20, requiresHospitalization: false }, 'Token inválido');
    await renderShot(page, 'CP-344_HU-39_api.png', {
      cp: 'CP-344', hu: 'HU-39', title: 'Rechazo de registro de procedimiento sin token JWT válido',
      calls: [c344a, c344b],
    });

    // ===== HU-23 (5 API cases: CP-352, 353, 354, 356, 357) =====
    // CP-352: vacunaciones de paciente Inactivo y De baja
    const c352a = await req('GET', `/pets/${inactivePet.id}/vaccinations`, tok.vet, undefined, 'Paciente Inactivo');
    const c352b = await req('GET', `/pets/${p1.id}/vaccinations`, tok.vet, undefined, 'Paciente De baja');
    await renderShot(page, 'CP-352_HU-23_api.png', {
      cp: 'CP-352', hu: 'HU-23', title: 'Consulta de vacunaciones permitida en pacientes Inactivo y De baja',
      calls: [c352a, c352b],
    });

    // CP-353: aislamiento entre pacientes + UUID inexistente
    await req('POST', `/pets/${p6.id}/vaccinations`, tok.vet, {
      vaccineName: 'Antirrábica QA', applicationDate: '2026-05-10', batchNumber: 'LOTE-A1',
    });
    const c353a = await req('GET', `/pets/${p6.id}/vaccinations`, tok.vet, undefined, 'Paciente A');
    const c353b = await req('GET', '/pets/00000000-0000-4000-8000-000000000000/vaccinations', tok.vet, undefined, 'UUID inexistente');
    await renderShot(page, 'CP-353_HU-23_api.png', {
      cp: 'CP-353', hu: 'HU-23', title: 'Aislamiento de vacunaciones entre pacientes y rechazo 404 para ID inexistente',
      calls: [c353a, c353b],
    });

    // CP-354: desempeño con 50 vacunaciones
    for (let i = 1; i <= 49; i++) {
      const day = String(((i - 1) % 28) + 1).padStart(2, '0');
      const month = i <= 28 ? '03' : '04';
      await req('POST', `/pets/${p6.id}/vaccinations`, tok.vet, {
        vaccineName: `Vacuna Carga ${i}`, applicationDate: `2026-${month}-${day}`, batchNumber: `LOT-${i}`,
      });
    }
    const c354 = await req('GET', `/pets/${p6.id}/vaccinations`, tok.vet, undefined, '50 vacunaciones (<2000ms)');
    await renderShot(page, 'CP-354_HU-23_api.png', {
      cp: 'CP-354', hu: 'HU-23', title: `Desempeño con 50 vacunaciones en un mismo paciente (${c354.ms} ms < 2000 ms)`,
      calls: [c354],
    });

    // CP-356: RBAC HU-23
    const c356 = await Promise.all([
      req('GET', `/pets/${p6.id}/vaccinations`, tok.recep, undefined, 'Recepcionista'),
      req('GET', `/pets/${p6.id}/vaccinations`, tok.gerente, undefined, 'Gerente'),
      req('GET', `/pets/${p6.id}/vaccinations`, tok.cajero, undefined, 'Cajero'),
    ]);
    await renderShot(page, 'CP-356_HU-23_api.png', {
      cp: 'CP-356', hu: 'HU-23', title: 'Restringir consulta de vacunaciones a roles no autorizados (HTTP 403)',
      calls: c356,
    });

    // CP-357: Autenticidad HU-23
    const c357a = await req('GET', `/pets/${p6.id}/vaccinations`, null, undefined, 'Sin sesión');
    const c357b = await req('GET', `/pets/${p6.id}/vaccinations`, 'jwt.invalido', undefined, 'Token inválido');
    await renderShot(page, 'CP-357_HU-23_api.png', {
      cp: 'CP-357', hu: 'HU-23', title: 'Rechazo de consulta de vacunaciones sin sesión válida (HTTP 401)',
      calls: [c357a, c357b],
    });
  } finally {
    await browser.close();
  }
  console.log('ALL 36 API/BD EVIDENCE SCREENSHOTS CAPTURED!');
}

main().catch((e) => { console.error(e); process.exit(1); });
