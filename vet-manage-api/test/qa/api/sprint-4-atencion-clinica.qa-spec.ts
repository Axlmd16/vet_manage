// Suite de integración API del Sprint 4 (Módulo 1 · Historial Clínico): HU-30, HU-32 y HU-43.
// Matriz de casos: qa/sprint-4/casos-prueba.md (CP-519 a CP-586). Cada prueba parte de la semilla restaurada
// (qa-seed.sql + qa-seed-sprint3.sql + qa-seed-sprint4.sql).
//
// Pruebas escritas antes de la implementación (test-first): las rutas siguen el CONTRATO propuesto abajo.
// Mientras una ruta no exista (404 «Cannot <MÉTODO> …» de Nest), sus casos se marcan como omitidos con el
// motivo «pendiente de implementación». Con QA_S4_STRICT=1 (cierre del sprint) esos casos FALLAN.
// Si el equipo publica rutas o campos distintos, se ajusta solo CONTRACT y los mapeos de respuesta.
//
// Ejecución: bash qa/sprint-4/run-unit-api.sh (o QA_API_SPRINT=sprint-4 npm run test:qa:api).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, type TestContext } from 'vitest';
import {
  addApiEvidenceCheck,
  api,
  auditCount,
  beginApiEvidence,
  clearLoginCache,
  expiredJwt,
  initApiEvidence,
  literal,
  loginAs,
  psql,
  restoreStaging,
  userId,
  writeApiEvidence,
  type ApiResult,
} from './support.qa.js';

// ─── Contrato propuesto (ajustar al publicado por el equipo) ───
const CONTRACT = {
  /** POST registra (HU-30) · GET lista las atenciones de la historia clínica con sus correcciones (HU-32). */
  attentions: (patientId: string) => `/pets/${patientId}/clinical-history/attentions`,
  attention: (patientId: string, attentionId: string) => `/pets/${patientId}/clinical-history/attentions/${attentionId}`,
  /** POST registra una corrección (HU-32). */
  corrections: (patientId: string, attentionId: string) =>
    `/pets/${patientId}/clinical-history/attentions/${attentionId}/corrections`,
  /** POST agrega insumos a la atención o procedimiento en curso de la cita (HU-43) · GET los lista. */
  supplies: (appointmentId: string) => `/scheduling/appointments/${appointmentId}/supplies`,
  /** GET busca insumos disponibles en la Farmacia Local (HU-43). */
  availableSupplies: (search: string) => `/pets/clinical-supplies?search=${encodeURIComponent(search)}`,
};

const STRICT = process.env.QA_S4_STRICT === '1';

const EMAIL = {
  veterinarian: 'qa.veterinario@vetmanage.test',
  veterinarian2: 'qa.contador@vetmanage.test',
  technician: 'qa.tecnico@vetmanage.test',
  receptionist: 'qa.recepcion@vetmanage.test',
  cashier: 'qa.cajero@vetmanage.test',
};

const MSG = {
  registered: 'Atención clínica registrada exitosamente',
  diagnosisRequired: 'El diagnóstico es obligatorio',
  reasonRequired: 'La razón de cita es obligatoria',
  reasonLength: 'Razón de cita',
  maxWords: 'Máximo 100 palabras',
  invalidState: "Solo se puede registrar atención de una cita en estado 'En Curso'",
  alreadyAttended: "La cita ya tiene una atención registrada, puede 'Corregir' para modificarla",
  inactivePatient: 'No es posible registrar atención de un paciente inactivo',
  concurrent: 'La atención fue modificada por otro usuario. Recargue la información',
  forbidden: 'No tiene permisos para registrar atenciones clínicas',
  supplyUnavailable: 'El insumo no se encuentra disponible en la farmacia',
  quantity: 'Ingrese una cantidad mayor a cero',
};

const CLIENT_S4 = '1105022402';
const CLIENT_ROSA = '1105017774';
const UUID0 = '00000000-0000-4000-8000-000000000000';

// ─── Datos de la semilla ───
const patientId = (name: string, clientIdentification = CLIENT_S4) =>
  psql(
    `SELECT pa.id FROM patients pa JOIN clients c ON c.id = pa.client_id JOIN persons pe ON pe.id = c.person_id
     WHERE pa.name = ${literal(name)} AND pe.identification = ${literal(clientIdentification)}`,
  );
const appointmentId = (motivo: string) => psql(`SELECT id FROM citas WHERE motivo = ${literal(motivo)}`);
const appointmentState = (id: string) => psql(`SELECT estado FROM citas WHERE id = ${literal(id)}`);
const productId = (code: string) => psql(`SELECT id FROM products WHERE code = ${literal(code)}`);

