// Suite de integración API del Sprint 3 (Jostin Jimenez): HU-09, HU-29, HU-37, HU-38, HU-39 y HU-23.
// Cada prueba parte de la semilla restaurada (qa-seed.sql + qa-seed-sprint3.sql) y valida el resultado
// esperado de la matriz de casos (CP-268 a CP-357). Un caso que falla corresponde a un defecto abierto (DEF-S3-XX).
// Ejecución: bash qa/sprint-3/run-unit-api.sh (o QA_API_SPRINT=sprint-3 npm run test:qa:api).
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  addApiEvidenceCheck,
  api,
  auditCount,
  beginApiEvidence,
  clearLoginCache,
  expiredJwt,
  literal,
  loginAs,
  psql,
  psqlNumber,
  restoreStaging,
  writeApiEvidence,
} from './support.qa.js';

const EMAIL = {
  admin: 'qa.admin@vetmanage.test',
  manager: 'qa.gerente@vetmanage.test',
  veterinarian: 'qa.veterinario@vetmanage.test',
  technician: 'qa.tecnico@vetmanage.test',
  receptionist: 'qa.recepcion@vetmanage.test',
  cashier: 'qa.cajero@vetmanage.test',
  warehouse: 'qa.bodeguero@vetmanage.test',
};

const PAC = {
  max: 'PAC-000002',
  milo: 'PAC-000003',
  luna: 'PAC-000005',
  michi: 'PAC-000006',
  rocky: 'PAC-000007',
  toby: 'PAC-000008',
  nube: 'PAC-000010',
  nubeInactiva: 'PAC-000011',
  nubeBaja: 'PAC-000012',
};

const UUID0 = '00000000-0000-4000-8000-000000000000';

const petId = (code: string) => psql(`SELECT id FROM patients WHERE code = ${literal(code)}`);
const petStatus = (code: string) => psql(`SELECT status FROM patients WHERE code = ${literal(code)}`);
const userIdByEmail = (email: string) =>
  psql(`SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.email = ${literal(email)}`);
const procedureTypeIdByName = (name: string) =>
  psql(`SELECT id FROM procedure_types WHERE name = ${literal(name)} LIMIT 1`);

async function token(email: string) {
  return loginAs(email);
}

async function expectUnauthorized(method: string, path: string, body?: unknown) {
  const valid = await token(EMAIL.manager);
  const responses = [
    await api(method, path, { body }),
    await api(method, path, { token: 'token.invalido.123', body }),
    await api(method, path, { token: expiredJwt(valid), body }),
  ];
  for (const r of responses) {
    expect(r.status).toBe(401);
  }
  addApiEvidenceCheck('Rechazo sin token, inválido y expirado (401)', true, responses.map((r) => r.status));
}

beforeEach(() => {
  restoreStaging();
  clearLoginCache();
  beginApiEvidence();
});

afterEach(() => {
  writeApiEvidence(expect.getState().currentTestName ?? '');
});

