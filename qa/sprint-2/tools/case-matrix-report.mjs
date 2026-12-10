import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const toolDir = dirname(fileURLToPath(import.meta.url));
const mdPath = resolve(toolDir, '../casos-de-prueba.md');
const outDir = resolve(toolDir, '../reports');
const jsonPath = resolve(outDir, 'matriz-casos-sprint2.json');
const csvPath = resolve(outDir, 'matriz-casos-sprint2.csv');

const md = readFileSync(mdPath, 'utf8');
const blocks = md.split(/^### /m).slice(1);
const cases = [];
for (const block of blocks) {
  const head = block.split('\n', 1)[0].trim();
  const m = /^(CP-[0-9]+(?:\.[0-9]+)?)\b/.exec(head);
  if (!m) continue;
  const id = m[1];
  const title = head.slice(id.length).replace(/^:\s*/, '').trim();
  const hu = (block.match(/\*\s+\*\*ID HU:\*\*\s*([^\n]+)/) || [,''])[1].trim();
  const priority = (block.match(/\*\s+\*\*Prioridad:\*\*\s*([^\n]+)/) || [,''])[1].trim();
  const estadoRaw = (block.match(/\*\s+\*\*Estado:\*\*\s*([^\n]+)/) || [,''])[1].trim();
  const status = /pasad/i.test(estadoRaw) ? 'passed'
    : /fall/i.test(estadoRaw) ? 'failed'
    : /pend/i.test(estadoRaw) ? 'pending'
    : 'documented';
  cases.push({ id, hu, priority, title, status, estado: estadoRaw || 'Documentado (sin ejecución automatizada)' });
}

const summary = {
  sprint: 'SP-02',
  total: cases.length,
  passed: cases.filter(c => c.status === 'passed').length,
  failed: cases.filter(c => c.status === 'failed').length,
  pending: cases.filter(c => c.status === 'pending').length,
  documented: cases.filter(c => c.status === 'documented').length,
  generatedAt: new Date().toISOString(),
  cases,
};

mkdirSync(outDir, { recursive: true });
writeFileSync(jsonPath, JSON.stringify(summary, null, 2));
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const csv = ['id,hu,prioridad,status,estado,titulo', ...cases.map(c => [c.id,c.hu,c.priority,c.status,c.estado,c.title].map(esc).join(','))].join('\n');
writeFileSync(csvPath, csv + '\n');
console.log(`Matriz QA: ${summary.total} casos (${summary.passed} passed, ${summary.failed} failed, ${summary.pending} pending, ${summary.documented} documented)`);