const CITA = {
  bruno: 'QA SP-04: consulta en curso (HU-30, HU-43)',
  kira: 'QA SP-04: procedimiento Sutura de herida en curso (HU-43 Esc. 2)',
  programada: 'QA SP-04: cita programada (HU-30 estado no válido)',
  confirmada: 'QA SP-04: cita confirmada (HU-30 estado no válido)',
  cancelada: 'QA SP-04: cita cancelada (HU-30 estado no válido)',
  noAsistio: 'QA SP-04: cita no asistió (HU-30 estado no válido)',
  finalizadaSinAtencion: 'QA SP-04: cita finalizada sin atención (HU-30 estado no válido)',
  tango: 'QA SP-04: cita en curso de paciente inactivo (HU-30)',
  pelusa: 'QA SP-04: cita en curso sin historia clínica (HU-30)',
  toby: 'QA SP-04: cita en curso de cliente inactivo (HU-30)',
};

const INSUMO = {
  jeringa: 'QA-INS-001',
  gasa: 'QA-INS-002',
  sutura: 'QA-INS-003',
  guantesSinStock: 'QA-INS-004',
  vendaInactiva: 'QA-INS-005',
};

// ─── Utilidades ───
const text = (length: number, seed = 'Malestar ') => seed.repeat(Math.ceil(length / seed.length)).slice(0, length);
const words = (count: number, separator = ' ') => Array.from({ length: count }, (_, i) => `palabra${i + 1}`).join(separator);

function messageOf(response: ApiResult): string {
  const body = response.body ?? {};
  const parts = [body.message, body.error, body.errors, body.fieldErrors, body.data?.message]
    .flat()
    .filter(Boolean)
    .map((part) => (typeof part === 'string' ? part : JSON.stringify(part)));
  return parts.join(' | ');
}

const dataOf = (response: ApiResult) => response.body?.data ?? response.body;
const listOf = (response: ApiResult): any[] => {
  const data = dataOf(response);
  return Array.isArray(data) ? data : (data?.items ?? data?.attentions ?? []);
};
const authorIdOf = (record: any) => record?.createdById ?? record?.createdBy?.id ?? record?.registeredBy?.id ?? record?.veterinarianId ?? record?.userId;

function validAttention(appointment: string, extra: Record<string, unknown> = {}) {
  return {
    appointmentId: appointment,
    reason: 'Malestar desde ayer',
    diagnosis: 'Gastroenteritis aguda probable',
    observations: '',
    ...extra,
  };
}

/** Indica si la ruta existe: Nest responde 404 «Cannot <MÉTODO> <ruta>» cuando no hay controlador. */
const routeCache = new Map<string, boolean>();
async function routeExists(method: string, path: string): Promise<boolean> {
  const key = `${method} ${path.replace(/[0-9a-f-]{36}/gi, ':id').replace(/\?.*$/, '')}`;
  const cached = routeCache.get(key);
  if (cached !== undefined) return cached;
  const response = await api(method, path, { token: await loginAs(EMAIL.veterinarian), body: method === 'GET' ? undefined : {} });
  const missing = response.status === 404 && /^Cannot (GET|POST|PUT|PATCH|DELETE)\b/.test(String(response.body?.message ?? ''));
  routeCache.set(key, !missing);
  return !missing;
}

/** Omite (o en modo estricto, falla) el caso si su ruta aún no está implementada. */
async function requireRoute(ctx: TestContext, method: string, path: string) {
  if (await routeExists(method, path)) return;
  const note = `Pendiente de implementación: ${method} ${path.replace(/\?.*$/, '')}`;
  addApiEvidenceCheck(note, !STRICT);
  if (STRICT) throw new Error(note);
  ctx.skip(note);
}

async function vet() {
  return loginAs(EMAIL.veterinarian);
}

async function registerAttention(patient: string, body: Record<string, unknown>, email = EMAIL.veterinarian) {
  return api('POST', CONTRACT.attentions(patient), { token: await loginAs(email), body });
}

/** Registra la atención válida de Bruno y devuelve sus ids. */
async function attendBruno(extra: Record<string, unknown> = {}) {
  const patient = patientId('Bruno');
  const appointment = appointmentId(CITA.bruno);
  const response = await registerAttention(patient, validAttention(appointment, extra));
  if (response.status !== 201) throw new Error(`No se pudo registrar la atención de Bruno: ${response.status} ${messageOf(response)}`);
  return { patient, appointment, attention: dataOf(response), attentionId: String(dataOf(response)?.id) };
}

async function attentionsOf(patient: string) {
  const response = await api('GET', CONTRACT.attentions(patient), { token: await vet() });
  expect(response.status).toBe(200);
  return listOf(response);
}

function expectRejected(response: ApiResult, status: number | number[], message?: string) {
  const statuses = Array.isArray(status) ? status : [status];
  addApiEvidenceCheck(`Responde ${statuses.join(' o ')}${message ? ` con «${message}»` : ''}`, statuses.includes(response.status) && (!message || messageOf(response).includes(message)), {
    status: response.status,
    message: messageOf(response),
  });
  expect(statuses).toContain(response.status);
  if (message) expect(messageOf(response)).toContain(message);
}

/** Verifica que el rechazo no guardó nada: la cita sigue «En curso» y Bruno no tiene atenciones. */
async function expectNothingSaved(patient: string, appointment: string) {
  expect(appointmentState(appointment)).toBe('EN_CURSO');
  expect(await attentionsOf(patient)).toHaveLength(0);
}

