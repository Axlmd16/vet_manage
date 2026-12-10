import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const toolDir = dirname(fileURLToPath(import.meta.url));
const reportsApi = resolve(toolDir, '../reports/api');
const dataDir = join(reportsApi, 'evidencias', 'data');
const outDir = join(reportsApi, 'evidencias');
const htmlDir = join(outDir, 'html');
const resultsPath = join(reportsApi, 'results.json');
const playwrightLibs = '/tmp/opencode/playwright-libs/root/usr/lib/x86_64-linux-gnu';

if (existsSync(playwrightLibs)) {
  process.env.LD_LIBRARY_PATH = [playwrightLibs, process.env.LD_LIBRARY_PATH].filter(Boolean).join(':');
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function renderBody(value) {
  if (value === undefined || value === null || value === '') return '<p class="empty">Sin body</p>';
  return `<pre>${escapeHtml(JSON.stringify(value, null, 2))}</pre>`;
}

function statusMeta(status) {
  if (status === 'passed') return { className: 'passed', label: 'PASÓ' };
  if (status === 'failed') return { className: 'failed', label: 'FALLÓ' };
  return { className: 'unknown', label: 'SIN ESTADO' };
}

function renderPage(item) {
  const meta = statusMeta(item.status);
  const calls = item.calls ?? [];
  const checks = item.checks ?? [];
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>${escapeHtml(item.cp)} · Evidencia API</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; padding: 32px; background: #eef2f7; color: #172033; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
main { width: 1320px; max-width: 100%; margin: 0 auto; background: #fff; border: 1px solid #d8e0eb; border-radius: 18px; overflow: hidden; box-shadow: 0 18px 45px rgba(24, 39, 75, .12); }
header { display: flex; justify-content: space-between; gap: 24px; padding: 28px 32px; background: #101827; color: #fff; }
.eyebrow { margin: 0 0 8px; color: #9fb0c7; font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
h1 { margin: 0; font-size: 34px; line-height: 1.1; }
.test-name { margin: 8px 0 0; max-width: 900px; color: #dbe5f2; font-size: 15px; line-height: 1.45; }
.badge { align-self: flex-start; flex: none; padding: 9px 14px; border-radius: 999px; font-size: 13px; font-weight: 800; letter-spacing: .08em; }
.badge.passed { background: #dcfce7; color: #166534; }
.badge.failed { background: #fee2e2; color: #991b1b; }
.badge.unknown { background: #e2e8f0; color: #334155; }
.meta { display: flex; flex-wrap: wrap; gap: 10px; padding: 16px 32px; border-bottom: 1px solid #e2e8f0; background: #f8fafc; color: #475569; font-size: 13px; }
.meta span { padding: 6px 10px; border: 1px solid #dbe3ee; border-radius: 999px; background: #fff; }
.failures { margin: 24px 32px 0; padding: 16px 18px; border: 1px solid #fecaca; border-radius: 12px; background: #fff1f2; color: #7f1d1d; }
.failures h2 { margin: 0 0 8px; font-size: 14px; text-transform: uppercase; letter-spacing: .08em; }
.failures pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: 12px; line-height: 1.45; }
.calls { display: grid; gap: 16px; padding: 24px 32px 32px; }
.call { border: 1px solid #dbe3ee; border-radius: 14px; overflow: hidden; }
.call-head { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; padding: 12px 16px; background: #f8fafc; border-bottom: 1px solid #dbe3ee; }
.method { padding: 5px 9px; border-radius: 7px; background: #1d4ed8; color: #fff; font-size: 12px; font-weight: 800; }
.path { flex: 1; min-width: 260px; color: #1e293b; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13px; word-break: break-word; }
.code { padding: 5px 9px; border-radius: 7px; font-size: 12px; font-weight: 800; }
.code.ok { background: #dcfce7; color: #166534; }
.code.bad { background: #fee2e2; color: #991b1b; }
.code.neutral { background: #e2e8f0; color: #334155; }
.duration { color: #64748b; font-size: 12px; }
.io { display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: #dbe3ee; }
.io section { min-width: 0; padding: 14px 16px; background: #fff; }
.io h3 { margin: 0 0 8px; color: #64748b; font-size: 11px; letter-spacing: .12em; text-transform: uppercase; }
pre { margin: 0; max-height: 300px; overflow: hidden; white-space: pre-wrap; word-break: break-word; color: #0f172a; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 1.45; }
.empty { margin: 0; color: #94a3b8; font-size: 12px; font-style: italic; }
.error { margin: 0; padding: 12px 16px; background: #fff1f2; color: #991b1b; font-size: 12px; }
footer { padding: 14px 32px 22px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 12px; }
</style>
</head>
<body>
<main>
<header>
  <div>
    <p class="eyebrow">Evidencia de ejecución API</p>
    <h1>${escapeHtml(item.cp)}</h1>
    <p class="test-name">${escapeHtml(item.testName)}</p>
  </div>
  <span class="badge ${meta.className}">${meta.label}</span>
</header>
<div class="meta">
  <span>${calls.length} llamadas HTTP</span>
  <span>${checks.length} comprobaciones</span>
  ${item.duration ? `<span>Duración: ${Math.round(item.duration)} ms</span>` : ''}
  <span>Generado: ${escapeHtml(item.generatedAt)}</span>
</div>
${item.failureMessages?.length ? `<section class="failures"><h2>Fallo</h2><pre>${escapeHtml(item.failureMessages.join('\n\n'))}</pre></section>` : ''}
${checks.length ? `<section class="checks"><h2>Comprobaciones de la regla</h2>${checks.map((check) => `<article class="check ${check.passed ? 'ok' : 'bad'}"><span class="check-mark">${check.passed ? '✓' : '!'}</span><div><strong>${escapeHtml(check.name)}</strong>${check.detail ? `<p>${escapeHtml(check.detail)}</p>` : ''}</div></article>`).join('\n')}</section>` : ''}
<section class="calls">
${calls.length ? calls.map((call) => {
  const statusText = call.status === null ? 'ERROR' : String(call.status);
  const statusClass = call.status === null ? 'neutral' : call.status >= 200 && call.status < 400 ? 'ok' : 'bad';
  return `<article class="call">
  <div class="call-head">
    <span class="method">${escapeHtml(call.method)}</span>
    <span class="path">${escapeHtml(call.path)}</span>
    <span class="code ${statusClass}">${escapeHtml(statusText)}</span>
    <span class="duration">${Math.round(call.durationMs ?? 0)} ms</span>
  </div>
  <div class="io">
    <section><h3>Request</h3>${renderBody(call.request?.body)}</section>
    <section><h3>Response</h3>${renderBody(call.response?.body)}</section>
  </div>
  ${call.error ? `<p class="error">${escapeHtml(call.error)}</p>` : ''}
</article>`;
}).join('\n') : '<p class="empty">No se registraron llamadas HTTP para este caso.</p>'}
</section>
<footer>Fuente: Vitest API QA · ${escapeHtml(item.testName)}</footer>
</main>
</body>
</html>`;
}

function renderIndex(items) {
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Evidencias API Sprint 2</title>
<style>
body { margin: 0; padding: 32px; background: #eef2f7; color: #172033; font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
main { max-width: 1200px; margin: 0 auto; padding: 28px 32px; border: 1px solid #d8e0eb; border-radius: 18px; background: #fff; box-shadow: 0 18px 45px rgba(24, 39, 75, .12); }
h1 { margin: 0 0 8px; }
p { margin: 0 0 24px; color: #64748b; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; }
th { color: #64748b; font-size: 11px; letter-spacing: .1em; text-transform: uppercase; }
.pass { color: #166534; font-weight: 700; }
.fail { color: #991b1b; font-weight: 700; }
a { color: #1d4ed8; }
</style>
</head>
<body>
<main>
<h1>Evidencias API Sprint 2</h1>
<p>${items.length} capturas generadas desde la suite de integración API.</p>
<table>
<thead><tr><th>CP</th><th>Estado</th><th>Evidencia</th></tr></thead>
<tbody>
${items.map((item) => `<tr><td>${escapeHtml(item.cp)}</td><td class="${item.status === 'passed' ? 'pass' : item.status === 'failed' ? 'fail' : ''}">${escapeHtml(statusMeta(item.status).label)}</td><td><a href="./${escapeHtml(item.cp)}.png">PNG</a> · <a href="./html/${escapeHtml(item.cp)}.html">HTML</a></td></tr>`).join('\n')}
</tbody>
</table>
</main>
</body>
</html>`;
}

if (!existsSync(dataDir)) {
  console.error(`No existen datos de evidencia: ${dataDir}`);
  process.exit(1);
}

const resultMap = new Map();
if (existsSync(resultsPath)) {
  const run = readJson(resultsPath);
  for (const suite of run.testResults ?? []) {
    for (const assertion of suite.assertionResults ?? []) {
      const cp = /(CP-\d{3}(?:\.\d+)?)/.exec(assertion.fullName ?? assertion.title ?? '')?.[1];
      if (cp) {
        resultMap.set(cp, {
          status: assertion.status,
          duration: assertion.duration,
          failureMessages: assertion.failureMessages ?? [],
        });
      }
    }
  }
}

const items = readdirSync(dataDir)
  .filter((name) => /^CP-\d{3}(?:\.\d+)?\.json$/.test(name))
  .map((name) => {
    const data = readJson(join(dataDir, name));
    const result = resultMap.get(data.cp) ?? {};
    return {
      cp: data.cp,
      testName: data.testName,
      generatedAt: data.generatedAt,
      calls: data.calls ?? [],
      status: result.status,
      duration: result.duration,
      failureMessages: result.failureMessages ?? [],
    };
  })
  .sort((a, b) => a.cp.localeCompare(b.cp, undefined, { numeric: true }));

if (!items.length) {
  console.error(`No se encontraron archivos CP-*.json en ${dataDir}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
rmSync(htmlDir, { recursive: true, force: true });
mkdirSync(htmlDir, { recursive: true });
for (const name of readdirSync(outDir)) {
  if (name.endsWith('.png') || name === 'index.html') rmSync(join(outDir, name), { force: true });
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
for (const item of items) {
  const html = renderPage(item);
  writeFileSync(join(htmlDir, `${item.cp}.html`), html);
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: join(outDir, `${item.cp}.png`), fullPage: true });
}
await browser.close();

writeFileSync(join(outDir, 'index.html'), renderIndex(items));
console.log(`Evidencias API generadas: ${items.length} PNG en ${outDir}`);
