#!/usr/bin/env node
// Genera un reporte HTML legible (reporte.html) y un resumen en Markdown para GitHub Actions
// (GITHUB_STEP_SUMMARY) a partir de qa/sprint-3/reports/api/results.json y evidencias/data/*.json.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const reportDir = process.argv[2]
  ? resolve(process.argv[2])
  : resolve(scriptDir, '../reports/api');

const resultsPath = join(reportDir, 'results.json');
const evidenceDir = join(reportDir, 'evidencias', 'data');
const outHtmlPath = join(reportDir, 'reporte.html');

if (!existsSync(resultsPath)) {
  console.log(`[report] No se encontró ${resultsPath}; se omite la generación del reporte.`);
  process.exit(0);
}

const raw = JSON.parse(readFileSync(resultsPath, 'utf8'));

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

function loadEvidence(cp) {
  if (!cp) return null;
  const p = join(evidenceDir, `${cp}.json`);
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}

const tests = [];
for (const suite of raw.testResults ?? []) {
  const file = String(suite.name ?? '').split('/').pop();
  for (const a of suite.assertionResults ?? []) {
    const title = a.title ?? a.fullName ?? '';
    const cp = /(CP-\d{3})/.exec(title)?.[1] ?? '';
    const group = (a.ancestorTitles ?? []).join(' › ') || file;
    const hu = /(HU-\d{2})/.exec(group)?.[1] ?? '';
    const status = a.status; // passed | failed | pending | skipped
    const durationMs = Math.round(a.duration ?? 0);
    const error = (a.failureMessages ?? []).map(stripAnsi).join('\n\n').trim();
    const evidence = loadEvidence(cp);
    tests.push({ file, group, hu, cp, title, status, durationMs, error, evidence });
  }
}

const total = tests.length;
const passed = tests.filter((t) => t.status === 'passed').length;
const failed = tests.filter((t) => t.status === 'failed').length;
const skipped = total - passed - failed;
const passRate = total ? ((passed / total) * 100).toFixed(1) : '0.0';
const totalSec = (
  tests.reduce((acc, t) => acc + t.durationMs, 0) / 1000
).toFixed(1);
const generatedAt = new Date().toLocaleString('es-EC', { hour12: false });