// Si ninguna ruta del sprint existe todavía, no se restaura la base antes de cada caso omitido (ahorra ~4 min).
let anyRouteImplemented = true;

beforeAll(async () => {
  initApiEvidence();
  restoreStaging();
  const probes = await Promise.all([
    routeExists('POST', CONTRACT.attentions(UUID0)),
    routeExists('POST', CONTRACT.corrections(UUID0, UUID0)),
    routeExists('POST', CONTRACT.supplies(UUID0)),
    routeExists('GET', CONTRACT.availableSupplies('x')),
  ]);
  anyRouteImplemented = probes.some(Boolean);
});

beforeEach(() => {
  if (anyRouteImplemented) restoreStaging();
  clearLoginCache();
  beginApiEvidence();
});

afterEach(() => {
  writeApiEvidence(expect.getState().currentTestName ?? '');
});

afterAll(() => {
  restoreStaging();
});

// ════════════════════════ Criterios de entrada: datos semilla del Sprint 4 ════════════════════════
describe('Criterios de entrada · semilla del Sprint 4', () => {
  it('CE-S4-01 citas de Bruno, Kira, Olivia, Tango, Pelusa y Toby en el estado esperado', () => {
    const states = Object.fromEntries(Object.entries(CITA).map(([key, motivo]) => [key, appointmentState(appointmentId(motivo))]));
    expect(states).toEqual({
      bruno: 'EN_CURSO',
      kira: 'EN_CURSO',
      programada: 'PROGRAMADA',
      confirmada: 'CONFIRMADA',
      cancelada: 'CANCELADA',
      noAsistio: 'NO_ASISTIO',
      finalizadaSinAtencion: 'FINALIZADA',
      tango: 'EN_CURSO',
      pelusa: 'EN_CURSO',
      toby: 'EN_CURSO',
    });
    expect(psql(`SELECT status FROM patients WHERE id = ${literal(patientId('Tango'))}`)).toBe('INACTIVE');
    expect(psql(`SELECT c.status FROM patients pa JOIN clients c ON c.id = pa.client_id WHERE pa.id = ${literal(patientId('Toby', CLIENT_ROSA))}`)).toBe('INACTIVE');
  });

  it('CE-S4-02 historias clínicas: todos menos Pelusa; procedimiento «Sutura de herida» con servicio de agenda', () => {
    const histories = (name: string, client = CLIENT_S4) =>
      Number(psql(`SELECT count(*) FROM clinical_histories WHERE patient_id = ${literal(patientId(name, client))}`));
    expect(['Bruno', 'Kira', 'Olivia', 'Tango', 'Pelusa'].map((name) => histories(name))).toEqual([1, 1, 1, 1, 0]);
    expect(histories('Toby', CLIENT_ROSA)).toBe(1);
    expect(psql(`SELECT s.nombre FROM citas c JOIN servicios s ON s.id = c.servicio_id WHERE c.motivo = ${literal(CITA.kira)}`)).toBe('Sutura de herida');
  });

  it('CE-S4-03 insumos de la farmacia: disponibles con lote, uno sin stock, uno inactivo y sin «Catéter 22G»', () => {
    const product = (code: string) =>
      psql(`SELECT p.stock || '|' || p.is_active || '|' || coalesce(sum(b.available_quantity), 0) FROM products p
            LEFT JOIN batches b ON b.product_id = p.id WHERE p.code = ${literal(code)} GROUP BY p.id`);
    expect(Object.fromEntries(Object.entries(INSUMO).map(([key, code]) => [key, product(code)]))).toEqual({
      jeringa: '100|true|100',
      gasa: '200|true|200',
      sutura: '20|true|20',
      guantesSinStock: '0|true|0',
      vendaInactiva: '30|false|30',
    });
    expect(psql(`SELECT count(*) FROM products WHERE name ILIKE '%catéter 22g%'`)).toBe('0');
  });
});

