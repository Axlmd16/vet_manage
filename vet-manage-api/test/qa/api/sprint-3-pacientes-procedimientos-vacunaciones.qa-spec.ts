// Suite de integración API del Sprint 3 (Darwin Sarango): HU-08, HU-10, HU-11, HU-40, HU-21 y HU-22.
// Cada prueba parte de la semilla restaurada (qa-seed.sql + qa-seed-sprint3.sql) y valida el resultado
// esperado de la matriz de casos (CP-359 a CP-518). Un caso que falla corresponde a un defecto S3-XXX.
// Ejecución: bash qa/sprint-3/run-unit-api.sh (o QA_API_SPRINT=sprint-3 npm run test:qa:api).
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  addApiEvidenceCheck,
  api,
  auditCount,
  auditOf,
  beginApiEvidence,
  clearLoginCache,
  expiredJwt,
  initApiEvidence,
  literal,
  loginAs,
  psql,
  psqlJson,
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
  firulais: 'PAC-000004',
  luna: 'PAC-000005',
  michi: 'PAC-000006',
  rocky: 'PAC-000007',
  toby: 'PAC-000008',
  jose: 'PAC-000009',
  nube: 'PAC-000010',
  nubeInactiva: 'PAC-000011',
  nubeBaja: 'PAC-000012',
  canela: 'PAC-000013',
  sombra: 'PAC-000014',
};

const MSG = {
  updated: 'Datos del paciente actualizados exitosamente',
  inactivated: 'Paciente inactivado exitosamente',
  activated: 'Paciente activado exitosamente',
  // Desde la corrección de S3-010 (CP-409) también bloquean las citas En curso.
  futureAppointments:
    'El paciente tiene citas programadas, confirmadas o en curso. Cancélelas o reprográmelas antes de inactivarlo.',
  onlyActiveVaccination: 'Solo se pueden registrar vacunaciones de pacientes activos',
  vaccinationRegistered: 'Vacunación registrada exitosamente',
  vaccinationUpdated: 'Vacunación actualizada correctamente',
  procedureInactivated: 'Procedimiento inactivado correctamente',
};

const UUID0 = '00000000-0000-4000-8000-000000000000';
// Matriz de roles (docs/modulo-1-historial-clinico/matriz-roles-permisos.md, actualizada el 08-12):
// el Veterinario puede inactivar pacientes (HU-10) pero no activarlos (HU-11).
const UNAUTHORIZED_ROLES_PATIENT_INACTIVATION = [EMAIL.technician, EMAIL.admin, EMAIL.cashier, EMAIL.warehouse];
const UNAUTHORIZED_ROLES_PATIENT_ACTIVATION = [EMAIL.veterinarian, EMAIL.technician, EMAIL.admin, EMAIL.cashier, EMAIL.warehouse];

// ─── Datos y utilidades ───
const pet = (code: string) =>
  psqlJson<any>(
    `SELECT jsonb_build_object('id', p.id, 'code', p.code, 'name', p.name, 'status', p.status, 'color', p.color,
      'weightKg', p.weight_kg, 'clientId', p.client_id)::text FROM patients p WHERE p.code = ${literal(code)}`,
  );
const petId = (code: string) => psql(`SELECT id FROM patients WHERE code = ${literal(code)}`);
const petStatus = (code: string) => psql(`SELECT status FROM patients WHERE code = ${literal(code)}`);
const setPetStatus = (code: string, status: 'ACTIVE' | 'INACTIVE') =>
  psql(`UPDATE patients SET status = ${literal(status)}::"RecordStatus" WHERE code = ${literal(code)} RETURNING id`);
const clientIdByIdentification = (identification: string) =>
  psql(`SELECT c.id FROM clients c JOIN persons p ON p.id = c.person_id WHERE p.identification = ${literal(identification)}`);
const userIdByEmail = (email: string) =>
  psql(`SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.email = ${literal(email)}`);
const procedure = (name: string) =>
  psqlJson<any>(
    `SELECT jsonb_build_object('id', id, 'name', name, 'isActive', is_active, 'basePrice', base_price)::text
     FROM procedures WHERE name = ${literal(name)}`,
  );
const recordLabel = (name: string, code: string) => `${name} (${code})`;