const rowsHtml = tests
  .map((t, idx) => {
    const badgeClass =
      t.status === 'passed' ? 'ok' : t.status === 'failed' ? 'fail' : 'skip';
    const badgeLabel =
      t.status === 'passed' ? 'APROBADO' : t.status === 'failed' ? 'FALLIDO' : 'OMITIDO';

    const callsHtml = (t.evidence?.calls ?? [])
      .map((c) => {
        const stClass =
          c.status >= 200 && c.status < 300
            ? 'st-2xx'
            : c.status >= 400 && c.status < 500
              ? 'st-4xx'
              : 'st-5xx';
        const reqBody =
          c.request?.body !== undefined
            ? `<div class="payload"><strong>Request:</strong><pre>${esc(JSON.stringify(c.request.body, null, 2))}</pre></div>`
            : '';
        const resBody =
          c.response?.body !== undefined
            ? `<div class="payload"><strong>Response:</strong><pre>${esc(JSON.stringify(c.response.body, null, 2))}</pre></div>`
            : '';
        return `
          <div class="call">
            <div class="call-head">
              <span class="method">${esc(c.method)}</span>
              <code>${esc(c.path)}</code>
              <span class="st ${stClass}">${esc(c.status ?? 'ERR')}</span>
              <span class="ms">${esc(c.durationMs ?? 0)} ms</span>
            </div>
            ${reqBody}${resBody}
          </div>`;
      })
      .join('');

    const checksHtml = (t.evidence?.checks ?? [])
      .map(
        (ch) =>
          `<li class="${ch.passed ? 'chk-ok' : 'chk-fail'}">${ch.passed ? '✓' : '✗'} ${esc(ch.name)}${
            ch.detail ? ` <code>${esc(ch.detail)}</code>` : ''
          }</li>`,
      )
      .join('');

    const errorHtml = t.error
      ? `<div class="error-box"><strong>Motivo del fallo:</strong><pre>${esc(t.error)}</pre></div>`
      : '';

    const detailBody =
      errorHtml || checksHtml || callsHtml
        ? `${errorHtml}${checksHtml ? `<ul class="checks">${checksHtml}</ul>` : ''}${
            callsHtml ? `<div class="calls"><strong>Peticiones HTTP (${t.evidence.calls.length}):</strong>${callsHtml}</div>` : ''
          }`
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

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Reporte QA API · Sprint 3</title>
<style>
  :root { --bg:#f6f8fb; --card:#fff; --ink:#17202a; --muted:#64748b; --line:#e2e8f0; --ok:#15803d; --okbg:#dcfce7; --fail:#b91c1c; --failbg:#fee2e2; --skip:#92400e; --skipbg:#fef3c7; --accent:#2563eb; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--ink); line-height:1.45; }
  .wrap { max-width:1240px; margin:0 auto; padding:24px; }
  header { display:flex; flex-wrap:wrap; justify-content:space-between; align-items:flex-end; gap:12px; margin-bottom:20px; }
  h1 { margin:0; font-size:24px; }
  .meta { color:var(--muted); font-size:13px; }
  .kpis { display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); gap:12px; margin-bottom:20px; }
  .kpi { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px 16px; }
  .kpi .lbl { font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); font-weight:700; }
  .kpi .val { font-size:28px; font-weight:800; margin-top:4px; }
  .kpi.ok .val { color:var(--ok); }
  .kpi.fail .val { color:var(--fail); }
  .toolbar { display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-bottom:14px; }
  .btn { border:1px solid var(--line); background:var(--card); color:var(--ink); padding:8px 14px; border-radius:9px; font-size:13px; font-weight:600; cursor:pointer; }
  .btn.active { background:var(--accent); color:#fff; border-color:var(--accent); }
  input[type=search] { flex:1; min-width:240px; padding:9px 12px; border:1px solid var(--line); border-radius:9px; font-size:13px; background:var(--card); }
  .card { background:var(--card); border:1px solid var(--line); border-radius:14px; overflow:hidden; }
  table { width:100%; border-collapse:collapse; }
  th, td { padding:12px 14px; border-bottom:1px solid var(--line); text-align:left; vertical-align:top; font-size:13px; }
  th { background:#f8fafc; font-size:11px; text-transform:uppercase; letter-spacing:.06em; color:var(--muted); }
  .col-cp { width:84px; white-space:nowrap; }
  .col-hu { width:72px; white-space:nowrap; color:var(--muted); font-weight:600; }
  .col-ms { width:88px; white-space:nowrap; color:var(--muted); text-align:right; }
  .col-st { width:110px; white-space:nowrap; text-align:right; }
  .title { font-weight:650; }
  .sub { font-size:12px; color:var(--muted); margin-top:2px; }
  .file { font-family:ui-monospace,monospace; font-size:11px; }
  .badge { display:inline-block; padding:4px 9px; border-radius:999px; font-size:11px; font-weight:750; }
  .badge.ok { background:var(--okbg); color:var(--ok); }
  .badge.fail { background:var(--failbg); color:var(--fail); }
  .badge.skip { background:var(--skipbg); color:var(--skip); }
  details { margin-top:8px; }
  summary { cursor:pointer; font-size:12px; color:var(--accent); font-weight:600; }
  .detail { margin-top:10px; padding:12px; background:#f8fafc; border:1px solid var(--line); border-radius:10px; }
  .error-box { background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:10px 12px; margin-bottom:10px; color:#7f1d1d; }
  .error-box pre { margin:6px 0 0; white-space:pre-wrap; word-break:break-word; font-size:12px; }
  .checks { margin:0 0 10px; padding-left:18px; font-size:12px; }
  .chk-ok { color:var(--ok); } .chk-fail { color:var(--fail); }
  .call { background:#fff; border:1px solid var(--line); border-radius:8px; padding:8px 10px; margin-top:8px; }
  .call-head { display:flex; flex-wrap:wrap; align-items:center; gap:8px; font-size:12px; }
  .method { font-weight:800; font-size:11px; padding:2px 6px; border-radius:5px; background:#e0e7ff; color:#1e40af; }
  .st { font-weight:700; font-size:11px; padding:2px 6px; border-radius:5px; }
  .st-2xx { background:var(--okbg); color:var(--ok); }
  .st-4xx { background:#fef3c7; color:#92400e; }
  .st-5xx { background:var(--failbg); color:var(--fail); }
  .ms { color:var(--muted); margin-left:auto; }
  .payload { margin-top:6px; font-size:11px; }
  .payload pre { margin:4px 0 0; max-height:220px; overflow:auto; background:#0f172a; color:#e2e8f0; padding:8px; border-radius:6px; font-size:11px; }
  .muted { color:var(--muted); margin:0; font-size:12px; }
  .hidden { display:none; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <div>
      <h1>Reporte QA Integración API · Sprint 3</h1>
      <div class="meta">Generado: ${esc(generatedAt)} · Fuente: results.json</div>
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
      <thead>
        <tr><th>CP</th><th>HU</th><th>Caso de prueba</th><th style="text-align:right">Tiempo</th><th style="text-align:right">Estado</th></tr>
      </thead>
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

writeFileSync(outHtmlPath, html, 'utf8');
console.log(`[report] Reporte HTML generado: ${outHtmlPath} (${passed}/${total} aprobados, ${failed} fallidos)`);

// Resumen directo en GitHub Actions (sin tener que descargar ZIPs)
const summaryPath = process.env.GITHUB_STEP_SUMMARY;
if (summaryPath) {
  const failedTests = tests.filter((t) => t.status === 'failed');
  const lines = [
    `## 📊 QA Integración API · Sprint 3`,
    '',
    `| Total | ✅ Aprobados | ❌ Fallidos | ⏭️ Omitidos | Éxito |`,
    `| :---: | :---: | :---: | :---: | :---: |`,
    `| **${total}** | **${passed}** | **${failed}** | ${skipped} | **${passRate}%** |`,
    '',
  ];
  if (failedTests.length > 0) {
    lines.push('### ❌ Casos fallidos', '', '| CP | HU | Caso | Motivo |', '|---|---|---|---|');
    for (const f of failedTests) {
      const firstLine = (f.error.split('\n').find((l) => l.trim()) ?? 'Error').replace(/\|/g, '\\|').slice(0, 160);
      lines.push(`| **${f.cp || '—'}** | ${f.hu || '—'} | ${f.title.replace(/\|/g, '\\|')} | \`${firstLine}\` |`);
    }
    lines.push('');
  } else {
    lines.push('✅ **Todos los casos API del Sprint 3 aprobaron.**', '');
  }
  lines.push(
    '<details><summary>Ver listado completo (' + total + ' casos)</summary>',
    '',
    '| Estado | CP | HU | Caso | Tiempo |',
    '|:---:|---|---|---|---:|',
    ...tests.map(
      (t) =>
        `| ${t.status === 'passed' ? '✅' : t.status === 'failed' ? '❌' : '⏭️'} | ${t.cp || '—'} | ${t.hu || '—'} | ${t.title.replace(/\|/g, '\\|')} | ${t.durationMs} ms |`,
    ),
    '',
    '</details>',
    '',
  );
  appendFileSync(summaryPath, lines.join('\n'), 'utf8');
  console.log('[report] Resumen publicado en GITHUB_STEP_SUMMARY.');
}