// ════════════════════════ HU-30 · Registro de atención clínica ════════════════════════
describe('HU-30 · Registro de atención clínica', () => {
  const POST = (ctx: TestContext) => requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));

  it('CP-519 registra la atención válida, finaliza la cita y la asocia a paciente, cita e historia', async (ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const response = await registerAttention(patient, validAttention(appointment));
    expect(response.status).toBe(201);
    expect(messageOf(response)).toContain(MSG.registered);
    expect(appointmentState(appointment)).toBe('FINALIZADA');
    const [saved] = await attentionsOf(patient);
    expect(saved?.appointmentId ?? saved?.appointment?.id).toBe(appointment);
    expect(saved?.diagnosis).toBe('Gastroenteritis aguda probable');
    expect(saved?.reason).toBe('Malestar desde ayer');
  });

  it('CP-520 usuario y fecha los asigna el servidor e ignora los enviados en el cuerpo', async (ctx) => {
    await POST(ctx);
    const before = Date.now();
    const forged = { createdById: userId(EMAIL.receptionist), createdAt: '2001-01-01T00:00:00.000Z' };
    const { attention } = await attendBruno(forged);
    expect(authorIdOf(attention)).toBe(userId(EMAIL.veterinarian));
    const createdAt = new Date(attention.createdAt ?? attention.attendedAt).getTime();
    expect(createdAt).toBeGreaterThanOrEqual(before - 60_000);
    expect(createdAt).toBeLessThanOrEqual(Date.now() + 60_000);
  });

  it('CP-522 guarda receta, insumos y observaciones asociados a la atención', async (ctx) => {
    await POST(ctx);
    const { patient } = await attendBruno({
      observations: 'Control en 48 horas',
      prescription: 'Metronidazol 250 mg cada 12 horas por 5 días',
      supplies: [{ productId: productId(INSUMO.jeringa), quantity: 2 }],
    });
    const [saved] = await attentionsOf(patient);
    expect(saved.observations).toBe('Control en 48 horas');
    expect(JSON.stringify(saved.prescription ?? saved.prescriptions)).toContain('Metronidazol');
    expect(JSON.stringify(saved.supplies)).toContain('Jeringa 3 ml');
  });

  it.for<[string, number, boolean]>([
    ['CP-524', 9, false],
    ['CP-525', 10, true],
    ['CP-526', 200, true],
    ['CP-527', 201, false],
  ])('%s razón de cita con %i caracteres (límites 10 a 200)', async ([_cp, length, accepted], ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const response = await registerAttention(patient, validAttention(appointment, { reason: text(length) }));
    if (accepted) {
      expect(response.status).toBe(201);
    } else {
      expectRejected(response, 400, MSG.reasonLength);
      await expectNothingSaved(patient, appointment);
    }
  });

  it.for([
    ['CP-528', ''],
    ['CP-529', '            '],
  ])('%s razón de cita vacía o con solo espacios es obligatoria', async ([_cp, reason], ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    expectRejected(await registerAttention(patient, validAttention(appointment, { reason })), 400, MSG.reasonRequired);
    await expectNothingSaved(patient, appointment);
  });

  it.for([
    ['CP-530', ''],
    ['CP-531', '     '],
  ])('%s diagnóstico vacío o con solo espacios es obligatorio', async ([_cp, diagnosis], ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    expectRejected(await registerAttention(patient, validAttention(appointment, { diagnosis })), 400, MSG.diagnosisRequired);
    await expectNothingSaved(patient, appointment);
  });

  it('CP-532 (supuesto) diagnóstico con 9, 10, 200 y 201 caracteres', async (ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const results: Record<number, number> = {};
    for (const length of [9, 201, 10]) {
      results[length] = (await registerAttention(patient, validAttention(appointment, { diagnosis: text(length, 'Gastritis ') }))).status;
    }
    restoreStaging();
    clearLoginCache();
    results[200] = (await registerAttention(patientId('Bruno'), validAttention(appointmentId(CITA.bruno), { diagnosis: text(200, 'Gastritis ') }))).status;
    addApiEvidenceCheck('9 y 201 rechazados; 10 y 200 aceptados', true, results);
    expect(results).toEqual({ 9: 400, 201: 400, 10: 201, 200: 201 });
  });

  it.for([
    ['CP-533', words(100), true],
    ['CP-534', words(101), false],
    ['CP-535', words(100, '  \t\n '), true],
  ])('%s observaciones: límite de 100 palabras', async ([_cp, observations, accepted], ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const response = await registerAttention(patient, validAttention(appointment, { observations }));
    if (accepted) {
      expect(response.status).toBe(201);
    } else {
      expectRejected(response, 400, MSG.maxWords);
      await expectNothingSaved(patient, appointment);
    }
  });

  it.for([
    ['CP-537', 'programada'],
    ['CP-538', 'cancelada'],
    ['CP-539', 'noAsistio'],
    ['CP-540', 'confirmada'],
    ['CP-542', 'finalizadaSinAtencion'],
  ] as const)('%s cita en estado no válido (%s) bloquea el registro', async ([_cp, key], ctx) => {
    await POST(ctx);
    const appointment = appointmentId(CITA[key]);
    const stateBefore = appointmentState(appointment);
    const response = await registerAttention(patientId('Olivia'), validAttention(appointment));
    expectRejected(response, 409, MSG.invalidState);
    expect(appointmentState(appointment)).toBe(stateBefore);
  });

  it('CP-541 una cita ya atendida no admite una segunda atención y ofrece «Corregir»', async (ctx) => {
    await POST(ctx);
    const { patient, appointment } = await attendBruno();
    const second = await registerAttention(patient, validAttention(appointment, { diagnosis: 'Otro diagnóstico distinto' }));
    expectRejected(second, 409, MSG.alreadyAttended);
    expect(await attentionsOf(patient)).toHaveLength(1);
  });

  it('CP-543 paciente Inactivo: bloquea el registro', async (ctx) => {
    await POST(ctx);
    const appointment = appointmentId(CITA.tango);
    expectRejected(await registerAttention(patientId('Tango'), validAttention(appointment)), 409, MSG.inactivePatient);
    expect(appointmentState(appointment)).toBe('EN_CURSO');
  });

  it('CP-544 (supuesto) cliente Inactivo: bloquea el registro', async (ctx) => {
    await POST(ctx);
    const appointment = appointmentId(CITA.toby);
    expectRejected(await registerAttention(patientId('Toby', CLIENT_ROSA), validAttention(appointment)), 409);
    expect(appointmentState(appointment)).toBe('EN_CURSO');
  });

  it('CP-545 la cita no pertenece al paciente de la ruta', async (ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const foreign = appointmentId(CITA.kira);
    expectRejected(await registerAttention(patient, validAttention(foreign)), [400, 404, 409]);
    expect(appointmentState(foreign)).toBe('EN_CURSO');
    expect(await attentionsOf(patient)).toHaveLength(0);
  });

  it('CP-546 cita inexistente responde 404', async (ctx) => {
    await POST(ctx);
    expectRejected(await registerAttention(patientId('Bruno'), validAttention(UUID0)), 404);
  });

  it('CP-547 (supuesto) paciente sin historia clínica no registra la atención en silencio', async (ctx) => {
    await POST(ctx);
    const appointment = appointmentId(CITA.pelusa);
    const response = await registerAttention(patientId('Pelusa'), validAttention(appointment));
    addApiEvidenceCheck('Bloquea (409) o crea la historia y la atención (201) de forma consistente', [201, 409].includes(response.status), {
      status: response.status,
      message: messageOf(response),
      historias: psql(`SELECT count(*) FROM clinical_histories WHERE patient_id = ${literal(patientId('Pelusa'))}`),
    });
    expect([201, 409]).toContain(response.status);
    const histories = Number(psql(`SELECT count(*) FROM clinical_histories WHERE patient_id = ${literal(patientId('Pelusa'))}`));
    if (response.status === 201) expect(histories).toBe(1);
    else expect(appointmentState(appointment)).toBe('EN_CURSO');
  });

  it('CP-548 concurrencia: dos veterinarios guardan la misma cita a la vez y solo uno gana', async (ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const [tokenA, tokenB] = [await loginAs(EMAIL.veterinarian), await loginAs(EMAIL.veterinarian2)];
    const responses = await Promise.all([
      api('POST', CONTRACT.attentions(patient), { token: tokenA, body: validAttention(appointment) }),
      api('POST', CONTRACT.attentions(patient), { token: tokenB, body: validAttention(appointment, { diagnosis: 'Gastritis aguda' }) }),
    ]);
    const statuses = responses.map((r) => r.status).sort((a, b) => a - b);
    addApiEvidenceCheck('Un 201 y un 409', JSON.stringify(statuses) === '[201,409]', statuses);
    expect(statuses).toEqual([201, 409]);
    const loser = responses.find((r) => r.status === 409)!;
    expect([MSG.concurrent, MSG.alreadyAttended].some((m) => messageOf(loser).includes(m))).toBe(true);
    expect(await attentionsOf(patient)).toHaveLength(1);
  });

  it.for([
    ['CP-549', 'receptionist'],
    ['CP-550', 'cashier'],
    ['CP-551', 'technician'],
  ] as const)('%s rol sin permiso (%s) recibe 403', async ([_cp, role], ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const response = await registerAttention(patient, validAttention(appointment), EMAIL[role]);
    expectRejected(response, 403);
    expect(appointmentState(appointment)).toBe('EN_CURSO');
  });

  it('CP-553 atomicidad: un insumo inexistente revierte todo el guardado', async (ctx) => {
    await POST(ctx);
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const response = await registerAttention(patient, validAttention(appointment, { supplies: [{ productId: UUID0, quantity: 1 }] }));
    expectRejected(response, [400, 404, 409, 422]);
    await expectNothingSaved(patient, appointment);
  });
});