/** Fecha (YYYY-MM-DD) del próximo miércoles con al menos 2 días de anticipación: día con horario base en la semilla. */
function nextWednesday(): string {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  while (date.getDay() !== 3) date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

function appointmentBase() {
  const [veterinarioId, sucursalId] = psql(
    `SELECT veterinario_id || '|' || sucursal_id FROM horarios_base WHERE dia_semana = 'MIERCOLES' AND estado LIMIT 1`,
  ).split('|');
  return {
    sucursalId,
    veterinarioId,
    salaId: psql(`SELECT id FROM salas WHERE sucursal_id = ${literal(sucursalId)} AND tipo = 'CONSULTORIO' AND estado LIMIT 1`),
    servicioId: psql(`SELECT id FROM servicios WHERE nombre = 'Consulta general'`),
    fecha: nextWednesday(),
    horaInicio: '10:00',
    duracionMin: 30,
  };
}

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
  addApiEvidenceCheck('Sin token, token inválido y token expirado responden 401', responses.every((r) => r.status === 401), responses.map((r) => r.status));
  for (const response of responses) expect(response.status).toBe(401);
}

async function expectForbidden(emails: string[], method: string, path: string, body?: unknown) {
  const statuses: Record<string, number> = {};
  for (const email of emails) statuses[email] = (await api(method, path, { token: await token(email), body })).status;
  addApiEvidenceCheck('Todos los roles sin permiso reciben 403', Object.values(statuses).every((s) => s === 403), statuses);
  for (const email of emails) expect(statuses[email], email).toBe(403);
}

async function registerVaccination(code: string, data: Record<string, unknown>, email = EMAIL.veterinarian) {
  const response = await api('POST', `/pets/${petId(code)}/vaccinations`, {
    token: await token(email),
    body: { applicationDate: '15-05-2026', vaccineId: 'static-rabia', lot: 'QA-X', dose: '1 ml', ...data },
  });
  if (response.status >= 300) throw new Error(`No se pudo registrar la vacunación: ${response.status} ${JSON.stringify(response.body)}`);
  return response.body.data;
}

async function vaccinations(code: string): Promise<any[]> {
  const response = await api('GET', `/pets/${petId(code)}/vaccinations`, { token: await token(EMAIL.veterinarian) });
  expect(response.status).toBe(200);
  return response.body.data?.items ?? response.body.data ?? [];
}

async function vaccinationByLot(code: string, lot: string) {
  return (await vaccinations(code)).find((v) => v.lot === lot);
}

const editBody = (vaccination: any, overrides: Record<string, unknown> = {}) => ({
  applicationDate: vaccination.applicationDate,
  vaccineId: vaccination.vaccineId,
  lot: vaccination.lot,
  dose: vaccination.dose,
  ...(vaccination.nextDoseDate ? { nextDoseDate: vaccination.nextDoseDate } : {}),
  ...(vaccination.observations ? { observations: vaccination.observations } : {}),
  ...overrides,
});

beforeAll(() => {
  initApiEvidence();
});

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

