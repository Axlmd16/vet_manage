#!/usr/bin/env node
// Generador unificado de reportes QA (API + E2E) para todos los sprints.
// Genera:
//   1. qa/<sprint>/reports/api/reporte.html  (detalle por sprint con llamadas HTTP y checks)
//   2. qa/staging/reports/reporte-general.html (tablero consolidado del estado general del proyecto)
//   3. Resumen en Markdown en GITHUB_STEP_SUMMARY (visible directo en GitHub Actions)
//
// Uso:
//   node qa/staging/tools/generate-qa-reports.mjs [ruta_qa]
//   (por defecto toma la carpeta qa/ del repositorio; también funciona sobre un artifact descargado)
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const qaDir = process.argv[2] ? resolve(process.argv[2]) : resolve(scriptDir, '../..');
const generalOutDir = join(qaDir, 'staging', 'reports');
const generalHtmlPath = join(generalOutDir, 'reporte-general.html');

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripAnsi(text) {
  return String(text ?? '').replace(/\x1b\[[0-9;]*m/g, '');
}

function firstErrorLine(error) {
  return (
    stripAnsi(error)
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith('at ')) ?? 'Error en aserción'
  );
}

function loadEvidence(evidenceDir, cp) {
  if (!cp) return null;
  const p = join(evidenceDir, `${cp}.json`);
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

function parseVitestApi(sprint, resultsPath) {
  const raw = JSON.parse(readFileSync(resultsPath, 'utf8'));
  const evidenceDir = join(dirname(resultsPath), 'evidencias', 'data');
  const tests = [];
  for (const suite of raw.testResults ?? []) {
    const file = String(suite.name ?? '').split('/').pop();
    for (const a of suite.assertionResults ?? []) {
      const title = a.title ?? a.fullName ?? '';
      const cp = /(CP-\d{3})/.exec(title)?.[1] ?? '';
      const group = (a.ancestorTitles ?? []).join(' › ') || file;
      const hu = /(HU-\d{2})/.exec(`${group} ${title}`)?.[1] ?? '';
      const status = a.status === 'passed' ? 'passed' : a.status === 'failed' ? 'failed' : 'skipped';
      const durationMs = Math.round(a.duration ?? 0);
      const error = (a.failureMessages ?? []).map(stripAnsi).join('\n\n').trim();
      const evidence = loadEvidence(evidenceDir, cp);
      tests.push({ sprint, kind: 'API', file, group, hu, cp, title, status, durationMs, error, evidence });
    }
  }
  return tests;
}

function collectPlaywrightSpecs(suites, sprint, parentTitle, out) {
  for (const s of suites ?? []) {
    const group = [parentTitle, s.title].filter(Boolean).join(' › ');
    for (const spec of s.specs ?? []) {
      const title = spec.title ?? '';
      const cp = /(CP-\d{3})/.exec(title)?.[1] ?? '';
      const hu = /(HU-\d{2})/.exec(`${group} ${title}`)?.[1] ?? '';
      const testRun = spec.tests?.[0];
      const lastRes = testRun?.results?.[testRun.results.length - 1];
      const rawStatus = lastRes?.status ?? (spec.ok ? 'passed' : 'failed');
      const status =
        rawStatus === 'passed' || rawStatus === 'expected'
          ? 'passed'
          : rawStatus === 'skipped'
            ? 'skipped'
            : 'failed';
      const durationMs = Math.round(lastRes?.duration ?? 0);
      const errors = (lastRes?.errors ?? [])
        .map((e) => stripAnsi(e.message ?? e.stack ?? ''))
        .filter(Boolean)
        .join('\n\n');
      out.push({
        sprint,
        kind: 'E2E',
        file: s.file ?? group,
        group: group || 'E2E Playwright',
        hu,
        cp,
        title,
        status,
        durationMs,
        error: errors,
        evidence: null,
      });
    }
    if (s.suites?.length) collectPlaywrightSpecs(s.suites, sprint, group, out);
  }
}

function parsePlaywrightE2e(sprint, resultsPath) {
  const raw = JSON.parse(readFileSync(resultsPath, 'utf8'));
  const tests = [];
  collectPlaywrightSpecs(raw.suites, sprint, '', tests);
  return tests;
}

function renderSprintApiHtml(sprintLabel, tests, backLinkHref) {
  const total = tests.length;
  const passed = tests.filter((t) => t.status === 'passed').length;
  const failed = tests.filter((t) => t.status === 'failed').length;
  const passRate = total ? ((passed / total) * 100).toFixed(1) : '0.0';
  const totalSec = (tests.reduce((acc, t) => acc + t.durationMs, 0) / 1000).toFixed(1);
  const generatedAt = new Date().toLocaleString('es-EC', { hour12: false });

  const rowsHtml = tests
    .map((t) => {
      const badgeClass = t.status === 'passed' ? 'ok' : t.status === 'failed' ? 'fail' : 'skip';
      const badgeLabel = t.status === 'passed' ? 'APROBADO' : t.status === 'failed' ? 'FALLIDO' : 'OMITIDO';
      const callsHtml = (t.evidence?.calls ?? [])
        .map((c) => {
          const stClass = c.status >= 200 && c.status < 300 ? 'st-2xx' : c.status >= 400 && c.status < 500 ? 'st-4xx' : 'st-5xx';
          const reqBody = c.request?.body !== undefined ? `<div class="payload"><strong>Request:</strong><pre>${esc(JSON.stringify(c.request.body, null, 2))}</pre></div>` : '';
          const resBody = c.response?.body !== undefined ? `<div class="payload"><strong>Response:</strong><pre>${esc(JSON.stringify(c.response.body, null, 2))}</pre></div>` : '';
          return `<div class="call"><div class="call-head"><span class="method">${esc(c.method)}</span><code>${esc(c.path)}</code><span class="st ${stClass}">${esc(c.status ?? 'ERR')}</span><span class="ms">${esc(c.durationMs ?? 0)} ms</span></div>${reqBody}${resBody}</div>`;
        })
        .join('');
      const checksHtml = (t.evidence?.checks ?? [])
        .map((ch) => `<li class="${ch.passed ? 'chk-ok' : 'chk-fail'}">${ch.passed ? '✓' : '✗'} ${esc(ch.name)}${ch.detail ? ` <code>${esc(ch.detail)}</code>` : ''}</li>`)
        .join('');
      const errorHtml = t.error ? `<div class="error-box"><strong>Motivo del fallo:</strong><pre>${esc(t.error)}</pre></div>` : '';
      const detailBody =
        errorHtml || checksHtml || callsHtml
          ? `${errorHtml}${checksHtml ? `<ul class="checks">${checksHtml}</ul>` : ''}${callsHtml ? `<div class="calls"><strong>Peticiones HTTP (${t.evidence.calls.length}):</strong>${callsHtml}</div>` : ''}`
          : '<p class="muted">Sin detalle adicional capturado.</p>';

      return `
        <tr class="row" data-status="${esc(t.status)}" data-search="${esc(`${t.cp} ${t.hu} ${t.group} ${t.title} ${t.file}`.toLowerCase())}">
          <td class="col-cp"><strong>${esc(t.cp || '—')}</strong></td>
          <td class="col-hu">${esc(t.hu || '—')}</td>
          <td>
            <div class="title">${esc(t.title)}</div>
            <div class="sub">${esc(t.group)} · <span class="file">${esc(t.file)}</span></div>
            <details ${t.status === 'failed' ? 'open' : ''}>
              <summary>${t.status === 'failed' ? 'Ver motivo del fallo y peticiones' : 'Ver peticiones HTTP y checks'}</summary>
              <div class="detail">${detailBody}</div>
            </details>
          </td>
          <td class="col-ms">${esc(t.durationMs)} ms</td>
          <td class="col-st"><span class="badge ${badgeClass}">${badgeLabel}</span></td>
        </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Reporte QA API · ${esc(sprintLabel)}</title>
<style>
  :root { --bg:#f6f8fb; --card:#fff; --ink:#17202a; --muted:#64748b; --line:#e2e8f0; --ok:#15803d; --okbg:#dcfce7; --fail:#b91c1c; --failbg:#fee2e2; --skip:#92400e; --skipbg:#fef3c7; --accent:#2563eb; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--ink); line-height:1.45; }
  .wrap { max-width:1240px; margin:0 auto; padding:24px; }
  header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:12px; margin-bottom:20px; }
  h1 { margin:0; font-size:24px; }
  .meta { color:var(--muted); font-size:13px; }
  .back { display:inline-block; margin-bottom:10px; color:var(--accent); text-decoration:none; font-size:13px; font-weight:600; }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:20px; }
  .kpi { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px 16px; }
  .kpi .lbl { font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); font-weight:700; }
  .kpi .val { font-size:28px; font-weight:800; margin-top:4px; }
  .kpi.ok .val { color:var(--ok); } .kpi.fail .val { color:var(--fail); }
  .toolbar { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:14px; }
  .btn { border:1px solid var(--line); background:var(--card); color:var(--ink); padding:8px 14px; border-radius:9px; font-size:13px; font-weight:600; cursor:pointer; }
  .btn.active { background:var(--accent); color:#fff; border-color:var(--accent); }
  input[type=search] { flex:1; min-width:240px; padding:9px 12px; border:1px solid var(--line); border-radius:9px; font-size:13px; background:var(--card); }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; overflow:hidden; }
  table { width:100%; border-collapse:collapse; }
  th, td { padding:12px 14px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; font-size:13px; }
  th { background:#f8fafc; font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
  .col-cp { width:84px; white-space:nowrap; } .col-hu { width:72px; white-space:nowrap; color:var(--muted); font-weight:600; }
  .col-ms { width:88px; white-space:nowrap; color:var(--muted); text-align:right; } .col-st { width:110px; white-space:nowrap; text-align:right; }
  .title { font-weight:650; } .sub { font-size:12px; color:var(--muted); margin-top:2px; } .file { font-family:ui-monospace,monospace; font-size:11px; }
  .badge { display:inline-block; padding:4px 9px; border-radius:999px; font-size:11px; font-weight:750; }
  .badge.ok { background:var(--okbg); color:var(--ok); } .badge.fail { background:var(--failbg); color:var(--fail); } .badge.skip { background:var(--skipbg); color:var(--skip); }
  details { margin-top:8px; } summary { cursor:pointer; font-size:12px; color:var(--accent); font-weight:600; }
  .detail { margin-top:10px; padding:12px; background:#f8fafc; border:1px solid var(--line); border-radius:10px; }
  .error-box { background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:10px 12px; margin-bottom:10px; color:#7f1d1d; }
  .error-box pre { margin:6px 0 0; white-space:pre-wrap; word-break:break-word; font-size:12px; }
  .checks { margin:0 0 10px; padding-left:18px; font-size:12px; } .chk-ok { color:var(--ok); } .chk-fail { color:var(--fail); }
  .call { background:#fff; border:1px solid var(--line); border-radius:8px; padding:8px 10px; margin-top:8px; }
  .call-head { display:flex; flex-wrap:wrap; align-items:center; gap:8px; font-size:12px; }
  .method { font-weight:800; font-size:11px; padding:2px 6px; border-radius:5px; background:#e0e7ff; color:#1e40af; }
  .st { font-weight:700; font-size:11px; padding:2px 6px; border-radius:5px; }
  .st-2xx { background:var(--okbg); color:var(--ok); } .st-4xx { background:#fef3c7; color:#92400e; } .st-5xx { background:var(--failbg); color:var(--fail); }
  .ms { color:var(--muted); margin-left:auto; }
  .payload { margin-top:6px; font-size:11px; }
  .payload pre { margin:4px 0 0; max-height:220px; overflow:auto; background:#0f172a; color:#e2e8f0; padding:8px; border-radius:6px; font-size:11px; }
  .muted { color:var(--muted); margin:0; font-size:12px; } .hidden { display:none; }
</style>
</head>
<body>
<div class="wrap">
  <a class="back" href="${esc(backLinkHref)}">← Volver al Tablero General del Proyecto</a>
  <header>
    <div>
      <h1>Reporte QA Integración API · ${esc(sprintLabel)}</h1>
      <div class="meta">Generado: ${esc(generatedAt)}</div>
    </div>
  </header>
  <section class="kpis">
    <div class="kpi"><div class="lbl">Total casos</div><div class="val">${total}</div></div>
    <div class="kpi ok"><div class="lbl">Aprobados</div><div class="val">${passed}</div></div>
    <div class="kpi fail"><div class="lbl">Fallidos</div><div class="val">${failed}</div></div>
    <div class="kpi"><div class="lbl">Éxito</div><div class="val">${passRate}%</div></div>
    <div class="kpi"><div class="lbl">Duración</div><div class="val">${totalSec}s</div></div>
  </section>
  <div class="toolbar">
    <button class="btn active" data-filter="all">Todos (${total})</button>
    <button class="btn" data-filter="failed">Solo fallidos (${failed})</button>
    <button class="btn" data-filter="passed">Solo aprobados (${passed})</button>
    <input id="q" type="search" placeholder="Buscar por CP, HU, nombre o archivo…" />
  </div>
  <div class="card">
    <table>
      <thead><tr><th>CP</th><th>HU</th><th>Caso de prueba</th><th style="text-align:right">Tiempo</th><th style="text-align:right">Estado</th></tr></thead>
      <tbody id="rows">${rowsHtml}</tbody>
    </table>
  </div>
</div>
<script>
  let activeFilter = 'all';
  const rows = Array.from(document.querySelectorAll('#rows tr.row'));
  const q = document.getElementById('q');
  function apply() {
    const term = q.value.trim().toLowerCase();
    for (const r of rows) {
      const okFilter = activeFilter === 'all' || r.dataset.status === activeFilter;
      const okSearch = !term || r.dataset.search.includes(term);
      r.classList.toggle('hidden', !(okFilter && okSearch));
    }
  }
  for (const b of document.querySelectorAll('.btn[data-filter]')) {
    b.addEventListener('click', () => {
      document.querySelectorAll('.btn[data-filter]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      activeFilter = b.dataset.filter;
      apply();
    });
  }
  q.addEventListener('input', apply);
</script>
</body>
</html>`;
}

function renderGeneralDashboardHtml(suites, allTests) {
  const total = allTests.length;
  const passed = allTests.filter((t) => t.status === 'passed').length;
  const failed = allTests.filter((t) => t.status === 'failed').length;
  const passRate = total ? ((passed / total) * 100).toFixed(1) : '0.0';
  const totalSec = (allTests.reduce((acc, t) => acc + t.durationMs, 0) / 1000).toFixed(1);
  const generatedAt = new Date().toLocaleString('es-EC', { hour12: false });

  const suiteCards = suites
    .map((s) => {
      const pct = s.total ? ((s.passed / s.total) * 100).toFixed(1) : '0.0';
      const stClass = s.failed === 0 ? 'ok' : 'fail';
      return `
        <div class="suite-card">
          <div class="suite-head">
            <div>
              <div class="suite-title">${esc(s.label)}</div>
              <div class="suite-sub">${esc(s.kindLabel)} · ${s.durationSec}s</div>
            </div>
            <span class="badge ${stClass}">${s.failed === 0 ? 'TODO OK' : `${s.failed} FALLOS`}</span>
          </div>
          <div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div>
          <div class="suite-stats">
            <span><strong>${s.passed}</strong> / ${s.total} aprobados (${pct}%)</span>
            ${s.linkHref ? `<a class="link" href="${esc(s.linkHref)}">Abrir reporte detallado →</a>` : ''}
          </div>
        </div>`;
    })
    .join('');

  const failedTests = allTests.filter((t) => t.status === 'failed');
  const failedRows = failedTests.length
    ? failedTests
        .map(
          (t) => `
      <tr class="frow" data-sprint="${esc(t.sprint)}" data-search="${esc(`${t.sprint} ${t.kind} ${t.cp} ${t.hu} ${t.title} ${t.error}`.toLowerCase())}">
        <td style="white-space:nowrap"><strong>${esc(t.sprint.toUpperCase())}</strong><div class="sub">${esc(t.kind)}</div></td>
        <td style="white-space:nowrap"><strong>${esc(t.cp || '—')}</strong><div class="sub">${esc(t.hu || '—')}</div></td>
        <td>
          <div class="title">${esc(t.title)}</div>
          <div class="err-line">${esc(firstErrorLine(t.error))}</div>
          ${t.error ? `<details><summary>Ver traza completa</summary><pre class="trace">${esc(t.error)}</pre></details>` : ''}
        </td>
      </tr>`,
        )
        .join('')
    : `<tr><td colspan="3" style="text-align:center;color:#15803d;font-weight:700;padding:24px">✅ ¡No hay fallos activos en ninguna suite del proyecto!</td></tr>`;

  const sprintButtons = [...new Set(suites.map((s) => s.sprint))]
    .map((sp) => `<button class="btn" data-sprint="${esc(sp)}">${esc(sp.toUpperCase())}</button>`)
    .join('');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Estado General QA · VetManage</title>
<style>
  :root { --bg:#f6f8fb; --card:#fff; --ink:#17202a; --muted:#64748b; --line:#e2e8f0; --ok:#15803d; --okbg:#dcfce7; --fail:#b91c1c; --failbg:#fee2e2; --accent:#2563eb; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--ink); line-height:1.45; }
  .wrap { max-width:1240px; margin:0 auto; padding:24px; }
  h1 { margin:0; font-size:26px; } h2 { margin:28px 0 12px; font-size:18px; }
  .meta { color:var(--muted); font-size:13px; margin-top:4px; }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(170px,1fr)); gap:12px; margin:20px 0; }
  .kpi { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:16px; }
  .kpi .lbl { font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); font-weight:700; }
  .kpi .val { font-size:30px; font-weight:800; margin-top:4px; }
  .kpi.ok .val { color:var(--ok); } .kpi.fail .val { color:var(--fail); }
  .suites { display:grid; grid-template-columns:repeat(auto-fit,minmax(320px,1fr)); gap:14px; }
  .suite-card { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:16px 18px; }
  .suite-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
  .suite-title { font-size:16px; font-weight:750; } .suite-sub { font-size:12px; color:var(--muted); margin-top:2px; }
  .bar { height:9px; background:#fee2e2; border-radius:999px; overflow:hidden; margin:14px 0 10px; }
  .bar-fill { height:100%; background:#16a34a; }
  .suite-stats { display:flex; justify-content:space-between; align-items:center; gap:10px; font-size:13px; }
  .link { color:var(--accent); font-weight:650; text-decoration:none; } .link:hover { text-decoration:underline; }
  .badge { display:inline-block; padding:4px 10px; border-radius:999px; font-size:11px; font-weight:750; white-space:nowrap; }
  .badge.ok { background:var(--okbg); color:var(--ok); } .badge.fail { background:var(--failbg); color:var(--fail); }
  .toolbar { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:12px; }
  .btn { border:1px solid var(--line); background:var(--card); color:var(--ink); padding:7px 13px; border-radius:9px; font-size:12px; font-weight:650; cursor:pointer; }
  .btn.active { background:var(--accent); color:#fff; border-color:var(--accent); }
  input[type=search] { flex:1; min-width:220px; padding:8px 12px; border:1px solid var(--line); border-radius:9px; font-size:13px; background:var(--card); }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; overflow:hidden; }
  table { width:100%; border-collapse:collapse; }
  th, td { padding:12px 14px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; font-size:13px; }
  th { background:#f8fafc; font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
  .title { font-weight:650; } .sub { font-size:11px; color:var(--muted); margin-top:2px; }
  .err-line { margin-top:4px; color:#991b1b; font-family:ui-monospace,monospace; font-size:12px; }
  details { margin-top:6px; } summary { cursor:pointer; font-size:12px; color:var(--accent); font-weight:600; }
  .trace { margin:6px 0 0; padding:10px; background:#fef2f2; border:1px solid #fecaca; border-radius:8px; color:#7f1d1d; font-size:11px; white-space:pre-wrap; word-break:break-word; }
  .hidden { display:none; }
</style>
</head>
<body>
<div class="wrap">
  <h1>📊 Estado General del Proyecto · QA Staging</h1>
  <div class="meta">Generado: ${esc(generatedAt)} · Consolidado automático de todos los sprints ejecutados</div>

  <section class="kpis">
    <div class="kpi"><div class="lbl">Total pruebas</div><div class="val">${total}</div></div>
    <div class="kpi ok"><div class="lbl">Aprobadas</div><div class="val">${passed}</div></div>
    <div class="kpi fail"><div class="lbl">Fallidas</div><div class="val">${failed}</div></div>
    <div class="kpi"><div class="lbl">Salud global</div><div class="val">${passRate}%</div></div>
    <div class="kpi"><div class="lbl">Tiempo total</div><div class="val">${totalSec}s</div></div>
  </section>

  <h2>Resumen por Sprint y Suite</h2>
  <section class="suites">${suiteCards}</section>

  <h2>Fallos activos en todo el proyecto (${failed})</h2>
  <div class="toolbar">
    <button class="btn active" data-sprint="all">Todos</button>
    ${sprintButtons}
    <input id="q" type="search" placeholder="Filtrar fallos por CP, HU o motivo…" />
  </div>
  <div class="card">
    <table>
      <thead><tr><th style="width:110px">Sprint</th><th style="width:95px">CP / HU</th><th>Caso fallido y motivo</th></tr></thead>
      <tbody id="frows">${failedRows}</tbody>
    </table>
  </div>
</div>
<script>
  let activeSprint = 'all';
  const rows = Array.from(document.querySelectorAll('#frows tr.frow'));
  const q = document.getElementById('q');
  function apply() {
    const term = q.value.trim().toLowerCase();
    for (const r of rows) {
      const okSp = activeSprint === 'all' || r.dataset.sprint === activeSprint;
      const okQ = !term || r.dataset.search.includes(term);
      r.classList.toggle('hidden', !(okSp && okQ));
    }
  }
  for (const b of document.querySelectorAll('.btn[data-sprint]')) {
    b.addEventListener('click', () => {
      document.querySelectorAll('.btn[data-sprint]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      activeSprint = b.dataset.sprint;
      apply();
    });
  }
  q.addEventListener('input', apply);
</script>
</body>
</html>`;
}

// ─── Descubrimiento automático de todos los sprints ───
const sprintDirs = readdirSync(qaDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^sprint-\d+$/.test(d.name))
  .map((d) => d.name)
  .sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]));

const suites = [];
const allTests = [];

for (const sprint of sprintDirs) {
  const sprintLabel = `Sprint ${sprint.split('-')[1]}`;

  // 1. Suite API (Vitest)
  const apiResults = join(qaDir, sprint, 'reports', 'api', 'results.json');
  if (existsSync(apiResults)) {
    const tests = parseVitestApi(sprint, apiResults);
    const outHtml = join(qaDir, sprint, 'reports', 'api', 'reporte.html');
    writeFileSync(outHtml, renderSprintApiHtml(sprintLabel, tests, '../../../staging/reports/reporte-general.html'), 'utf8');
    const passed = tests.filter((t) => t.status === 'passed').length;
    const failed = tests.filter((t) => t.status === 'failed').length;
    const durationSec = (tests.reduce((acc, t) => acc + t.durationMs, 0) / 1000).toFixed(1);
    suites.push({
      sprint,
      label: `${sprintLabel} · Integración API`,
      kindLabel: 'Vitest API',
      total: tests.length,
      passed,
      failed,
      durationSec,
      linkHref: `../../${sprint}/reports/api/reporte.html`,
    });
    allTests.push(...tests);
    console.log(`[report] ${sprintLabel} API → ${outHtml} (${passed}/${tests.length} aprobados, ${failed} fallidos)`);
  }

  // 2. Suite E2E / Interfaz (Playwright)
  const e2eResults = join(qaDir, sprint, 'reports', 'e2e', 'playwright-results.json');
  if (existsSync(e2eResults)) {
    const tests = parsePlaywrightE2e(sprint, e2eResults);
    const passed = tests.filter((t) => t.status === 'passed').length;
    const failed = tests.filter((t) => t.status === 'failed').length;
    const durationSec = (tests.reduce((acc, t) => acc + t.durationMs, 0) / 1000).toFixed(1);
    const pwHtml = join(qaDir, sprint, 'reports', 'playwright-html', 'index.html');
    suites.push({
      sprint,
      label: `${sprintLabel} · E2E / Interfaz`,
      kindLabel: 'Playwright UI',
      total: tests.length,
      passed,
      failed,
      durationSec,
      linkHref: existsSync(pwHtml) ? `../../${sprint}/reports/playwright-html/index.html` : '',
    });
    allTests.push(...tests);
    console.log(`[report] ${sprintLabel} E2E → (${passed}/${tests.length} aprobados, ${failed} fallidos)`);
  }
}

if (suites.length === 0) {
  console.log('[report] No se encontraron results.json ni playwright-results.json en qa/sprint-*/reports.');
  process.exit(0);
}

mkdirSync(generalOutDir, { recursive: true });
writeFileSync(generalHtmlPath, renderGeneralDashboardHtml(suites, allTests), 'utf8');
console.log(`[report] Tablero general generado: ${generalHtmlPath}`);

// ─── Resumen consolidado en GitHub Actions (GITHUB_STEP_SUMMARY) ───
const summaryPath = process.env.GITHUB_STEP_SUMMARY;
if (summaryPath) {
  const total = allTests.length;
  const passed = allTests.filter((t) => t.status === 'passed').length;
  const failed = allTests.filter((t) => t.status === 'failed').length;
  const passRate = total ? ((passed / total) * 100).toFixed(1) : '0.0';

  const lines = [
    `## 📊 Estado General QA · VetManage (${passRate}% aprobado)`,
    '',
    '| Suite | Total | ✅ Aprobados | ❌ Fallidos | Éxito |',
    '|---|---:|---:|---:|---:|',
    ...suites.map((s) => {
      const pct = s.total ? ((s.passed / s.total) * 100).toFixed(1) : '0.0';
      return `| **${s.label}** | ${s.total} | ${s.passed} | ${s.failed} | ${pct}% |`;
    }),
    `| **TOTAL PROYECTO** | **${total}** | **${passed}** | **${failed}** | **${passRate}%** |`,
    '',
  ];

  const failedTests = allTests.filter((t) => t.status === 'failed');
  if (failedTests.length > 0) {
    lines.push(`### ❌ Fallos activos (${failedTests.length})`, '', '| Sprint | Tipo | CP | Caso | Motivo |', '|---|---|---|---|---|');
    for (const f of failedTests) {
      const reason = firstErrorLine(f.error).replace(/\|/g, '\\|').slice(0, 140);
      lines.push(`| ${f.sprint.toUpperCase()} | ${f.kind} | **${f.cp || '—'}** | ${f.title.replace(/\|/g, '\\|')} | \`${reason}\` |`);
    }
    lines.push('');
  } else {
    lines.push('✅ **Todas las pruebas del proyecto aprobaron.**', '');
  }

  lines.push('> 💡 Para ver el detalle visual interactivo, descarga `qa-reportes-staging` y abre **`staging/reports/reporte-general.html`** en tu navegador.', '');
  appendFileSync(summaryPath, lines.join('\n'), 'utf8');
  console.log('[report] Resumen general publicado en GITHUB_STEP_SUMMARY.');
}