// ════════════════════════ HU-32 · Corrección de atención clínica ════════════════════════
describe('HU-32 · Corrección de atención clínica', () => {
  const CORRECTION = { reason: 'Error de transcripción del diagnóstico', description: 'El diagnóstico correcto es gastritis aguda' };
  const ready = async (ctx: TestContext) => {
    await requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));
    await requireRoute(ctx, 'POST', CONTRACT.corrections(UUID0, UUID0));
  };
  const correct = async (patient: string, attention: string, body: Record<string, unknown>, email = EMAIL.veterinarian) =>
    api('POST', CONTRACT.corrections(patient, attention), { token: await loginAs(email), body });

  it('CP-554 y CP-555 registra la corrección ligada a la atención y deja intacto el original', async (ctx) => {
    await ready(ctx);
    const { patient, attentionId } = await attendBruno();
    const [original] = await attentionsOf(patient);
    const response = await correct(patient, attentionId, CORRECTION);
    expect(response.status).toBe(201);
    const correction = dataOf(response);
    expect(correction.attentionId ?? correction.clinicalAttentionId ?? correction.attention?.id).toBe(attentionId);
    expect(authorIdOf(correction)).toBe(userId(EMAIL.veterinarian));
    const [after] = await attentionsOf(patient);
    for (const field of ['reason', 'diagnosis', 'observations', 'createdAt']) expect(after[field], field).toEqual(original[field]);
  });

  it.for<[string, Record<string, string>, string]>([
    ['CP-556', { reason: '', description: CORRECTION.description }, 'reason'],
    ['CP-557', { reason: CORRECTION.reason, description: '' }, 'description'],
    ['CP-558', { reason: '', description: '' }, 'both'],
    ['CP-559', { reason: '   ', description: '   ' }, 'both'],
  ])('%s corrección sin datos obligatorios es rechazada', async ([_cp, body, _field], ctx) => {
    await ready(ctx);
    const { patient, attentionId } = await attendBruno();
    expectRejected(await correct(patient, attentionId, body), 400);
    const [after] = await attentionsOf(patient);
    expect(after.corrections ?? []).toHaveLength(0);
  });

  it('CP-560 (supuesto) motivo de 150 caracteres se acepta y de 151 se rechaza', async (ctx) => {
    await ready(ctx);
    const { patient, attentionId } = await attendBruno();
    const ok = await correct(patient, attentionId, { ...CORRECTION, reason: text(150, 'Corrección ') });
    const tooLong = await correct(patient, attentionId, { ...CORRECTION, reason: text(151, 'Corrección ') });
    addApiEvidenceCheck('150 → 201; 151 → 400', ok.status === 201 && tooLong.status === 400, [ok.status, tooLong.status]);
    expect([ok.status, tooLong.status]).toEqual([201, 400]);
  });

  it('CP-561 corregir una atención inexistente responde 404', async (ctx) => {
    await ready(ctx);
    expectRejected(await correct(patientId('Bruno'), UUID0, CORRECTION), 404);
  });

  it('CP-562 varias correcciones quedan como registros secundarios en orden cronológico', async (ctx) => {
    await ready(ctx);
    const { patient, attentionId } = await attendBruno();
    expect((await correct(patient, attentionId, { ...CORRECTION, reason: 'Primera corrección QA' })).status).toBe(201);
    expect((await correct(patient, attentionId, { ...CORRECTION, reason: 'Segunda corrección QA' })).status).toBe(201);
    const [after] = await attentionsOf(patient);
    expect(after.diagnosis).toBe('Gastroenteritis aguda probable');
    expect((after.corrections ?? []).map((c: any) => c.reason)).toEqual(['Primera corrección QA', 'Segunda corrección QA']);
  });

  it('CP-564 la atención original no se puede editar ni borrar por API', async (ctx) => {
    await ready(ctx);
    const { patient, attentionId } = await attendBruno();
    const token = await vet();
    const patch = await api('PATCH', CONTRACT.attention(patient, attentionId), { token, body: { diagnosis: 'Alterado' } });
    const put = await api('PUT', CONTRACT.attention(patient, attentionId), { token, body: { diagnosis: 'Alterado' } });
    const del = await api('DELETE', CONTRACT.attention(patient, attentionId), { token });
    addApiEvidenceCheck('PATCH, PUT y DELETE no existen (404/405)', [patch, put, del].every((r) => [404, 405].includes(r.status)), [patch.status, put.status, del.status]);
    for (const r of [patch, put, del]) expect([404, 405]).toContain(r.status);
    const [after] = await attentionsOf(patient);
    expect(after.diagnosis).toBe('Gastroenteritis aguda probable');
  });

  it.for([
    ['CP-565', 'receptionist'],
    ['CP-566', 'technician'],
  ] as const)('%s rol sin permiso (%s) no puede corregir', async ([_cp, role], ctx) => {
    await ready(ctx);
    const { patient, attentionId } = await attendBruno();
    expectRejected(await correct(patient, attentionId, CORRECTION, EMAIL[role]), 403);
  });

  it('CP-567 dos correcciones simultáneas se guardan las dos', async (ctx) => {
    await ready(ctx);
    const { patient, attentionId } = await attendBruno();
    const responses = await Promise.all([
      correct(patient, attentionId, { ...CORRECTION, reason: 'Corrección simultánea A' }, EMAIL.veterinarian),
      correct(patient, attentionId, { ...CORRECTION, reason: 'Corrección simultánea B' }, EMAIL.veterinarian2),
    ]);
    expect(responses.map((r) => r.status)).toEqual([201, 201]);
    const [after] = await attentionsOf(patient);
    expect(after.corrections ?? []).toHaveLength(2);
  });
});