afterAll(() => {
  restoreStaging();
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-09 · Dar de baja a un paciente
// ═════════════════════════════════════════════════════════════════════════════
describe('HU-09 · Dar de baja a un paciente', () => {
  it('CP-276 · Idempotencia al intentar dar de baja un paciente ya dado de baja', async () => {
    const mgr = await token(EMAIL.manager);
    const id = petId(PAC.nubeBaja);
    const res = await api('PATCH', `/pets/${id}/deactivate`, {
      token: mgr,
      body: { reason: 'Segundo intento de baja' },
    });
    expect(res.status).toBe(409);
    expect(petStatus(PAC.nubeBaja)).toBe('DEACTIVATED');
    addApiEvidenceCheck('Conflicto 409 en paciente ya dado de baja', res.status === 409, res.body);
  });

  it('CP-277 · Manejo controlado de ID de paciente inexistente (404) y mal formado (400)', async () => {
    const mgr = await token(EMAIL.manager);
    const notFound = await api('PATCH', `/pets/${UUID0}/deactivate`, {
      token: mgr,
      body: { reason: 'Prueba UUID inexistente' },
    });
    const badId = await api('PATCH', '/pets/abc-123/deactivate', {
      token: mgr,
      body: { reason: 'Prueba ID mal formado' },
    });
    expect(notFound.status).toBe(404);
    expect(badId.status).toBe(400);
    addApiEvidenceCheck('404 inexistente y 400 mal formado', true, { notFound: notFound.status, badId: badId.status });
  });

  it('CP-278 · Bloqueo de edición y reactivación en paciente dado de baja', async () => {
    const mgr = await token(EMAIL.manager);
    const id = petId(PAC.nubeBaja);
    const edit = await api('PATCH', `/pets/${id}`, { token: mgr, body: { name: 'Intento Editar' } });
    const activate = await api('PATCH', `/pets/${id}/activate`, { token: mgr });
    expect(edit.status).toBe(409);
    expect([400, 409]).toContain(activate.status);
    expect(petStatus(PAC.nubeBaja)).toBe('DEACTIVATED');
    addApiEvidenceCheck('Edición y reactivación bloqueadas en paciente dado de baja', true, { edit: edit.status, activate: activate.status });
  });

  it('CP-280 · Trazabilidad y auditoría completa de la baja en PostgreSQL', async () => {
    const mgr = await token(EMAIL.manager);
    const id = petId(PAC.milo);
    const before = auditCount(`module = 'Pacientes' AND affected_record LIKE '%${PAC.milo}%'`);
    const res = await api('PATCH', `/pets/${id}/deactivate`, {
      token: mgr,
      body: { reason: 'Fallecimiento por causas naturales' },
    });
    expect(res.status).toBe(200);
    expect(petStatus(PAC.milo)).toBe('DEACTIVATED');
    const after = auditCount(`module = 'Pacientes' AND affected_record LIKE '%${PAC.milo}%'`);
    expect(after).toBe(before + 1);
    const reason = psql(`SELECT deactivation_reason FROM patients WHERE id = ${literal(id)}`);
    expect(reason).toBe('Fallecimiento por causas naturales');
    addApiEvidenceCheck('Estado DEACTIVATED, motivo y auditoría registrados', true, { before, after, reason });
  });

  it('CP-281 · Restricción de acceso por rol (RBAC) en baja de paciente', async () => {
    const id = petId(PAC.milo);
    const denied = [EMAIL.receptionist, EMAIL.technician, EMAIL.cashier, EMAIL.warehouse, EMAIL.admin];
    for (const email of denied) {
      const r = await api('PATCH', `/pets/${id}/deactivate`, {
        token: await token(email),
        body: { reason: 'Intento sin permiso' },
      });
      expect(r.status, `${email} no debe poder dar de baja`).toBe(403);
    }
    expect(petStatus(PAC.milo)).toBe('ACTIVE');
  });

  it('CP-282 · Rechazo de baja sin autenticación válida (401)', async () => {
    await expectUnauthorized('PATCH', `/pets/${petId(PAC.milo)}/deactivate`, { reason: 'Sin sesión' });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-29 · Registrar historia clínica
// ═════════════════════════════════════════════════════════════════════════════
describe('HU-29 · Registrar historia clínica', () => {
  it('CP-290 · Rechazar símbolos prohibidos en Antecedentes (DEF-S3-05)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const res = await api('POST', `/pets/${petId(PAC.milo)}/clinical-history`, {
      token: vet,
      body: {
        antecedents: "Alergia 'grave'; -- #test",
        currentStatus: 'Paciente estable en consulta',
      },
    });
    expect(res.status).toBe(400);
  });

  it('CP-291 · Rechazar texto compuesto únicamente por números en Antecedentes (DEF-S3-06)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const res = await api('POST', `/pets/${petId(PAC.milo)}/clinical-history`, {
      token: vet,
      body: {
        antecedents: '123456789012345',
        currentStatus: 'Paciente estable en consulta',
      },
    });
    expect(res.status).toBe(400);
  });

  it('CP-294 · Impedir registro de historia clínica en paciente Inactivo o De baja', async () => {
    const vet = await token(EMAIL.veterinarian);
    const body = { antecedents: 'Antecedentes válidos para prueba de estado', currentStatus: 'Estado clínico estable' };
    const rInact = await api('POST', `/pets/${petId(PAC.nubeInactiva)}/clinical-history`, { token: vet, body });
    const rBaja = await api('POST', `/pets/${petId(PAC.nubeBaja)}/clinical-history`, { token: vet, body });
    expect(rInact.status).toBe(409);
    expect(rBaja.status).toBe(409);
  });

  it('CP-295 · Rechazo de manipulación de número de historia, fecha y usuario en API', async () => {
    const vet = await token(EMAIL.veterinarian);
    const res = await api('POST', `/pets/${petId(PAC.milo)}/clinical-history`, {
      token: vet,
      body: {
        antecedents: 'Antecedentes válidos con campos extra',
        currentStatus: 'Estado clínico estable',
        historyNumber: 'HC-999999',
        createdById: UUID0,
        createdAt: '2020-01-01T00:00:00Z',
      },
    });
    expect(res.status).toBe(400);
  });

  it('CP-296 · Trazabilidad y auditoría de historia clínica en PostgreSQL', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = petId(PAC.milo);
    const res = await api('POST', `/pets/${id}/clinical-history`, {
      token: vet,
      body: {
        antecedents: 'Alergia leve a pulgas controlada con pipeta mensual.',
        currentStatus: 'Paciente activo y estable en revisión.',
      },
    });
    expect(res.status).toBe(201);
    const hcCount = psqlNumber(`SELECT count(*) FROM clinical_histories WHERE patient_id = ${literal(id)}`);
    expect(hcCount).toBe(1);
    const logs = psqlNumber(`SELECT count(*) FROM audit_logs WHERE module = 'Historia clínica'`);
    expect(logs).toBeGreaterThanOrEqual(1);
  });

  it('CP-297 · Doble envío concurrente devuelve 201 y 409 Conflict sin duplicar (DEF-S3-09)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = petId(PAC.rocky);
    const body = {
      antecedents: 'Prueba concurrencia historia clínica simultánea.',
      currentStatus: 'Estado estable para prueba.',
    };
    const [r1, r2] = await Promise.all([
      api('POST', `/pets/${id}/clinical-history`, { token: vet, body }),
      api('POST', `/pets/${id}/clinical-history`, { token: vet, body }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
    const hcCount = psqlNumber(`SELECT count(*) FROM clinical_histories WHERE patient_id = ${literal(id)}`);
    expect(hcCount).toBe(1);
  });

  it('CP-298 · Rechazar etiquetas HTML/JS (<script>) en antecedentes (DEF-S3-10)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const res = await api('POST', `/pets/${petId(PAC.toby)}/clinical-history`, {
      token: vet,
      body: {
        antecedents: '<script>alert(1)</script> alergia severa',
        currentStatus: 'Paciente estable en consulta',
      },
    });
    expect(res.status).toBe(400);
  });

  it('CP-299 · Denegar registro de historia clínica a roles distintos de Veterinario', async () => {
    const id = petId(PAC.milo);
    const body = { antecedents: 'Antecedente válido para prueba RBAC', currentStatus: 'Estado clínico estable' };
    const denied = [EMAIL.receptionist, EMAIL.technician, EMAIL.manager, EMAIL.admin, EMAIL.cashier, EMAIL.warehouse];
    for (const email of denied) {
      const r = await api('POST', `/pets/${id}/clinical-history`, { token: await token(email), body });
      expect(r.status, `${email} no debe crear historia clínica`).toBe(403);
    }
  });

  it('CP-300 · Rechazo de creación de historia clínica sin sesión válida (401)', async () => {
    await expectUnauthorized('POST', `/pets/${petId(PAC.milo)}/clinical-history`, {
      antecedents: 'Sin token válido para historia clínica',
      currentStatus: 'Estado válido',
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-37 · Registrar tipo de procedimiento clínico
// ═════════════════════════════════════════════════════════════════════════════
describe('HU-37 · Registrar tipo de procedimiento clínico', () => {
  it('CP-307 · Impedir tipos de procedimiento duplicados que solo difieren en tildes (DEF-S3-11)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const r1 = await api('POST', '/procedure-types', {
      token: vet,
      body: { name: 'Radiología QA', description: 'Diagnóstico por imágenes' },
    });
    const r2 = await api('POST', '/procedure-types', {
      token: vet,
      body: { name: 'Radiologia QA', description: 'Duplicado sin tilde' },
    });
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(409);
  });

  it('CP-308 · Rechazar exceso de longitud y etiquetas HTML/JS en nombre (DEF-S3-12)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const rLong = await api('POST', '/procedure-types', { token: vet, body: { name: 'A'.repeat(150) } });
    const rXss = await api('POST', '/procedure-types', { token: vet, body: { name: '<script>alert(1)</script>' } });
    expect(rLong.status).toBe(400);
    expect(rXss.status).toBe(400);
  });

  it('CP-309 · Doble envío simultáneo de tipo de procedimiento devuelve 201 y 409', async () => {
    const vet = await token(EMAIL.veterinarian);
    const body = { name: 'Odontología Concurrente QA', description: 'Dental' };
    const [r1, r2] = await Promise.all([
      api('POST', '/procedure-types', { token: vet, body }),
      api('POST', '/procedure-types', { token: vet, body }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
    const count = psqlNumber(`SELECT count(*) FROM procedure_types WHERE name = ${literal(body.name)}`);
    expect(count).toBe(1);
  });

  it('CP-311 · Auditoría de creación de tipo de procedimiento en PostgreSQL', async () => {
    const vet = await token(EMAIL.veterinarian);
    const name = 'Cardiología QA';
    const res = await api('POST', '/procedure-types', { token: vet, body: { name, description: 'Estudios cardíacos' } });
    expect(res.status).toBe(201);
    const logs = psqlNumber(
      `SELECT count(*) FROM audit_logs WHERE module = 'Tipos de procedimiento' AND affected_record = ${literal(name)}`,
    );
    expect(logs).toBe(1);
  });

  it('CP-312 · RBAC creación de tipos: solo Gerente y Veterinario (DEF-S3-13)', async () => {
    const denied = [EMAIL.admin, EMAIL.technician, EMAIL.receptionist, EMAIL.cashier, EMAIL.warehouse];
    for (const email of denied) {
      const r = await api('POST', '/procedure-types', {
        token: await token(email),
        body: { name: `Tipo Denegado ${email}` },
      });
      expect(r.status, `${email} no debe crear tipos de procedimiento`).toBe(403);
    }
    const rMgr = await api('POST', '/procedure-types', { token: await token(EMAIL.manager), body: { name: 'Tipo Gerente QA' } });
    const rVet = await api('POST', '/procedure-types', { token: await token(EMAIL.veterinarian), body: { name: 'Tipo Vet QA' } });
    expect(rMgr.status).toBe(201);
    expect(rVet.status).toBe(201);
  });

  it('CP-313 · Rechazo de creación de tipo de procedimiento sin token válido (401)', async () => {
    await expectUnauthorized('POST', '/procedure-types', { name: 'Sin Token QA' });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-38 · Inactivar / reactivar tipo de procedimiento clínico
// ═════════════════════════════════════════════════════════════════════════════
describe('HU-38 · Inactivar tipo de procedimiento clínico', () => {
  it('CP-317 · Prevención de re-inactivación de un tipo ya inactivo (409)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = procedureTypeIdByName('Tipo QA Inactivo');
    const res = await api('PATCH', `/procedure-types/${id}/inactivate`, { token: vet });
    expect(res.status).toBe(409);
  });

  it('CP-318 · Prevención de re-activación redundante de un tipo ya activo (409)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = procedureTypeIdByName('Cirugía QA');
    const res = await api('PATCH', `/procedure-types/${id}/activate`, { token: vet });
    expect(res.status).toBe(409);
  });

  it('CP-319 · Manejo controlado con ID inexistente (404) y mal formado (400)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const notFound = await api('PATCH', `/procedure-types/${UUID0}/inactivate`, { token: vet });
    const badId = await api('PATCH', '/procedure-types/no-es-uuid/inactivate', { token: vet });
    expect(notFound.status).toBe(404);
    expect(badId.status).toBe(400);
  });

  it('CP-323 · Auditoría de inactivación y reactivación de tipo de procedimiento en PostgreSQL', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = procedureTypeIdByName('Cirugía QA');
    const rInact = await api('PATCH', `/procedure-types/${id}/inactivate`, { token: vet });
    const rAct = await api('PATCH', `/procedure-types/${id}/activate`, { token: vet });
    expect(rInact.status).toBe(200);
    expect(rAct.status).toBe(200);
    const inactLogs = auditCount(`module = 'Tipos de procedimiento' AND action = 'Inactivar' AND affected_record = 'Cirugía QA'`);
    const actLogs = auditCount(`module = 'Tipos de procedimiento' AND action = 'Activar' AND affected_record = 'Cirugía QA'`);
    expect(inactLogs).toBeGreaterThanOrEqual(1);
    expect(actLogs).toBeGreaterThanOrEqual(1);
  });

  it('CP-324 · Doble PATCH /inactivate concurrente devuelve 200 y 409 Conflict (DEF-S3-14)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = procedureTypeIdByName('Cirugía QA');
    const [r1, r2] = await Promise.all([
      api('PATCH', `/procedure-types/${id}/inactivate`, { token: vet }),
      api('PATCH', `/procedure-types/${id}/inactivate`, { token: vet }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([200, 409]);
  });

  it('CP-325 · RBAC inactivación de tipos: solo Gerente y Veterinario (DEF-S3-15)', async () => {
    const id = procedureTypeIdByName('Cirugía QA');
    const denied = [EMAIL.admin, EMAIL.technician, EMAIL.receptionist, EMAIL.cashier, EMAIL.warehouse];
    for (const email of denied) {
      const r = await api('PATCH', `/procedure-types/${id}/inactivate`, { token: await token(email) });
      expect(r.status, `${email} no debe inactivar tipos de procedimiento`).toBe(403);
    }
  });

  it('CP-326 · Rechazo de cambio de estado sin autenticación válida (401)', async () => {
    await expectUnauthorized('PATCH', `/procedure-types/${procedureTypeIdByName('Cirugía QA')}/inactivate`);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-39 · Registrar procedimiento clínico
// ═════════════════════════════════════════════════════════════════════════════
describe('HU-39 · Registrar procedimiento clínico', () => {
  it('CP-333 · Validar límite máximo razonable en precio base (DEF-S3-16)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const typeId = procedureTypeIdByName('Cirugía QA');
    const rHuge = await api('POST', '/procedures', {
      token: vet,
      body: { name: 'Proc Precio Extremo QA', procedureTypeId: typeId, basePrice: 999999.99, requiresHospitalization: false },
    });
    const rOver = await api('POST', '/procedures', {
      token: vet,
      body: { name: 'Proc Sobre Tope QA', procedureTypeId: typeId, basePrice: 10000.01, requiresHospitalization: false },
    });
    expect(rHuge.status).toBe(400);
    expect(rOver.status).toBe(400);
  });

  it('CP-337 · Impedir procedimientos duplicados dentro del mismo tipo que solo difieren en tildes (DEF-S3-17)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const typeId = procedureTypeIdByName('Cirugía QA');
    const r1 = await api('POST', '/procedures', {
      token: vet,
      body: { name: 'Ecografía Abdominal Retest', procedureTypeId: typeId, basePrice: 45, requiresHospitalization: false },
    });
    const r2 = await api('POST', '/procedures', {
      token: vet,
      body: { name: 'Ecografia Abdominal Retest', procedureTypeId: typeId, basePrice: 45, requiresHospitalization: false },
    });
    expect(r1.status).toBe(201);
    expect(r2.status).toBe(409);
  });

  it('CP-339 · Rechazo al asociar un Tipo de Procedimiento Inactivo (409)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const inactiveTypeId = procedureTypeIdByName('Tipo QA Inactivo');
    const res = await api('POST', '/procedures', {
      token: vet,
      body: { name: 'Proc Tipo Inactivo QA', procedureTypeId: inactiveTypeId, basePrice: 40, requiresHospitalization: false },
    });
    expect(res.status).toBe(409);
  });

  it('CP-340 · Atomicidad: insumo inexistente no deja procedimiento huérfano en BD', async () => {
    const vet = await token(EMAIL.veterinarian);
    const typeId = procedureTypeIdByName('Cirugía QA');
    const prodId = psql(`SELECT id FROM products WHERE is_active = true LIMIT 1`);
    const name = 'Procedimiento Atómico QA';
    const res = await api('POST', '/procedures', {
      token: vet,
      body: {
        name,
        procedureTypeId: typeId,
        basePrice: 80,
        requiresHospitalization: false,
        supplies: [
          { productId: prodId, quantity: 1 },
          { productId: UUID0, quantity: 1 },
        ],
      },
    });
    expect([400, 404, 409]).toContain(res.status);
    expect(psqlNumber(`SELECT count(*) FROM procedures WHERE name = ${literal(name)}`)).toBe(0);
  });

  it('CP-341 · Rechazar descripción > 2000 chars y etiquetas HTML/JS (DEF-S3-18)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const typeId = procedureTypeIdByName('Cirugía QA');
    const rLong = await api('POST', '/procedures', {
      token: vet,
      body: { name: 'Proc Largo QA', procedureTypeId: typeId, basePrice: 30, description: 'X'.repeat(2005), requiresHospitalization: false },
    });
    const rXss = await api('POST', '/procedures', {
      token: vet,
      body: { name: 'Proc XSS QA', procedureTypeId: typeId, basePrice: 30, description: '<script>alert(1)</script>', requiresHospitalization: false },
    });
    expect(rLong.status).toBe(400);
    expect(rXss.status).toBe(400);
  });

  it('CP-342 · Doble envío concurrente de procedimiento no duplica registro (201 + 409)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const typeId = procedureTypeIdByName('Cirugía QA');
    const body = { name: 'Electrocardiograma Concurrente QA', procedureTypeId: typeId, basePrice: 55, requiresHospitalization: false };
    const [r1, r2] = await Promise.all([
      api('POST', '/procedures', { token: vet, body }),
      api('POST', '/procedures', { token: vet, body }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
    expect(psqlNumber(`SELECT count(*) FROM procedures WHERE name = ${literal(body.name)}`)).toBe(1);
  });

  it('CP-343 · RBAC creación de procedimientos: solo Gerente y Veterinario (DEF-S3-19)', async () => {
    const typeId = procedureTypeIdByName('Cirugía QA');
    const denied = [EMAIL.admin, EMAIL.technician, EMAIL.receptionist, EMAIL.cashier, EMAIL.warehouse];
    for (const email of denied) {
      const r = await api('POST', '/procedures', {
        token: await token(email),
        body: { name: `Proc Denegado ${email}`, procedureTypeId: typeId, basePrice: 20, requiresHospitalization: false },
      });
      expect(r.status, `${email} no debe crear procedimientos`).toBe(403);
    }
    const rMgr = await api('POST', '/procedures', {
      token: await token(EMAIL.manager),
      body: { name: 'Proc Gerente QA', procedureTypeId: typeId, basePrice: 25, requiresHospitalization: false },
    });
    const rVet = await api('POST', '/procedures', {
      token: await token(EMAIL.veterinarian),
      body: { name: 'Proc Vet QA', procedureTypeId: typeId, basePrice: 25, requiresHospitalization: false },
    });
    expect(rMgr.status).toBe(201);
    expect(rVet.status).toBe(201);
  });

  it('CP-344 · Rechazo de registro de procedimiento sin token JWT válido (401)', async () => {
    await expectUnauthorized('POST', '/procedures', {
      name: 'Sin Token QA',
      procedureTypeId: procedureTypeIdByName('Cirugía QA'),
      basePrice: 20,
      requiresHospitalization: false,
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// HU-23 · Consultar vacunaciones de un paciente
// ═════════════════════════════════════════════════════════════════════════════
describe('HU-23 · Consultar vacunaciones de un paciente', () => {
  it('CP-351 · Bloquear edición de vacunación Anulada por API (409) (DEF-S3-21)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = petId(PAC.milo);
    const vetId = userIdByEmail(EMAIL.veterinarian);
    const vaccId = psql(
      `INSERT INTO vaccinations (id, patient_id, vaccine_id, vaccine_name, laboratory, lot, dose_amount, dose_unit, application_date, applied_by_id, status, void_reason, voided_at)
       VALUES (gen_random_uuid(), ${literal(id)}::uuid, 'static-rabia', 'Rabia', 'Zoetis', 'VOID-1', 1, 'ML', '2026-11-15', ${literal(vetId)}::uuid, 'VOIDED', 'Error de registro', NOW())
       RETURNING id`,
    ).split('\n')[0].trim();
    const res = await api('PUT', `/pets/${id}/vaccinations/${vaccId}`, {
      token: vet,
      body: { applicationDate: '15-11-2026', vaccineId: 'static-rabia', lot: 'VOID-2', dose: '2 ml' },
    });
    expect(res.status).toBe(409);
  });

  it('CP-352 · Consulta de vacunaciones permitida en pacientes Inactivo y De baja', async () => {
    const vet = await token(EMAIL.veterinarian);
    const rInact = await api('GET', `/pets/${petId(PAC.nubeInactiva)}/vaccinations`, { token: vet });
    const rBaja = await api('GET', `/pets/${petId(PAC.nubeBaja)}/vaccinations`, { token: vet });
    expect(rInact.status).toBe(200);
    expect(rBaja.status).toBe(200);
  });

  it('CP-353 · Aislamiento de vacunaciones entre pacientes y rechazo 404 para ID inexistente', async () => {
    const vet = await token(EMAIL.veterinarian);
    const idA = petId(PAC.milo);
    const idB = petId(PAC.rocky);
    const vetId = userIdByEmail(EMAIL.veterinarian);
    psql(
      `INSERT INTO vaccinations (id, patient_id, vaccine_id, vaccine_name, laboratory, lot, dose_amount, dose_unit, application_date, applied_by_id, status)
       VALUES (gen_random_uuid(), ${literal(idA)}::uuid, 'static-rabia', 'Rabia Aislada QA', 'Zoetis', 'AIS-1', 1, 'ML', '2026-05-10', ${literal(vetId)}::uuid, 'ACTIVE')`,
    );
    const rA = await api('GET', `/pets/${idA}/vaccinations`, { token: vet });
    const rB = await api('GET', `/pets/${idB}/vaccinations`, { token: vet });
    const r404 = await api('GET', `/pets/${UUID0}/vaccinations`, { token: vet });
    expect(rA.status).toBe(200);
    expect((rA.body?.data ?? []).some((v: any) => v.vaccineName === 'Rabia Aislada QA')).toBe(true);
    expect(rB.status).toBe(200);
    expect((rB.body?.data ?? []).some((v: any) => v.vaccineName === 'Rabia Aislada QA')).toBe(false);
    expect(r404.status).toBe(404);
  });

  it('CP-354 · Desempeño con 50 vacunaciones en un mismo paciente (< 2000 ms)', async () => {
    const vet = await token(EMAIL.veterinarian);
    const id = petId(PAC.nube);
    const vetId = userIdByEmail(EMAIL.veterinarian);
    psql(
      `INSERT INTO vaccinations (id, patient_id, vaccine_id, vaccine_name, laboratory, lot, dose_amount, dose_unit, application_date, applied_by_id, status)
       SELECT gen_random_uuid(), ${literal(id)}::uuid, 'static-rabia', 'Vacuna Carga ' || g, 'Zoetis', 'LOT-' || g, 1, 'ML',
              DATE '2026-01-01' + (g * INTERVAL '1 day'), ${literal(vetId)}::uuid, 'ACTIVE'
       FROM generate_series(1, 50) AS g`,
    );
    const started = Date.now();
    const res = await api('GET', `/pets/${id}/vaccinations`, { token: vet });
    const elapsed = Date.now() - started;
    expect(res.status).toBe(200);
    expect((res.body?.data ?? []).length).toBeGreaterThanOrEqual(50);
    expect(elapsed).toBeLessThan(2000);
    addApiEvidenceCheck(`50 vacunaciones consultadas en ${elapsed} ms`, elapsed < 2000, { count: res.body?.data?.length, elapsed });
  });

  it('CP-356 · Restringir consulta de vacunaciones a roles no autorizados (403)', async () => {
    const id = petId(PAC.michi);
    const denied = [EMAIL.receptionist, EMAIL.manager, EMAIL.cashier, EMAIL.warehouse, EMAIL.admin];
    for (const email of denied) {
      const r = await api('GET', `/pets/${id}/vaccinations`, { token: await token(email) });
      expect(r.status, `${email} no debe consultar vacunaciones`).toBe(403);
    }
    const rTec = await api('GET', `/pets/${id}/vaccinations`, { token: await token(EMAIL.technician) });
    expect(rTec.status).toBe(200);
  });

  it('CP-357 · Rechazo de consulta de vacunaciones sin sesión válida (401)', async () => {
    await expectUnauthorized('GET', `/pets/${petId(PAC.michi)}/vaccinations`);
  });
});