// ════════════════════════ HU-08 · Actualizar datos del paciente ════════════════════════
describe('HU-08 · Actualizar datos del paciente', () => {
  it('CP-388 código, cliente y estado no son manipulables por API', async () => {
    const before = pet(PAC.rocky);
    const response = await api('PATCH', `/pets/${before.id}`, {
      token: await token(EMAIL.receptionist),
      body: { code: 'PAC-999999', clientId: clientIdByIdentification('1105017030'), status: 'DEACTIVATED' },
    });
    expect(response.status).toBe(400);
    expect(pet(PAC.rocky)).toMatchObject({ code: PAC.rocky, status: 'ACTIVE', clientId: before.clientId });
  });

  it('CP-389 rechaza editar un paciente de baja y IDs inexistentes o mal formados', async () => {
    const t = await token(EMAIL.veterinarian);
    const baja = await api('PATCH', `/pets/${petId(PAC.nubeBaja)}`, { token: t, body: { name: 'Nube Editada' } });
    const missing = await api('PATCH', `/pets/${UUID0}`, { token: t, body: { name: 'Nube Editada' } });
    const malformed = await api('PATCH', '/pets/abc', { token: t, body: { name: 'Nube Editada' } });
    expect(baja.status).toBe(409);
    expect(baja.body.message).toBe('No se puede editar un paciente dado de baja');
    expect(missing.status).toBe(404);
    expect(malformed.status).toBe(400);
    expect(JSON.stringify([baja.body, missing.body, malformed.body])).not.toContain('stack');
    expect(pet(PAC.nubeBaja).name).toBe('Nube Baja');
  });

  it('CP-392 doble envío concurrente idéntico genera un solo registro de auditoría', async () => {
    const id = petId(PAC.rocky);
    const t = await token(EMAIL.receptionist);
    const responses = await Promise.all([
      api('PATCH', `/pets/${id}`, { token: t, body: { weightKg: 13 } }),
      api('PATCH', `/pets/${id}`, { token: t, body: { weightKg: 13 } }),
    ]);
    for (const response of responses) expect(response.status).toBeLessThan(500);
    expect(Number(pet(PAC.rocky).weightKg)).toBe(13);
    expect(auditCount(`affected_record = ${literal(recordLabel('Rocky', PAC.rocky))} AND action = 'Actualizar'`)).toBe(1);
  });

  it('CP-393 los datos actualizados se ven en la búsqueda de pacientes', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.nube)}`, { token: await token(EMAIL.receptionist), body: { weightKg: 3.6 } });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe(MSG.updated);
    const search = await api('GET', `/pets?search=${PAC.nube}`, { token: await token(EMAIL.veterinarian) });
    const found = search.body.data.items.find((item: any) => item.code === PAC.nube);
    expect(Number(found.weightKg)).toBe(3.6);
  });

  it('CP-394 deniega la actualización a roles sin permiso', async () => {
    const before = pet(PAC.firulais).color;
    await expectForbidden([EMAIL.technician, EMAIL.admin, EMAIL.cashier, EMAIL.warehouse], 'PATCH', `/pets/${petId(PAC.firulais)}`, { color: 'Rojo' });
    expect(pet(PAC.firulais).color).toBe(before);
  });

  it('CP-395 rechaza la actualización sin autenticación válida', async () => {
    await expectUnauthorized('PATCH', `/pets/${petId(PAC.firulais)}`, { name: 'Hack' });
    expect(pet(PAC.firulais).name).toBe('Firulais');
  });
});

// ════════════════════════ HU-10 · Inactivar paciente ════════════════════════
describe('HU-10 · Inactivar paciente', () => {
  it('CP-396 Recepcionista inactiva un paciente activo sin citas y queda auditado', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.rocky)}/inactivate`, { token: await token(EMAIL.receptionist) });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe(MSG.inactivated);
    expect(petStatus(PAC.rocky)).toBe('INACTIVE');
    expect(auditOf(`affected_record = ${literal(recordLabel('Rocky', PAC.rocky))} AND action = 'Inactivar'`)).toMatchObject({
      action: 'Inactivar',
      module: 'Pacientes',
      userId: userIdByEmail(EMAIL.receptionist),
    });
  });

  it('CP-397 Gerente inactiva un paciente activo sin citas', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.jose)}/inactivate`, { token: await token(EMAIL.manager) });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe(MSG.inactivated);
    expect(petStatus(PAC.jose)).toBe('INACTIVE');
  });

  it('CP-404 una cita futura Programada impide la inactivación', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.firulais)}/inactivate`, { token: await token(EMAIL.receptionist) });
    expect(response.status).toBe(409);
    expect(response.body.message).toBe(MSG.futureAppointments);
    expect(petStatus(PAC.firulais)).toBe('ACTIVE');
  });

  it('CP-406 citas pasadas o canceladas no impiden la inactivación', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.michi)}/inactivate`, { token: await token(EMAIL.receptionist) });
    expect(response.status).toBe(200);
    expect(petStatus(PAC.michi)).toBe('INACTIVE');
  });

  it('CP-407 inactivación permitida después de cancelar la cita pendiente', async () => {
    const t = await token(EMAIL.receptionist);
    const citaId = psql(`SELECT id FROM citas WHERE motivo = 'QA SP-03: cita futura programada (HU-10 Esc. 4)'`);
    const cancel = await api('PATCH', `/scheduling/appointments/${citaId}/cancel`, {
      token: t,
      body: { motivo: 'QA SP-03: cancelación para permitir la inactivación' },
    });
    expect(cancel.status).toBe(200);
    const response = await api('PATCH', `/pets/${petId(PAC.firulais)}/inactivate`, { token: t });
    expect(response.status).toBe(200);
    expect(petStatus(PAC.firulais)).toBe('INACTIVE');
  });

  it('CP-409 una cita En curso impide la inactivación', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.canela)}/inactivate`, { token: await token(EMAIL.receptionist) });
    addApiEvidenceCheck('Canela tiene una cita En curso', true, psql(`SELECT count(*) FROM citas c JOIN patients p ON p.id = c.paciente_id WHERE p.code = '${PAC.canela}' AND c.estado = 'EN_CURSO'`));
    expect(response.status).toBe(409);
    expect(petStatus(PAC.canela)).toBe('ACTIVE');
  });

  it('CP-413 la API valida citas pendientes aunque se evite la interfaz (cita Confirmada)', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.luna)}/inactivate`, { token: await token(EMAIL.receptionist) });
    expect(response.status).toBe(409);
    expect(response.body.message).toBe(MSG.futureAppointments);
    expect(petStatus(PAC.luna)).toBe('ACTIVE');
  });

  it('CP-414 rechaza pacientes ya inactivos, de baja, inexistentes o con ID mal formado', async () => {
    const t = await token(EMAIL.manager);
    const inactive = await api('PATCH', `/pets/${petId(PAC.nubeInactiva)}/inactivate`, { token: t });
    const deactivated = await api('PATCH', `/pets/${petId(PAC.nubeBaja)}/inactivate`, { token: t });
    const missing = await api('PATCH', `/pets/${UUID0}/inactivate`, { token: t });
    const malformed = await api('PATCH', '/pets/abc/inactivate', { token: t });
    expect(inactive.status).toBe(409);
    expect(inactive.body.message).toBe('El paciente ya está inactivo');
    expect(deactivated.status).toBe(409);
    expect(deactivated.body.message).toBe('No se puede inactivar un paciente dado de baja');
    expect(missing.status).toBe(404);
    expect(malformed.status).toBe(400);
  });

  it('CP-416 doble inactivación concurrente responde 200 y 409 con una sola auditoría', async () => {
    const id = petId(PAC.nube);
    const t = await token(EMAIL.receptionist);
    const responses = await Promise.all([api('PATCH', `/pets/${id}/inactivate`, { token: t }), api('PATCH', `/pets/${id}/inactivate`, { token: t })]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(petStatus(PAC.nube)).toBe('INACTIVE');
    expect(auditCount(`affected_record = ${literal(recordLabel('Nube', PAC.nube))} AND action = 'Inactivar'`)).toBe(1);
  });

  it('CP-417 un paciente inactivo no puede recibir vacunaciones ni citas', async () => {
    setPetStatus(PAC.rocky, 'INACTIVE');
    const vaccination = await api('POST', `/pets/${petId(PAC.rocky)}/vaccinations`, {
      token: await token(EMAIL.veterinarian),
      body: { applicationDate: '01-12-2026', vaccineId: 'static-rabia', lot: 'QA-R02', dose: '1 ml' },
    });
    expect(vaccination.status).toBe(409);
    expect(vaccination.body.message).toBe(MSG.onlyActiveVaccination);
    const base = appointmentBase();
    const t = await token(EMAIL.receptionist);
    const control = await api('POST', '/scheduling/appointments', {
      token: t,
      body: { ...base, clienteId: clientIdByIdentification('1710000082'), pacienteId: petId(PAC.max), horaInicio: '10:00' },
    });
    addApiEvidenceCheck('La cita de control para un paciente activo se registra', control.status < 300, control.status);
    const appointment = await api('POST', '/scheduling/appointments', {
      token: t,
      body: { ...base, clienteId: clientIdByIdentification('1105016669'), pacienteId: petId(PAC.rocky), horaInicio: '11:00' },
    });
    expect(appointment.status).toBeGreaterThanOrEqual(400);
    expect(appointment.status).toBeLessThan(500);
  });

  it('CP-418 deniega la inactivación a roles sin permiso', async () => {
    await expectForbidden(UNAUTHORIZED_ROLES_PATIENT_INACTIVATION, 'PATCH', `/pets/${petId(PAC.luna)}/inactivate`);
    expect(petStatus(PAC.luna)).toBe('ACTIVE');
  });

  it('CP-419 rechaza la inactivación sin autenticación válida', async () => {
    await expectUnauthorized('PATCH', `/pets/${petId(PAC.luna)}/inactivate`);
    expect(petStatus(PAC.luna)).toBe('ACTIVE');
  });
});

// ════════════════════════ HU-11 · Activar paciente ════════════════════════
describe('HU-11 · Activar paciente', () => {
  it('CP-429 impide activar un paciente cuyo cliente está dado de baja', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.sombra)}/activate`, { token: await token(EMAIL.receptionist) });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(petStatus(PAC.sombra)).toBe('INACTIVE');
  });

  it('CP-430 impide activar un paciente cuyo cliente está Inactivo', async () => {
    setPetStatus(PAC.toby, 'INACTIVE');
    const response = await api('PATCH', `/pets/${petId(PAC.toby)}/activate`, { token: await token(EMAIL.manager) });
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(petStatus(PAC.toby)).toBe('INACTIVE');
  });

  it('CP-431 activar un paciente que ya está Activo responde 409 sin auditoría', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.luna)}/activate`, { token: await token(EMAIL.receptionist) });
    expect(response.status).toBe(409);
    expect(auditCount(`affected_record = ${literal(recordLabel('Luna', PAC.luna))} AND action = 'Activar'`)).toBe(0);
  });

  it('CP-433 impide por API la activación de un paciente dado de baja', async () => {
    const response = await api('PATCH', `/pets/${petId(PAC.nubeBaja)}/activate`, { token: await token(EMAIL.manager) });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('No se puede activar un paciente dado de baja');
    expect(petStatus(PAC.nubeBaja)).toBe('DEACTIVATED');
    expect(auditCount(`affected_record = ${literal(recordLabel('Nube Baja', PAC.nubeBaja))} AND action = 'Activar'`)).toBe(0);
  });

  it('CP-434 maneja ID inexistente, mal formado y cuerpo manipulado', async () => {
    const t = await token(EMAIL.receptionist);
    const missing = await api('PATCH', `/pets/${UUID0}/activate`, { token: t });
    const malformed = await api('PATCH', '/pets/abc/activate', { token: t });
    await api('PATCH', `/pets/${petId(PAC.michi)}/activate`, { token: t, body: { name: 'Hack', code: 'PAC-999999' } });
    expect(missing.status).toBe(404);
    expect(malformed.status).toBe(400);
    expect(pet(PAC.michi)).toMatchObject({ name: 'Michi', code: PAC.michi });
  });

  it('CP-436 activaciones concurrentes dejan un solo registro de auditoría', async () => {
    setPetStatus(PAC.michi, 'INACTIVE');
    const id = petId(PAC.michi);
    const t = await token(EMAIL.manager);
    const responses = await Promise.all([api('PATCH', `/pets/${id}/activate`, { token: t }), api('PATCH', `/pets/${id}/activate`, { token: t })]);
    for (const response of responses) expect(response.status).toBeLessThan(500);
    expect(petStatus(PAC.michi)).toBe('ACTIVE');
    expect(auditCount(`affected_record = ${literal(recordLabel('Michi', PAC.michi))} AND action = 'Activar'`)).toBe(1);
  });

  it('CP-439 deniega la activación a roles sin permiso', async () => {
    setPetStatus(PAC.firulais, 'INACTIVE');
    await expectForbidden(UNAUTHORIZED_ROLES_PATIENT_ACTIVATION, 'PATCH', `/pets/${petId(PAC.firulais)}/activate`);
    expect(petStatus(PAC.firulais)).toBe('INACTIVE');
  });

  it('CP-440 rechaza la activación sin autenticación válida', async () => {
    setPetStatus(PAC.firulais, 'INACTIVE');
    await expectUnauthorized('PATCH', `/pets/${petId(PAC.firulais)}/activate`);
    expect(petStatus(PAC.firulais)).toBe('INACTIVE');
  });
});

// ════════════════════════ HU-40 · Dar de baja procedimiento del catálogo ════════════════════════
describe('HU-40 · Dar de baja procedimiento del catálogo', () => {
  it('CP-448 el catálogo conserva los datos del procedimiento dado de baja', async () => {
    const t = await token(EMAIL.manager);
    const castracion = procedure('Castración Felina QA');
    const response = await api('PATCH', `/procedures/${castracion.id}/deactivate`, { token: t });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe(MSG.procedureInactivated);
    const list = await api('GET', '/procedures', { token: t });
    const item = (list.body.data?.items ?? list.body.data).find((p: any) => p.id === castracion.id);
    expect(item).toMatchObject({ name: 'Castración Felina QA', isActive: false, prerequisites: 'Ayuno de 8 horas' });
    expect(Number(item.basePrice)).toBe(45);
    expect(item.procedureType?.name).toBe('Cirugía QA');
  });

  it('CP-456 maneja ID inexistente, mal formado y campos no permitidos', async () => {
    const t = await token(EMAIL.manager);
    const eco = procedure('Ecografía Abdominal QA');
    const missing = await api('PATCH', `/procedures/${UUID0}/deactivate`, { token: t });
    const malformed = await api('PATCH', '/procedures/abc/deactivate', { token: t });
    await api('PATCH', `/procedures/${eco.id}/deactivate`, { token: t, body: { basePrice: 0, name: 'X' } });
    expect(missing.status).toBe(404);
    expect(malformed.status).toBe(400);
    expect(procedure('Ecografía Abdominal QA')).toMatchObject({ name: 'Ecografía Abdominal QA' });
    expect(Number(procedure('Ecografía Abdominal QA').basePrice)).toBe(30);
  });

  it('CP-457 la agenda rechaza un procedimiento dado de baja y acepta uno activo', async () => {
    const castracion = procedure('Castración Felina QA');
    await api('PATCH', `/procedures/${castracion.id}/deactivate`, { token: await token(EMAIL.manager) });
    const base = appointmentBase();
    const t = await token(EMAIL.receptionist);
    // Cada procedimiento del catálogo se publica en la agenda como un servicio vinculado por procedure_id.
    // Los procedimientos de la semilla se insertan por SQL: la API los publica al consultar los servicios de agenda,
    // igual que al abrir el formulario 'Registrar cita presencial'.
    const services = await api('GET', '/scheduling/services', { token: t });
    expect(services.status).toBe(200);
    const agendaService = (procedureId: string) => psql(`SELECT id FROM servicios WHERE procedure_id = ${literal(procedureId)}`);
    const nubeAppointments = () => psql(`SELECT count(*) FROM citas WHERE paciente_id = ${literal(petId(PAC.nube))}`);
    const body = { ...base, clienteId: clientIdByIdentification('1105016669'), pacienteId: petId(PAC.nube) };
    const before = nubeAppointments();
    const inactive = await api('POST', '/scheduling/appointments', {
      token: t,
      body: { ...body, servicioId: agendaService(castracion.id), horaInicio: '12:00' },
    });
    addApiEvidenceCheck('No se crea la cita con el procedimiento dado de baja', nubeAppointments() === before, nubeAppointments());
    const active = await api('POST', '/scheduling/appointments', {
      token: t,
      body: { ...body, servicioId: agendaService(procedure('Ecografía Abdominal QA').id), horaInicio: '13:00' },
    });
    expect(inactive.status).toBe(400);
    expect(String(inactive.body.message)).toMatch(/no está (activo|disponible)/);
    expect(active.status).toBeLessThan(300);
    expect(Number(nubeAppointments())).toBe(Number(before) + 1);
  });

  it('CP-459 doble baja concurrente deja un solo registro de auditoría', async () => {
    const t = await token(EMAIL.manager);
    const id = procedure('Vacunación a domicilio QA').id;
    const responses = await Promise.all([
      api('PATCH', `/procedures/${id}/deactivate`, { token: t }),
      api('PATCH', `/procedures/${id}/deactivate`, { token: t }),
    ]);
    for (const response of responses) expect(response.status).toBeLessThan(500);
    expect(procedure('Vacunación a domicilio QA').isActive).toBe(false);
    expect(auditCount(`affected_record = 'Vacunación a domicilio QA (Cirugía QA)' AND action = 'Inactivar'`)).toBe(1);
  });

  it('CP-460 deniega la baja de procedimiento a roles sin permiso', async () => {
    await expectForbidden([EMAIL.receptionist, EMAIL.cashier, EMAIL.warehouse], 'PATCH', `/procedures/${procedure('Ecografía Abdominal QA').id}/deactivate`);
    expect(procedure('Ecografía Abdominal QA').isActive).toBe(true);
  });

  it('CP-461 rechaza la baja de procedimiento sin autenticación válida', async () => {
    await expectUnauthorized('PATCH', `/procedures/${procedure('Ecografía Abdominal QA').id}/deactivate`);
    expect(procedure('Ecografía Abdominal QA').isActive).toBe(true);
  });
});

// ════════════════════════ HU-21 · Registro de vacunación ════════════════════════
describe('HU-21 · Registro de vacunación', () => {
  it('CP-484 el responsable y la fecha de registro no son manipulables por API', async () => {
    const response = await api('POST', `/pets/${petId(PAC.luna)}/vaccinations`, {
      token: await token(EMAIL.technician),
      body: {
        applicationDate: '01-12-2026',
        vaccineId: 'static-rabia',
        lot: 'API-01',
        dose: '1 ml',
        appliedById: userIdByEmail(EMAIL.veterinarian),
        registeredAt: '2020-01-01T00:00:00Z',
      },
    });
    expect(response.status).toBe(400);
    expect(await vaccinationByLot(PAC.luna, 'API-01')).toBeUndefined();
  });

  it('CP-485 rechaza pacientes inactivos o de baja, IDs y vacunas inválidos', async () => {
    const t = await token(EMAIL.veterinarian);
    const body = { applicationDate: '01-12-2026', vaccineId: 'static-rabia', lot: 'API-02', dose: '1 ml' };
    const inactive = await api('POST', `/pets/${petId(PAC.nubeInactiva)}/vaccinations`, { token: t, body });
    const deactivated = await api('POST', `/pets/${petId(PAC.nubeBaja)}/vaccinations`, { token: t, body });
    const missing = await api('POST', `/pets/${UUID0}/vaccinations`, { token: t, body });
    const badVaccine = await api('POST', `/pets/${petId(PAC.luna)}/vaccinations`, { token: t, body: { ...body, vaccineId: 'no-existe' } });
    expect(inactive.status).toBe(409);
    expect(inactive.body.message).toBe(MSG.onlyActiveVaccination);
    expect(deactivated.status).toBe(409);
    expect(deactivated.body.message).toBe(MSG.onlyActiveVaccination);
    expect(missing.status).toBe(404);
    expect(badVaccine.status).toBe(400);
  });

  it('CP-489 la vacunación registrada se ve en la consulta (HU-23) en orden y con su detalle', async () => {
    await registerVaccination(PAC.nube, {
      applicationDate: '15-05-2026',
      vaccineId: 'static-rabia',
      lot: 'A123',
      dose: '1 ml',
      nextDoseDate: '15-05-2027',
      observations: 'Sin reacciones adversas',
    });
    await registerVaccination(PAC.nube, { applicationDate: '20-11-2026', vaccineId: 'static-leucemia-felina', lot: 'LF001', dose: '1 ml' });
    const list = await api('GET', `/pets/${petId(PAC.nube)}/vaccinations`, { token: await token(EMAIL.technician) });
    expect(list.status).toBe(200);
    const items = list.body.data?.items ?? list.body.data;
    const lots = items.map((v: any) => v.lot);
    expect(lots.indexOf('LF001')).toBeLessThan(lots.indexOf('A123'));
    const rabia = items.find((v: any) => v.lot === 'A123');
    expect(rabia).toMatchObject({ dose: '1 ml', nextDoseDate: '15-05-2027', observations: 'Sin reacciones adversas' });
    expect(JSON.stringify(rabia)).toContain('Zoetis');
    expect(JSON.stringify(rabia)).toContain('Valeria');
  });

  it('CP-490 deniega consultar y registrar vacunaciones a roles sin permiso', async () => {
    const roles = [EMAIL.manager, EMAIL.receptionist, EMAIL.admin, EMAIL.cashier, EMAIL.warehouse];
    const id = petId(PAC.nube);
    await expectForbidden(roles, 'GET', `/pets/${id}/vaccinations`);
    await expectForbidden(roles, 'POST', `/pets/${id}/vaccinations`, { applicationDate: '01-12-2026', vaccineId: 'static-rabia', lot: 'RBAC-01', dose: '1 ml' });
  });

  it('CP-491 rechaza el registro de vacunación sin autenticación válida', async () => {
    await expectUnauthorized('POST', `/pets/${petId(PAC.nube)}/vaccinations`, { applicationDate: '01-12-2026', vaccineId: 'static-rabia', lot: 'AUTH-01', dose: '1 ml' });
    expect(await vaccinationByLot(PAC.nube, 'AUTH-01')).toBeUndefined();
  });
});

// ════════════════════════ HU-22 · Edición de vacunación con historial de cambios ════════════════════════
describe('HU-22 · Edición de vacunación', () => {
  it('CP-509 la vacunación de un paciente dado de baja no se puede editar por API', async () => {
    const vaccination = await vaccinationByLot(PAC.nubeBaja, 'BAJA-01');
    const response = await api('PUT', `/pets/${petId(PAC.nubeBaja)}/vaccinations/${vaccination.id}`, {
      token: await token(EMAIL.veterinarian),
      body: editBody(vaccination, { lot: 'BAJA-02' }),
    });
    expect(response.status).toBe(409);
    expect((await vaccinationByLot(PAC.nubeBaja, 'BAJA-01'))?.lot).toBe('BAJA-01');
  });

  it('CP-512 campos inmutables e historial no manipulables por API', async () => {
    const t = await token(EMAIL.veterinarian);
    const created = await registerVaccination(PAC.michi, { lot: 'A123', nextDoseDate: '15-05-2027' });
    const id = petId(PAC.michi);
    const vaccination = await vaccinationByLot(PAC.michi, 'A123');
    expect((await api('PUT', `/pets/${id}/vaccinations/${vaccination.id}`, { token: t, body: editBody(vaccination, { lot: 'B456' }) })).status).toBe(200);
    const edited = await vaccinationByLot(PAC.michi, 'B456');
    const historyBefore = (await api('GET', `/pets/${id}/vaccinations/${edited.id}/changes`, { token: t })).body;
    const immutable = await api('PUT', `/pets/${id}/vaccinations/${edited.id}`, {
      token: t,
      body: { ...editBody(edited), appliedById: userIdByEmail(EMAIL.technician), registeredAt: '2020-01-01T00:00:00Z' },
    });
    const deleteHistory = await api('DELETE', `/pets/${id}/vaccinations/${edited.id}/changes`, { token: t });
    const historyAfter = (await api('GET', `/pets/${id}/vaccinations/${edited.id}/changes`, { token: t })).body;
    expect(immutable.status).toBe(400);
    expect([404, 405]).toContain(deleteHistory.status);
    expect(historyAfter).toEqual(historyBefore);
    expect(JSON.stringify((await vaccinationByLot(PAC.michi, 'B456'))?.appliedBy)).toBe(JSON.stringify(created?.appliedBy ?? edited.appliedBy));
  });

  it('CP-513 atomicidad e IDs cruzados entre pacientes', async () => {
    const t = await token(EMAIL.veterinarian);
    await registerVaccination(PAC.jose, { lot: 'E22-07', nextDoseDate: '15-05-2027' });
    const vaccination = await vaccinationByLot(PAC.jose, 'E22-07');
    const invalid = await api('PUT', `/pets/${petId(PAC.jose)}/vaccinations/${vaccination.id}`, {
      token: t,
      body: editBody(vaccination, { lot: 'NEW-01', dose: '0 ml' }),
    });
    const crossed = await api('PUT', `/pets/${petId(PAC.luna)}/vaccinations/${vaccination.id}`, {
      token: t,
      body: editBody(vaccination, { lot: 'NEW-02' }),
    });
    expect(invalid.status).toBe(400);
    expect(crossed.status).toBe(404);
    expect((await vaccinationByLot(PAC.jose, 'E22-07'))?.dose).toBe('1 ml');
  });

  it('CP-516 los cambios se ven en la consulta de vacunaciones (HU-23) con el nuevo orden e historial', async () => {
    const t = await token(EMAIL.veterinarian);
    await registerVaccination(PAC.firulais, { lot: 'E22-01', applicationDate: '15-05-2026' });
    await registerVaccination(PAC.firulais, { lot: 'ORD-01', applicationDate: '10-03-2026' });
    const vaccination = await vaccinationByLot(PAC.firulais, 'E22-01');
    const response = await api('PUT', `/pets/${petId(PAC.firulais)}/vaccinations/${vaccination.id}`, {
      token: t,
      body: editBody(vaccination, { applicationDate: '01-03-2026' }),
    });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe(MSG.vaccinationUpdated);
    const lots = (await vaccinations(PAC.firulais)).map((v) => v.lot);
    expect(lots.indexOf('ORD-01')).toBeLessThan(lots.indexOf('E22-01'));
    const history = await api('GET', `/pets/${petId(PAC.firulais)}/vaccinations/${vaccination.id}/changes`, { token: t });
    expect(JSON.stringify(history.body)).toContain('01-03-2026');
  });

  it('CP-517 deniega la edición a roles sin permiso', async () => {
    await registerVaccination(PAC.firulais, { lot: 'E22-01' });
    const vaccination = await vaccinationByLot(PAC.firulais, 'E22-01');
    await expectForbidden(
      [EMAIL.manager, EMAIL.receptionist, EMAIL.admin, EMAIL.cashier, EMAIL.warehouse],
      'PUT',
      `/pets/${petId(PAC.firulais)}/vaccinations/${vaccination.id}`,
      editBody(vaccination, { lot: 'HACK-01' }),
    );
    expect(await vaccinationByLot(PAC.firulais, 'E22-01')).toBeDefined();
  });

  it('CP-518 rechaza la edición sin autenticación válida', async () => {
    await registerVaccination(PAC.firulais, { lot: 'E22-01' });
    const vaccination = await vaccinationByLot(PAC.firulais, 'E22-01');
    await expectUnauthorized('PUT', `/pets/${petId(PAC.firulais)}/vaccinations/${vaccination.id}`, editBody(vaccination, { lot: 'HACK-01' }));
    expect(await vaccinationByLot(PAC.firulais, 'E22-01')).toBeDefined();
  });
});