// ════════════════════════ HU-43 · Registrar insumos utilizados ════════════════════════
describe('HU-43 · Registrar insumos utilizados', () => {
  const ready = (ctx: TestContext) => requireRoute(ctx, 'POST', CONTRACT.supplies(UUID0));
  const add = async (appointment: string, items: Array<{ code?: string; productId?: string; quantity: unknown }>, email = EMAIL.veterinarian) =>
    api('POST', CONTRACT.supplies(appointment), {
      token: await loginAs(email),
      body: { items: items.map((i) => ({ productId: i.productId ?? productId(i.code!), quantity: i.quantity })) },
    });
  const listed = async (appointment: string) => {
    const response = await api('GET', CONTRACT.supplies(appointment), { token: await vet() });
    expect(response.status).toBe(200);
    return listOf(response);
  };

  it('CP-568 agrega Jeringa 3 ml ×2 y Gasa estéril ×4 a la atención en curso', async (ctx) => {
    await ready(ctx);
    const appointment = appointmentId(CITA.bruno);
    const response = await add(appointment, [{ code: INSUMO.jeringa, quantity: 2 }, { code: INSUMO.gasa, quantity: 4 }]);
    expect(response.status).toBe(201);
    const items = await listed(appointment);
    const summary = items.map((i: any) => ({ name: i.name ?? i.product?.name, quantity: i.quantity, hasDescription: Boolean(i.description ?? i.product?.description) }));
    expect(summary).toEqual(
      expect.arrayContaining([
        { name: 'Jeringa 3 ml', quantity: 2, hasDescription: true },
        { name: 'Gasa estéril', quantity: 4, hasDescription: true },
      ]),
    );
  });

  it('CP-569 el técnico agrega Sutura nylon 3-0 ×1 al procedimiento en curso', async (ctx) => {
    await ready(ctx);
    const appointment = appointmentId(CITA.kira);
    expect((await add(appointment, [{ code: INSUMO.sutura, quantity: 1 }], EMAIL.technician)).status).toBe(201);
    const items = await listed(appointment);
    expect(items.map((i: any) => [i.name ?? i.product?.name, i.quantity])).toContainEqual(['Sutura nylon 3-0', 1]);
  });

  it('CP-570 «Catéter 22G» no aparece en la búsqueda de la farmacia', async (ctx) => {
    await requireRoute(ctx, 'GET', CONTRACT.availableSupplies('x'));
    const response = await api('GET', CONTRACT.availableSupplies('Catéter 22G'), { token: await vet() });
    expect([200, 404]).toContain(response.status);
    expect(listOf(response)).toHaveLength(0);
    expect(messageOf(response)).toContain(MSG.supplyUnavailable);
  });

  it.for([
    ['CP-571', INSUMO.vendaInactiva, 'inactivo'],
    ['CP-572', INSUMO.guantesSinStock, 'sin stock'],
  ])('%s (supuesto) insumo %s (%s) no se puede seleccionar', async ([_cp, code, _kind], ctx) => {
    await ready(ctx);
    const appointment = appointmentId(CITA.bruno);
    expectRejected(await add(appointment, [{ code, quantity: 1 }]), [400, 409, 422], MSG.supplyUnavailable);
    expect(await listed(appointment)).toHaveLength(0);
  });

  it.for([
    ['CP-573', 0, false],
    ['CP-574', -1, false],
    ['CP-575', 1, true],
  ])('%s cantidad %i (límite: mayor a cero)', async ([_cp, quantity, accepted], ctx) => {
    await ready(ctx);
    const appointment = appointmentId(CITA.bruno);
    const response = await add(appointment, [{ code: INSUMO.jeringa, quantity }]);
    if (accepted) expect(response.status).toBe(201);
    else {
      expectRejected(response, 400, MSG.quantity);
      expect(await listed(appointment)).toHaveLength(0);
    }
  });

  it.for([
    ['CP-576', 1.5],
    ['CP-579', 'abc'],
  ])('%s cantidad no entera o no numérica (%s) se rechaza', async ([_cp, quantity], ctx) => {
    await ready(ctx);
    expectRejected(await add(appointmentId(CITA.bruno), [{ code: INSUMO.jeringa, quantity }]), 400);
  });

  it.for([
    ['CP-577', 20, true],
    ['CP-578', 21, false],
  ])('%s (supuesto) cantidad %i frente a un stock de 20', async ([_cp, quantity, accepted], ctx) => {
    await ready(ctx);
    const response = await add(appointmentId(CITA.bruno), [{ code: INSUMO.sutura, quantity }]);
    if (accepted) expect(response.status).toBe(201);
    else expectRejected(response, [400, 409, 422]);
  });

  it('CP-580 insumo inexistente por id se rechaza', async (ctx) => {
    await ready(ctx);
    expectRejected(await add(appointmentId(CITA.bruno), [{ productId: UUID0, quantity: 1 }]), [400, 404]);
  });

  it('CP-581 no se agregan insumos a una cita que no está «En curso»', async (ctx) => {
    await ready(ctx);
    expectRejected(await add(appointmentId(CITA.programada), [{ code: INSUMO.jeringa, quantity: 1 }]), 409);
  });

  it.for([
    ['CP-582', 'receptionist'],
    ['CP-583', 'cashier'],
  ] as const)('%s rol sin permiso (%s) recibe 403', async ([_cp, role], ctx) => {
    await ready(ctx);
    expectRejected(await add(appointmentId(CITA.bruno), [{ code: INSUMO.jeringa, quantity: 1 }], EMAIL[role]), 403);
  });
});

// ════════════════════════ No funcionales ════════════════════════
describe('No funcionales · HU-30, HU-32 y HU-43', () => {
  const timed = async (call: () => Promise<ApiResult>) => {
    const start = performance.now();
    const response = await call();
    return { response, ms: Math.round(performance.now() - start) };
  };

  it('CP-586 «Guardar Atención Clínica» responde en ≤ 2 000 ms', async (ctx) => {
    await requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));
    const patient = patientId('Bruno');
    const token = await vet();
    const { response, ms } = await timed(() => api('POST', CONTRACT.attentions(patient), { token, body: validAttention(appointmentId(CITA.bruno)) }));
    addApiEvidenceCheck(`Tiempo de respuesta ${ms} ms (límite 2 000 ms)`, ms <= 2000 && response.status === 201, { ms });
    expect(response.status).toBe(201);
    expect(ms).toBeLessThanOrEqual(2000);
  });

  it('CP-587 la búsqueda de insumos responde en ≤ 1 000 ms', async (ctx) => {
    await requireRoute(ctx, 'GET', CONTRACT.availableSupplies('x'));
    const token = await vet();
    const { response, ms } = await timed(() => api('GET', CONTRACT.availableSupplies('Jeringa'), { token }));
    addApiEvidenceCheck(`Tiempo de respuesta ${ms} ms (límite 1 000 ms)`, ms <= 1000, { ms });
    expect(response.status).toBe(200);
    expect(ms).toBeLessThanOrEqual(1000);
  });

  it('CP-588 el historial con atención y correcciones responde en ≤ 2 000 ms', async (ctx) => {
    await requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));
    const { patient } = await attendBruno();
    const token = await vet();
    const { response, ms } = await timed(() => api('GET', CONTRACT.attentions(patient), { token }));
    addApiEvidenceCheck(`Tiempo de respuesta ${ms} ms (límite 2 000 ms)`, ms <= 2000, { ms });
    expect(response.status).toBe(200);
    expect(ms).toBeLessThanOrEqual(2000);
  });

  it('CP-589 y CP-590 sin token o con token expirado responden 401', async (ctx) => {
    await requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));
    const patient = patientId('Bruno');
    const body = validAttention(appointmentId(CITA.bruno));
    const expired = expiredJwt(await vet());
    const statuses = [
      (await api('POST', CONTRACT.attentions(patient), { body })).status,
      (await api('POST', CONTRACT.attentions(patient), { token: expired, body })).status,
    ];
    if (await routeExists('POST', CONTRACT.corrections(UUID0, UUID0))) statuses.push((await api('POST', CONTRACT.corrections(patient, UUID0), { body: {} })).status);
    if (await routeExists('POST', CONTRACT.supplies(UUID0))) statuses.push((await api('POST', CONTRACT.supplies(appointmentId(CITA.bruno)), { body: {} })).status);
    addApiEvidenceCheck('Todas las rutas protegidas responden 401', statuses.every((s) => s === 401), statuses);
    expect(statuses.every((s) => s === 401)).toBe(true);
  });

  it('CP-591 inyección SQL en la búsqueda de insumos no devuelve toda la farmacia ni error 500', async (ctx) => {
    await requireRoute(ctx, 'GET', CONTRACT.availableSupplies('x'));
    const response = await api('GET', CONTRACT.availableSupplies("' OR 1=1 --"), { token: await vet() });
    expect([200, 400, 404]).toContain(response.status);
    expect(listOf(response)).toHaveLength(0);
  });

  it('CP-592 XSS en el diagnóstico se guarda como texto literal', async (ctx) => {
    await requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));
    const payload = '<img src=x onerror=alert(1)> Gastritis';
    const { patient } = await attendBruno({ diagnosis: payload });
    const [saved] = await attentionsOf(patient);
    expect(saved.diagnosis).toBe(payload);
  });

  it('CP-594 un diagnóstico de 1 MB se rechaza sin error 500', async (ctx) => {
    await requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));
    const patient = patientId('Bruno');
    const appointment = appointmentId(CITA.bruno);
    const response = await registerAttention(patient, validAttention(appointment, { diagnosis: 'x'.repeat(1024 * 1024) }));
    expectRejected(response, [400, 413]);
    expect(appointmentState(appointment)).toBe('EN_CURSO');
  });

  it('CP-596 registrar la atención deja un registro de auditoría del veterinario', async (ctx) => {
    await requireRoute(ctx, 'POST', CONTRACT.attentions(UUID0));
    const vetId = userId(EMAIL.veterinarian);
    const before = auditCount(`user_id = ${literal(vetId)}`);
    await attendBruno();
    const after = auditCount(`user_id = ${literal(vetId)}`);
    addApiEvidenceCheck('Se agregó al menos una entrada de auditoría', after > before, { before, after });
    expect(after).toBeGreaterThan(before);
  });
});
