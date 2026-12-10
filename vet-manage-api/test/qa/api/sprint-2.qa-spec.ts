import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  addApiEvidenceCheck,
  API_URL,
  api,
  applyHu56Overrides,
  auditCount,
  auditOf,
  beginApiEvidence,
  breedId,
  clientId,
  clearLoginCache,
  databaseSnapshot,
  expiredJwt,
  initApiEvidence,
  jwtPayload,
  literal,
  loginAs,
  permissionsOf,
  postgresCommand,
  psql,
  psqlJson,
  psqlNumber,
  restoreStaging,
  roleId,
  speciesId,
  STAGING_DB,
  tableChecksum,
  tableCount,
  tamperedJwt,
  userId,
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
  carlos: 'qa.cperez@vetmanage.test',
  carlosPermisos: 'qa.carlos.permisos@vetmanage.test',
  anaCorreo: 'ana@correo.com',
  luisTorres: 'qa.luis.torres@vetmanage.test',
  luisTorresInactive: 'qa.luis.torres.inactivo@vetmanage.test',
  anaRuizDual: 'qa.ana.ruiz.dual@vetmanage.test',
  multiRole: 'qa.multirol@vetmanage.test',
  client: 'qa.cliente@vetmanage.test',
};

const CLIENT_ACTIVE = 'cliente.activo.sprint2@correo.test';
const CLIENT_INACTIVE = 'cliente.inactivo.sprint2@correo.test';
const CLIENT_ROSA = 'rosa.jaramillo@correo.test';
const CLIENT_HUGO = 'hugo.vivanco@correo.test';

const clientContact = {
  firstName: 'Cliente',
  lastName: 'Activo Sprint 2 QA',
  email: 'cliente@dominio.com',
  phoneCountryCode: '+593',
  phone: '0987654321',
  address: 'Av. Universitaria 123',
};

const clientRecord = (id: string) =>
  psqlJson<any>(
    `SELECT jsonb_build_object('status', c.status, 'identificationType', p.identification_type, 'identification', p.identification, 'firstName', p.first_name,
      'lastName', p.last_name, 'email', p.email, 'phoneCountryCode', p.phone_country_code, 'phone', p.phone, 'address', p.address, 'reason', c.deactivation_reason)
     FROM clients c JOIN persons p ON p.id = c.person_id WHERE c.id = ${literal(id)}`,
  );

const userRecord = (id: string) =>
  psqlJson<any>(
    `SELECT jsonb_build_object('status', u.status, 'identification', p.identification, 'firstName', p.first_name,
      'lastName', p.last_name, 'email', p.email, 'phone', p.phone, 'reason', u.deactivation_reason,
      'deactivatedAt', u.deactivated_at)
     FROM users u JOIN persons p ON p.id = u.person_id WHERE u.id = ${literal(id)}`,
  );

const speciesRecord = (id: string) =>
  psqlJson<any>(
    `SELECT jsonb_build_object('name', name, 'description', description, 'isActive', is_active)
     FROM species WHERE id = ${literal(id)}`,
  );

const breedRecord = (id: string) =>
  psqlJson<any>(
    `SELECT jsonb_build_object('name', name, 'description', description, 'isActive', is_active,
      'speciesId', species_id) FROM breeds WHERE id = ${literal(id)}`,
  );

const userContact = (email: string) =>
  psqlJson<any>(
    `SELECT jsonb_build_object('firstName', p.first_name, 'lastName', p.last_name, 'email', p.email,
      'phone', coalesce(p.phone, '')) FROM persons p WHERE p.email = ${literal(email)}`,
  );

const patchUser = (email: string, token: string, overrides: Record<string, unknown> = {}) =>
  api('PATCH', `/users/${userId(email)}`, { token, body: { ...userContact(email), ...overrides } });

const deactivateUser = (email: string, token: string, reason: unknown = 'Renuncia') =>
  api('PATCH', `/users/${userId(email)}/deactivate`, { token, body: { reason } });

const rolePermissionKeys = (role: string) =>
  psqlJson<string[]>(
    `SELECT coalesce(jsonb_agg(p.module || ':' || p.action ORDER BY p.module, p.action), '[]'::jsonb)::text
     FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id
     WHERE r.name = ${literal(role)}`,
  ) ?? [];

const setRolePermissions = (role: string, keys: string[], token: string) =>
  api('PUT', `/roles/${roleId(role)}/permissions`, { token, body: { permissionKeys: keys } });

const patientPayload = (overrides: Record<string, unknown> = {}) => ({
  name: 'Paciente QA Sprint 2',
  speciesId: speciesId('Canino'),
  breedId: breedId('Labrador Retriever'),
  gender: 'MALE',
  birthDate: '15-01-2022',
  weightKg: 12.5,
  heightCm: 45,
  reproductiveStatus: 'UNKNOWN',
  color: 'Negro',
  clientId: clientId(CLIENT_ACTIVE),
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

describe('HU-02 · Gestión y edición de clientes', () => {
  it('CP-173 actualización exitosa con los tres roles autorizados', async () => {
    const id = clientId(CLIENT_ACTIVE);
    for (const email of [EMAIL.receptionist, EMAIL.manager, EMAIL.veterinarian]) {
      const token = await loginAs(email);
      const response = await api('PATCH', `/clients/${id}`, {
        token,
        body: { ...clientContact, firstName: 'Juan', lastName: 'Pérez', phoneCountryCode: '+593', phone: '987654321', email: 'cliente@dominio.com', address: 'Av. Universitaria 123' },
      });
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Datos actualizados correctamente');
      expect(clientRecord(id)).toMatchObject({
        firstName: 'Juan',
        lastName: 'Pérez',
        phone: '987654321',
        email: 'cliente@dominio.com',
        address: 'Av. Universitaria 123',
      });
    }
  });

  it('CP-174 rechaza correos con formato inválido', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const before = clientRecord(id);
    for (const badEmail of ['cliente@', 'cliente.com', 'cliente@dominio']) {
      const response = await api('PATCH', `/clients/${id}`, { token, body: { ...clientContact, email: badEmail } });
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.errors).toContain('email');
    }
    expect(clientRecord(id)?.email).toBe(before?.email);
  });

  it('CP-175 rechaza teléfono de contacto con 6 dígitos', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const before = clientRecord(id);
    const response = await api('PATCH', `/clients/${id}`, {
      token,
      body: { ...clientContact, phoneCountryCode: '+593', phone: '987654' },
    });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Por favor, ingrese un teléfono de contacto válido');
    expect(clientRecord(id)?.phone).toBe(before?.phone);
  });

  it('CP-176 acepta límites válidos de código de país y teléfono', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    for (const body of [
      { ...clientContact, phoneCountryCode: '+1', phone: '9876543' },
      { ...clientContact, phoneCountryCode: '+593', phone: '098765432109' },
    ]) {
      const response = await api('PATCH', `/clients/${id}`, { token, body });
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Datos actualizados correctamente');
      expect(clientRecord(id)?.phone).toBe(body.phone);
    }
  });

  it('CP-177 rechaza teléfono de contacto con 13 dígitos', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const beforePhone = '098765432109';
    await api('PATCH', `/clients/${id}`, { token, body: { ...clientContact, phoneCountryCode: '+593', phone: beforePhone } });
    const response = await api('PATCH', `/clients/${id}`, {
      token,
      body: { ...clientContact, phoneCountryCode: '+593', phone: '0987654321098' },
    });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Por favor, ingrese un teléfono de contacto válido');
    expect(clientRecord(id)?.phone).toBe(beforePhone);
  });

  it('CP-178 rechaza nombre y apellido de cliente con 2 caracteres', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const before = clientRecord(id);
    const response = await api('PATCH', `/clients/${id}`, {
      token,
      body: { ...clientContact, firstName: 'Ab', lastName: 'Cd' },
    });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres');
    expect(response.body.errors).toEqual(expect.arrayContaining(['firstName', 'lastName']));
    expect(clientRecord(id)).toMatchObject({ firstName: before?.firstName, lastName: before?.lastName });
  });

  it('CP-181 rechaza código de país inválido y teléfono con letras o símbolos', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const before = clientRecord(id);
    for (const phoneCountryCode of ['593', '+', '+5931', '+59A']) {
      const response = await api('PATCH', `/clients/${id}`, { token, body: { ...clientContact, phoneCountryCode, phone: '0987654321' } });
      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Por favor, ingrese un teléfono de contacto válido');
    }
    for (const phone of ['098ABC4321', '098-765-4321']) {
      const response = await api('PATCH', `/clients/${id}`, { token, body: { ...clientContact, phoneCountryCode: '+593', phone } });
      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Por favor, ingrese un teléfono de contacto válido');
    }
    expect(clientRecord(id)).toMatchObject({ phone: before?.phone, email: before?.email });
  });

  it('CP-182 preserva tipo y número de identificación aunque se envíen alterados en la API', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const before = clientRecord(id);
    const response = await api('PATCH', `/clients/${id}`, {
      token,
      body: {
        ...clientContact,
        identificationType: 'RUC',
        identification: '1109988776001',
        phoneCountryCode: '+593',
        phone: '0987654322',
        address: 'Av. Universitaria 124',
      },
    });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Datos actualizados correctamente');
    expect(response.body.data.identificationType).toBe(before?.identificationType);
    expect(response.body.data.identification).toBe(before?.identification);

    const after = clientRecord(id);
    expect(after?.identificationType).toBe(before?.identificationType);
    expect(after?.identification).toBe(before?.identification);
    expect(after?.phone).toBe('0987654322');
    expect(after?.address).toBe('Av. Universitaria 124');
  });

  it('CP-183 rechaza campos obligatorios vacíos o con solo espacios', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const before = clientRecord(id);
    for (const field of ['firstName', 'lastName', 'phoneCountryCode', 'phone', 'email', 'address']) {
      for (const value of ['', '   ']) {
        const response = await api('PATCH', `/clients/${id}`, {
          token,
          body: { ...clientContact, phoneCountryCode: '+593', [field]: value },
        });
        expect(response.status).toBe(400);
        expect(['Por favor, complete todos los campos obligatorios', 'La dirección es obligatoria']).toContain(response.body.message);
      }
    }
    expect(clientRecord(id)).toMatchObject({ firstName: before?.firstName, lastName: before?.lastName, email: before?.email, phone: before?.phone, address: before?.address });
  });

  it('CP-184 bloquea la edición a Cajero y Bodeguero', async () => {
    const id = clientId(CLIENT_ACTIVE);
    for (const email of [EMAIL.cashier, EMAIL.warehouse]) {
      const token = await loginAs(email);
      const response = await api('PATCH', `/clients/${id}`, { token, body: clientContact });
      expect(response.status).toBe(403);
      expect(response.body.message).toBe('No tiene permisos para realizar esta acción');
    }
    expect(clientRecord(id)).toMatchObject({ email: CLIENT_ACTIVE, phone: '0987000006' });
  });
});

describe('HU-05 · Activación y estado de clientes', () => {
  it('CP-185 activa clientes inactivos y registra auditoría', async () => {
    // Prepara un 3er cliente inactivo para cubrir el rol Veterinario (HU-05).
    const receptionToken = await loginAs(EMAIL.receptionist);
    const vetClientId = clientId(CLIENT_ACTIVE);
    const prep = await api('PATCH', `/clients/${vetClientId}/inactivate`, { token: receptionToken });
    expect(prep.status).toBe(200);

    const cases = [
      { email: CLIENT_INACTIVE, role: EMAIL.receptionist },
      { email: CLIENT_ROSA, role: EMAIL.manager },
      { email: CLIENT_ACTIVE, role: EMAIL.veterinarian },
    ];
    for (const item of cases) {
      const token = await loginAs(item.role);
      const actorId = userId(item.role);
      const id = clientId(item.email);
      const logsBefore = auditCount(`module = 'Clientes' AND action = 'Activar' AND user_id = ${literal(actorId)}`);
      const response = await api('PATCH', `/clients/${id}/activate`, { token });
      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Cliente activado correctamente');
      expect(clientRecord(id)?.status).toBe('ACTIVE');
      expect(auditCount(`module = 'Clientes' AND action = 'Activar' AND user_id = ${literal(actorId)}`)).toBe(logsBefore + 1);
      expect(auditOf(`module = 'Clientes' AND action = 'Activar' AND user_id = ${literal(actorId)}`)).toMatchObject({
        userId: actorId,
        action: 'Activar',
        module: 'Clientes',
        previousValue: { status: 'Inactivo' },
        newValue: { status: 'Activo' },
      });
    }
  });

  it('CP-186 rechaza activar un cliente ya activo sin duplicar auditoría', async () => {
    const id = clientId(CLIENT_ACTIVE);
    const token = await loginAs(EMAIL.receptionist);
    const logsBefore = auditCount(`module = 'Clientes' AND action = 'Activar'`);
    const response = await api('PATCH', `/clients/${id}/activate`, { token });
    expect([400, 409]).toContain(response.status);
    expect(auditCount(`module = 'Clientes' AND action = 'Activar'`)).toBe(logsBefore);
  });

  it('CP-187 bloquea operaciones de un cliente inactivo (parcial: sin facturación/tienda)', async () => {
    const id = clientId(CLIENT_ROSA);
    const token = await loginAs(EMAIL.veterinarian);
    expect(clientRecord(id)?.status).toBe('INACTIVE');
    const response = await api('POST', '/pets', {
      token,
      body: patientPayload({ clientId: id, name: 'Paciente cliente inactivo' }),
    });
    expect([400, 403, 409]).toContain(response.status);
    expect(response.body.message).toBe('El cliente seleccionado no está disponible');
    expect(psqlNumber(`SELECT count(*) FROM patients WHERE client_id = ${literal(id)} AND name = 'Paciente cliente inactivo'`)).toBe(0);
  });

  it('CP-188 restablece operaciones tras activar al cliente (parcial: sin tienda)', async () => {
    const id = clientId(CLIENT_ROSA);
    const vetToken = await loginAs(EMAIL.veterinarian);
    const receptionToken = await loginAs(EMAIL.receptionist);
    const activation = await api('PATCH', `/clients/${id}/activate`, { token: receptionToken });
    expect(activation.status).toBe(200);
    const created = await api('POST', '/pets', {
      token: vetToken,
      body: patientPayload({ clientId: id, name: 'Paciente tras activación' }),
    });
    expect(created.status).toBe(201);
    const pets = await api('GET', `/clients/${id}/pets`, { token: receptionToken });
    expect(pets.status).toBe(200);
    expect(pets.body.data.map((pet: { name: string }) => pet.name)).toContain('Paciente tras activación');
  });

  it('CP-189 conserva datos y registros con 0 y más de 10 historiales (parcial: sin historia clínica)', async () => {
    const vetToken = await loginAs(EMAIL.veterinarian);
    const anaId = clientId('ana.ruiz@correo.test');
    const emptyId = clientId(CLIENT_ACTIVE);
    for (let index = 0; index < 11; index++) {
      const created = await api('POST', '/pets', {
        token: vetToken,
        body: patientPayload({ clientId: anaId, name: `Historial ${index}` }),
      });
      expect(created.status).toBe(201);
    }
    const snapshot = (id: string) => ({
      client: clientRecord(id),
      pets: psqlJson<string[]>(
        `SELECT coalesce(jsonb_agg(code ORDER BY code), '[]'::jsonb)::text FROM patients WHERE client_id = ${literal(id)}`,
      ),
    });
    const beforeEmpty = snapshot(emptyId);
    const beforeMany = snapshot(anaId);
    expect(beforeEmpty.pets).toEqual([]);
    expect(beforeMany.pets?.length).toBeGreaterThan(10);
    for (const email of [EMAIL.receptionist, EMAIL.manager]) {
      const token = await loginAs(email);
      for (const id of [emptyId, anaId]) {
        const response = await api('GET', `/clients/${id}/pets`, { token });
        expect(response.status).toBe(200);
        expect(snapshot(id)).toEqual(id === emptyId ? beforeEmpty : beforeMany);
      }
      expect(clientRecord(emptyId)).toEqual(beforeEmpty.client);
      expect(clientRecord(anaId)).toEqual(beforeMany.client);
    }
  }, 120000);

  it('CP-190 impide activar un cliente dado de baja', async () => {
    const id = clientId(CLIENT_HUGO);
    const token = await loginAs(EMAIL.receptionist);
    const response = await api('PATCH', `/clients/${id}/activate`, { token });
    expect([400, 409]).toContain(response.status);
    expect(response.body.message).toBe('No se puede activar un cliente dado de baja');
    expect(clientRecord(id)?.status).toBe('DEACTIVATED');
  });

  it('CP-192 bloquea la activación a Cajero y Bodeguero', async () => {
    const id = clientId(CLIENT_ROSA);
    for (const email of [EMAIL.cashier, EMAIL.warehouse]) {
      const token = await loginAs(email);
      const response = await api('PATCH', `/clients/${id}/activate`, { token });
      expect(response.status).toBe(403);
      expect(response.body.message).toBe('No tiene permisos para realizar esta acción');
    }
    expect(clientRecord(id)?.status).toBe('INACTIVE');
  });
});

describe('HU-15 · Gestión de estados de especies', () => {
  it('CP-193 inactiva una especie activa', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const id = speciesId('Especie QA Activa');
    const actorId = userId(EMAIL.veterinarian);
    const response = await api('PATCH', `/pets/species/${id}/status`, { token, body: { isActive: false } });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Especie inactivada correctamente');
    expect(speciesRecord(id)?.isActive).toBe(false);
    expect(auditOf(`module = 'Especies' AND action = 'Inactivar' AND user_id = ${literal(actorId)}`)).toMatchObject({
      action: 'Inactivar',
      module: 'Especies',
      previousValue: { status: 'Activa' },
      newValue: { status: 'Inactiva' },
    });
  });

  it('CP-194 activa una especie inactiva', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const id = speciesId('Especie QA Inactiva');
    const response = await api('PATCH', `/pets/species/${id}/status`, { token, body: { isActive: true } });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Especie activada correctamente');
    expect(speciesRecord(id)?.isActive).toBe(true);
  });

  it('CP-195 rechaza transiciones de estado redundantes por API', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const activeId = speciesId('Especie QA Activa');
    const inactiveId = speciesId('Especie QA Inactiva');
    const redundant = await api('PATCH', `/pets/species/${inactiveId}/status`, { token, body: { isActive: false } });
    expect([400, 409]).toContain(redundant.status);
    const redundantActivation = await api('PATCH', `/pets/species/${activeId}/status`, { token, body: { isActive: true } });
    expect([400, 409]).toContain(redundantActivation.status);
  });

  it('CP-196 bloquea el cambio de estado a roles sin permiso', async () => {
    const id = speciesId('Especie QA Activa');
    for (const email of [EMAIL.receptionist, EMAIL.technician, EMAIL.cashier]) {
      const token = await loginAs(email);
      const response = await api('PATCH', `/pets/species/${id}/status`, { token, body: { isActive: false } });
      expect(response.status).toBe(403);
      expect(response.body.message).toBe('No tiene permisos para realizar esta acción');
    }
    expect(speciesRecord(id)?.isActive).toBe(true);
  });

  it('CP-197 controla catálogo activo, especie inactiva y catálogo vacío', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const activeId = speciesId('Especie QA Activa');
    const inactiveId = speciesId('Especie QA Inactiva');
    const activeCatalog = await api('GET', '/pets/species/active', { token });
    expect(activeCatalog.status).toBe(200);
    expect(activeCatalog.body.data.map((item: { name: string }) => item.name)).toContain('Especie QA Activa');
    const rejected = await api('POST', '/pets', { token, body: patientPayload({ speciesId: inactiveId }) });
    expect([400, 409]).toContain(rejected.status);
    expect(rejected.body.message).toBe('La especie seleccionada no está disponible');
    psql('UPDATE species SET is_active = FALSE');
    const emptyCatalog = await api('GET', '/pets/species/active', { token });
    expect(emptyCatalog.status).toBe(200);
    expect(emptyCatalog.body.data).toEqual([]);
    const blocked = await api('POST', '/pets', { token, body: patientPayload({ speciesId: activeId }) });
    expect([400, 409]).toContain(blocked.status);
  });
});

describe('HU-16 · Consulta y búsqueda de especies', () => {
  it('CP-203 bloquea la consulta a Cajero y Bodeguero', async () => {
    for (const email of [EMAIL.cashier, EMAIL.warehouse]) {
      const token = await loginAs(email);
      const response = await api('GET', '/pets/species', { token });
      expect(response.status).toBe(403);
      expect(response.body.message).toBe('No tiene permisos para realizar esta acción');
    }
  });

  it('CP-204 carga concurrente de 10 búsquedas en menos de 2 segundos (parcial: sin k6/JMeter)', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const terms = ['Canina', 'Can', 'Fel'];
    const results = await Promise.all(
      Array.from({ length: 10 }, async (_, index) => {
        const started = performance.now();
        const response = await api('GET', `/pets/species?search=${terms[index % terms.length]}`, { token });
        return { status: response.status, elapsed: performance.now() - started };
      }),
    );
    expect(results).toHaveLength(10);
    for (const result of results) {
      expect(result.status).toBe(200);
      expect(result.elapsed).toBeLessThanOrEqual(2000);
    }
  });
});

describe('HU-19 · Gestión de Razas', () => {
  it('CP-205 inactiva una raza activa', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const id = breedId('Raza QA Activa');
    const response = await api('PATCH', `/pets/breeds/${id}/inactivate`, { token });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Raza inactivada correctamente');
    expect(breedRecord(id)?.isActive).toBe(false);
    expect(auditOf(`module = 'Razas' AND action = 'Inactivar'`)).toMatchObject({
      action: 'Inactivar',
      module: 'Razas',
    });
  });

  it('CP-206 activa una raza inactiva', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const id = breedId('Raza QA Inactiva');
    const response = await api('PATCH', `/pets/breeds/${id}/activate`, { token });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Raza activada correctamente');
    expect(breedRecord(id)?.isActive).toBe(true);
  });

  it('CP-207 rechaza transiciones redundantes y roles sin permiso', async () => {
    const vetToken = await loginAs(EMAIL.veterinarian);
    for (const email of [EMAIL.receptionist, EMAIL.technician]) {
      const token = await loginAs(email);
      const response = await api('PATCH', `/pets/breeds/${breedId('Raza QA Activa')}/inactivate`, { token });
      expect(response.status).toBe(403);
    }
    const inactiveId = breedId('Raza QA Inactiva');
    const activeId = breedId('Raza QA Activa');
    const redundant = await api('PATCH', `/pets/breeds/${inactiveId}/inactivate`, { token: vetToken });
    expect([400, 409]).toContain(redundant.status);
    const redundantActivation = await api('PATCH', `/pets/breeds/${activeId}/activate`, { token: vetToken });
    expect([400, 409]).toContain(redundantActivation.status);
  });

  it('CP-208 impide razas inactivas, especies sin razas activas y razas de especie inactiva', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const felinoId = speciesId('Felino');
    const caninoId = speciesId('Canino');
    psql(`UPDATE breeds SET is_active = FALSE WHERE species_id = ${literal(felinoId)} AND name = 'Persa'`);
    const inactiveBreed = await api('POST', '/pets', {
      token,
      body: patientPayload({ speciesId: felinoId, breedId: breedId('Persa') }),
    });
    expect([400, 409]).toContain(inactiveBreed.status);
    expect(inactiveBreed.body.message).toBe('La raza seleccionada no está disponible');
    psql(`UPDATE breeds SET is_active = FALSE WHERE species_id = ${literal(caninoId)}`);
    const emptyCatalog = await api('GET', `/pets/species/${caninoId}/breeds`, { token });
    expect(emptyCatalog.status).toBe(200);
    expect(emptyCatalog.body.data).toEqual([]);
    psql(`UPDATE species SET is_active = FALSE WHERE name = 'Felino'`);
    const parentInactive = await api('POST', '/pets', {
      token,
      body: patientPayload({ speciesId: felinoId, breedId: breedId('Siamés') }),
    });
    expect([400, 409]).toContain(parentInactive.status);
    expect(parentInactive.body.message).toBe('La especie seleccionada no está disponible');
  });

  it('CP-209 permite seleccionar la raza reactivada para tres roles', async () => {
    const vetToken = await loginAs(EMAIL.veterinarian);
    const id = breedId('Raza QA Inactiva');
    const felinoId = speciesId('Felino');
    const activated = await api('PATCH', `/pets/breeds/${id}/activate`, { token: vetToken });
    expect(activated.status).toBe(200);
    for (const email of [EMAIL.veterinarian, EMAIL.receptionist, EMAIL.manager]) {
      const token = await loginAs(email);
      const catalog = await api('GET', `/pets/species/${felinoId}/breeds`, { token });
      expect(catalog.status).toBe(200);
      expect(catalog.body.data.map((breed: { name: string }) => breed.name)).toContain('Raza QA Inactiva');
      // Desde S3-006 el nombre de paciente no admite símbolos (@, .), se usa solo letras.
      const roleLabel = email.split('@')[0].replace(/[^a-zA-Z]/g, ' ');
      const created = await api('POST', '/pets', {
        token,
        body: patientPayload({ speciesId: felinoId, breedId: id, name: `Paciente ${roleLabel}` }),
      });
      expect(created.status).toBe(201);
    }
  });

  it('CP-211 conserva nombre, descripción y especie tras inactivar y reactivar', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const id = breedId('Raza QA Conservación');
    const before = breedRecord(id);
    const detailBefore = await api('GET', `/pets/breeds/${id}`, { token });
    expect(detailBefore.status).toBe(200);
    expect(await api('PATCH', `/pets/breeds/${id}/inactivate`, { token })).toMatchObject({ status: 200 });
    expect(await api('PATCH', `/pets/breeds/${id}/activate`, { token })).toMatchObject({ status: 200 });
    const detailAfter = await api('GET', `/pets/breeds/${id}`, { token });
    expect(detailAfter.status).toBe(200);
    for (const field of ['name', 'description', 'species']) {
      expect(detailAfter.body.data[field]).toEqual(detailBefore.body.data[field]);
    }
    expect(breedRecord(id)).toEqual(before);
  });
});

describe('HU-53 · Edición de datos de usuarios', () => {
  it('CP-212 actualiza datos de contacto y registra auditoría', async () => {
    const token = await loginAs(EMAIL.admin);
    const actorId = userId(EMAIL.admin);
    const response = await patchUser(EMAIL.carlos, token, { phone: '0992222222', firstName: 'Carlos', lastName: 'Pérez' });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Datos actualizados correctamente');
    expect(userRecord(userId(EMAIL.carlos))?.phone).toBe('0992222222');
    expect(auditOf(`module = 'Usuarios' AND action = 'Actualizar' AND user_id = ${literal(actorId)}`)).toMatchObject({
      action: 'Actualizar',
      module: 'Usuarios',
      newValue: { phone: '0992222222' },
    });
  });

  it('CP-213 aplica límites exactos de teléfono, nombre y apellido', async () => {
    const token = await loginAs(EMAIL.admin);
    const cases: Array<[Record<string, unknown>, number]> = [
      [{ phone: '099111111' }, 400],
      [{ phone: '0992222222' }, 200],
      [{ phone: '09922222221' }, 400],
      [{ firstName: 'A' }, 400],
      [{ firstName: 'Al' }, 200],
      [{ firstName: 'A'.repeat(100) }, 200],
      [{ firstName: 'A'.repeat(101) }, 400],
    ];
    const statuses: number[] = [];
    for (const [overrides] of cases) {
      statuses.push((await patchUser(EMAIL.carlos, token, overrides)).status);
    }
    expect(statuses).toEqual(cases.map(([, status]) => status));
  });

  it('CP-214 cambia el correo y permite el login con el nuevo (parcial: sin bandeja de correo)', async () => {
    const token = await loginAs(EMAIL.admin);
    const id = userId(EMAIL.carlos);
    const response = await patchUser(EMAIL.carlos, token, { email: 'carlos.perez@correo.com' });
    expect(response.status).toBe(200);
    expect(response.body.data.noticeSent).toBe(true);
    expect(userRecord(id)?.email).toBe('carlos.perez@correo.com');
    const newLogin = await api('POST', '/auth/login', { body: { email: 'carlos.perez@correo.com', password: 'QaVet2026' } });
    expect(newLogin.status).toBe(200);
  });

  it('CP-215 rechaza el correo anterior tras el cambio', async () => {
    const token = await loginAs(EMAIL.admin);
    const changed = await patchUser(EMAIL.carlos, token, { email: 'carlos.perez@correo.com' });
    expect(changed.status).toBe(200);
    const oldLogin = await api('POST', '/auth/login', { body: { email: EMAIL.carlos, password: 'QaVet2026' } });
    expect(oldLogin.status).toBe(401);
    expect(oldLogin.body.success).toBe(false);
  });

  it('CP-216 acepta correo de 254 caracteres y rechaza 255', async () => {
    const token = await loginAs(EMAIL.admin);
    const id = userId(EMAIL.carlos);
    const contact = userContact(EMAIL.carlos);
    const valid = await api('PATCH', `/users/${id}`, {
      token,
      body: { ...contact, email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}` },
    });
    expect(valid.status).toBe(200);
    const overflow = await api('PATCH', `/users/${id}`, {
      token,
      body: { ...contact, email: `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(62)}` },
    });
    expect(overflow.status).toBe(400);
    expect(overflow.body.message).toBe('Formato no válido');
  });

  it('CP-217 rechaza correo duplicado en todas sus variantes', async () => {
    const token = await loginAs(EMAIL.admin);
    for (const email of [EMAIL.anaCorreo, 'ANA@CORREO.COM', 'Ana@Correo.Com', ' ana@correo.com ']) {
      const response = await patchUser(EMAIL.carlos, token, { email });
      expect(response.status).toBe(409);
      expect(response.body.message).toBe('El correo ya se encuentra registrado');
    }
    expect(userRecord(userId(EMAIL.carlos))?.email).toBe(EMAIL.carlos);
  });

  it('CP-218 guarda cambios conservando el correo propio', async () => {
    const token = await loginAs(EMAIL.admin);
    const response = await patchUser(EMAIL.carlos, token, { phone: '0993333333' });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Datos actualizados correctamente');
    expect(userRecord(userId(EMAIL.carlos))).toMatchObject({ email: EMAIL.carlos, phone: '0993333333' });
  });

  it('CP-219 impide reutilizar correo de baja y resuelve concurrencia con UNIQUE', async () => {
    const token = await loginAs(EMAIL.admin);
    const reused = await patchUser(EMAIL.carlos, token, { email: 'qa.luis.torres.baja@vetmanage.test' });
    expect(reused.status).toBe(409);
    expect(reused.body.message).toBe('El correo ya se encuentra registrado');
    const responses = await Promise.all([
      patchUser(EMAIL.manager, token, { email: 'unico@correo.com' }),
      patchUser(EMAIL.veterinarian, token, { email: 'unico@correo.com' }),
    ]);
    expect(responses.map((response) => response.status).sort((a, b) => a - b)).toEqual([200, 409]);
  });

  it('CP-220 rechaza formatos inválidos de correo y teléfono', async () => {
    const token = await loginAs(EMAIL.admin);
    const invalid = [
      { email: 'carlos@' },
      { email: '@dominio.com' },
      { email: 'carlos.com' },
      { phone: '0991' },
      { phone: '099ABC1234' },
      { phone: '099-111-11' },
    ];
    for (const overrides of invalid) {
      const response = await patchUser(EMAIL.carlos, token, overrides);
      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Formato no válido');
    }
  });

  it('CP-221 rechaza campos obligatorios vacíos o con solo espacios', async () => {
    const token = await loginAs(EMAIL.admin);
    for (const field of ['firstName', 'lastName', 'email']) {
      for (const value of ['', '   ']) {
        const response = await patchUser(EMAIL.carlos, token, { [field]: value });
        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Complete los campos obligatorios');
        expect(response.body.errors).toContain(field);
      }
    }
  });

  it('CP-222 ignora la cédula alterada enviada por API', async () => {
    const token = await loginAs(EMAIL.admin);
    const before = userRecord(userId(EMAIL.carlos))?.identification;
    const response = await patchUser(EMAIL.carlos, token, { identification: '1109999999' });
    expect(response.body.data.identification).toBe(before);
    expect(userRecord(userId(EMAIL.carlos))?.identification).toBe(before);
  });

  it('CP-224 rechaza la edición de un usuario dado de baja', async () => {
    const email = 'qa.luis.torres.baja@vetmanage.test';
    const token = await loginAs(EMAIL.admin);
    const response = await patchUser(email, token, { phone: '0994444444' });
    expect(response.status).toBe(409);
    expect(response.body.message).toBe('No se puede actualizar un usuario dado de baja');
    expect(userRecord(userId(email))?.phone).toBe('0991100023');
  });

  it('CP-225 deniega la edición a Gerente, Recepcionista y Veterinario', async () => {
    for (const email of [EMAIL.manager, EMAIL.receptionist, EMAIL.veterinarian]) {
      const token = await loginAs(email);
      const response = await patchUser(EMAIL.carlos, token, { phone: '0995555555' });
      expect(response.status).toBe(403);
      expect(response.body.message).toBe('No tiene permisos para realizar esta acción');
    }
    expect(userRecord(userId(EMAIL.carlos))?.phone).toBe('0991100010');
  });

  it('CP-226 conserva el cambio de correo aunque falla el aviso (parcial: sin cola de reintentos SMTP)', async () => {
    const token = await loginAs(EMAIL.admin);
    const actorId = userId(EMAIL.admin);
    const id = userId(EMAIL.carlos);
    const response = await patchUser(EMAIL.carlos, token, { email: 'carlos.sinaviso@correo.com' });
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Datos actualizados correctamente');
    expect(typeof response.body.data.noticeSent).toBe('boolean');
    expect(userRecord(id)?.email).toBe('carlos.sinaviso@correo.com');
    expect(auditOf(`module = 'Usuarios' AND action = 'Actualizar' AND user_id = ${literal(actorId)}`)).toMatchObject({
      newValue: { email: 'carlos.sinaviso@correo.com' },
    });
  });
});

describe('HU-56 · Matriz de roles y permisos', () => {
  it('CP-227 asigna clients:create al Recepcionista y verifica el acceso', async () => {
    applyHu56Overrides();
    const token = await loginAs(EMAIL.admin);
    let keys = rolePermissionKeys('receptionist');
    expect(keys).not.toContain('clients:create');
    const response = await setRolePermissions('receptionist', [...keys, 'clients:create'], token);
    expect(response.status).toBe(200);
    keys = rolePermissionKeys('receptionist');
    expect(keys).toContain('clients:create');
    const receptionToken = await loginAs(EMAIL.receptionist);
    expect(await permissionsOf(receptionToken)).toContain('clients:create');
    const created = await api('POST', '/clients', {
      token: receptionToken,
      body: {
        identificationType: 'CEDULA',
        identification: '1105018517',
        firstName: 'Nuevo',
        lastName: 'Cliente HU56',
        email: 'qa.hu56.creado@correo.test',
        phoneCountryCode: '+593',
        phone: '0987654321',
        address: 'Av. Universitaria 123',
      },
    });
    expect(created.status).toBe(201);
  });

  it('CP-228 retira medical-history:read del Cajero', async () => {
    applyHu56Overrides();
    const token = await loginAs(EMAIL.admin);
    const keys = rolePermissionKeys('cashier');
    expect(keys).toContain('medical-history:read');
    const response = await setRolePermissions('cashier', keys.filter((key) => key !== 'medical-history:read'), token);
    expect(response.status).toBe(200);
    expect(rolePermissionKeys('cashier')).not.toContain('medical-history:read');
    const cashierToken = await loginAs(EMAIL.cashier);
    expect(await permissionsOf(cashierToken)).not.toContain('medical-history:read');
  });

  it('CP-229 revoca permisos con la sesión abierta (parcial: sin /historias/:id)', async () => {
    applyHu56Overrides();
    const token = await loginAs(EMAIL.admin);
    const cashierToken = await loginAs(EMAIL.cashier);
    expect(await permissionsOf(cashierToken)).toContain('medical-history:read');
    expect((await api('GET', '/pets/species', { token: cashierToken })).status).toBe(403);
    const keys = rolePermissionKeys('cashier');
    const response = await setRolePermissions('cashier', keys.filter((key) => key !== 'medical-history:read'), token);
    expect(response.status).toBe(200);
    expect(await permissionsOf(cashierToken)).not.toContain('medical-history:read');
    const blocked = await api('GET', '/pets/species', { token: cashierToken });
    expect(blocked.status).toBe(403);
  });

  it('CP-230 guarda 0 y el 100 % de permisos del Bodeguero', async () => {
    const token = await loginAs(EMAIL.admin);
    const catalog = await api('GET', '/roles/permissions', { token });
    expect(catalog.status).toBe(200);
    const allKeys: string[] = catalog.body.data.permissions.map((permission: { key: string }) => permission.key);
    const withoutPermissions = await setRolePermissions('warehouse_keeper', [], token);
    expect(withoutPermissions.status).toBe(200);
    expect(rolePermissionKeys('warehouse_keeper')).toEqual([]);
    const warehouseToken = await loginAs(EMAIL.warehouse);
    expect(await permissionsOf(warehouseToken)).toEqual([]);
    expect((await api('GET', '/auth/me', { token: warehouseToken })).status).toBe(200);
    const withAll = await setRolePermissions('warehouse_keeper', allKeys, token);
    expect(withAll.status).toBe(200);
    expect(rolePermissionKeys('warehouse_keeper').sort((a, b) => a.localeCompare(b))).toEqual(
      [...allKeys].sort((a, b) => a.localeCompare(b)),
    );
  });

  it('CP-231 aplica la unión de permisos del usuario multi-rol', async () => {
    const token = await loginAs(EMAIL.carlosPermisos);
    expect(await permissionsOf(token)).toContain('clients:create');
    const created = await api('POST', '/clients', {
      token,
      body: {
        identificationType: 'CEDULA',
        identification: '1105018889',
        firstName: 'Carlos',
        lastName: 'Multi Rol',
        email: 'qa.hu56.multirole@correo.test',
        phoneCountryCode: '+593',
        phone: '0987654321',
        address: 'Av. Universitaria 123',
      },
    });
    expect(created.status).toBe(201);
  });

  it('CP-232 niega una acción sin permiso en ningún rol (parcial: matriz incompleta)', async () => {
    const token = await loginAs(EMAIL.carlosPermisos);
    expect(await permissionsOf(token)).not.toContain('users:deactivate');
    const response = await deactivateUser(EMAIL.luisTorres, token);
    expect(response.status).toBe(403);
    expect(userRecord(userId(EMAIL.luisTorres))?.status).toBe('ACTIVE');
  });

  it('CP-233 niega acceso directo sin permiso (parcial: sin /historias/:id)', async () => {
    const token = await loginAs(EMAIL.cashier);
    expect(await permissionsOf(token)).not.toContain('medical-history:read');
    const response = await api('GET', '/pets/species', { token });
    expect(response.status).toBe(403);
    expect(response.body.message).toBe('No tiene permisos para realizar esta acción');
  });

  it('CP-234 protege los permisos obligatorios del rol Administrador', async () => {
    const token = await loginAs(EMAIL.admin);
    const keys = rolePermissionKeys('administrator');
    const reduced = keys.filter((key) => key !== 'roles:manage-permissions' && key !== 'users:update');
    const response = await setRolePermissions('administrator', reduced, token);
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('No se puede retirar este permiso al rol Administrador');
    expect(rolePermissionKeys('administrator')).toEqual(keys);
  });

  it('CP-236 deniega la gestión de permisos al Gerente', async () => {
    const token = await loginAs(EMAIL.manager);
    const catalog = await api('GET', '/roles/permissions', { token });
    expect(catalog.status).toBe(403);
    const update = await setRolePermissions('cashier', ['clients:read'], token);
    expect(update.status).toBe(403);
    expect(update.body.message).toBe('No tiene permisos para realizar esta acción');
  });
});

describe('HU-61 · Dar de baja usuario', () => {
  it('CP-237 da de baja al usuario con motivo y registra auditoría', async () => {
    const token = await loginAs(EMAIL.admin);
    const actorId = userId(EMAIL.admin);
    const response = await deactivateUser(EMAIL.luisTorres, token, 'Renuncia');
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Usuario dado de baja correctamente');
    const record = userRecord(userId(EMAIL.luisTorres));
    expect(record).toMatchObject({ status: 'DEACTIVATED', reason: 'Renuncia' });
    expect(record?.deactivatedAt).not.toBeNull();
    expect(auditOf(`module = 'Usuarios' AND action = 'Dar de baja' AND user_id = ${literal(actorId)}`)).toMatchObject({
      action: 'Dar de baja',
      module: 'Usuarios',
      newValue: { status: 'Dado de baja', reason: 'Renuncia' },
    });
  });

  it('CP-238 conserva lo registrado por el usuario (parcial: sin 120 atenciones clínicas)', async () => {
    const token = await loginAs(EMAIL.admin);
    const id = userId(EMAIL.luisTorres);
    const auditWhere = "module = 'Usuarios' AND action = 'Dar de baja'";
    const logsBefore = auditCount(auditWhere);
    const response = await deactivateUser(EMAIL.luisTorres, token);
    expect(response.status).toBe(200);
    const detail = await api('GET', `/users/${id}`, { token });
    expect(detail.status).toBe(200);
    expect(detail.body.data).toMatchObject({ id, firstName: 'Luis', lastName: 'Torres', status: 'DEACTIVATED' });
    expect(auditCount(auditWhere)).toBe(logsBefore + 1);
  });

  it('CP-239 niega el login con la cuenta dada de baja', async () => {
    const token = await loginAs(EMAIL.admin);
    expect((await deactivateUser(EMAIL.luisTorres, token)).status).toBe(200);
    const login = await api('POST', '/auth/login', { body: { email: EMAIL.luisTorres, password: 'QaVet2026' } });
    expect(login.status).toBe(403);
    expect(login.body.message).toBe('Su cuenta se encuentra desactivada. Contacte al administrador');
  });

  it('CP-240 cierra la sesión abierta en la siguiente acción', async () => {
    const luisToken = await loginAs(EMAIL.luisTorres);
    const id = userId(EMAIL.luisTorres);
    expect(psqlNumber(`SELECT count(*) FROM user_sessions WHERE user_id = ${literal(id)} AND revoked_at IS NULL`)).toBeGreaterThan(0);
    const adminToken = await loginAs(EMAIL.admin);
    expect((await deactivateUser(EMAIL.luisTorres, adminToken)).status).toBe(200);
    expect(psqlNumber(`SELECT count(*) FROM user_sessions WHERE user_id = ${literal(id)} AND revoked_at IS NULL`)).toBe(0);
    const followUp = await api('GET', '/auth/me', { token: luisToken });
    expect(followUp.status).toBe(401);
  });

  it('CP-241 da de baja una cuenta inactiva', async () => {
    const token = await loginAs(EMAIL.admin);
    const response = await deactivateUser(EMAIL.luisTorresInactive, token);
    expect(response.status).toBe(200);
    expect(userRecord(userId(EMAIL.luisTorresInactive))?.status).toBe('DEACTIVATED');
  });

  it('CP-242 impide activar, editar y asignar roles a una cuenta dada de baja', async () => {
    const token = await loginAs(EMAIL.admin);
    const id = userId(EMAIL.luisTorres);
    expect((await deactivateUser(EMAIL.luisTorres, token)).status).toBe(200);
    const detail = await api('GET', `/users/${id}`, { token });
    expect(detail.body.data.status).toBe('DEACTIVATED');
    const activation = await api('PATCH', `/users/${id}/status`, { token, body: { status: 'ACTIVE' } });
    expect(activation.status).toBe(400);
    const edition = await patchUser(EMAIL.luisTorres, token, { phone: '0997777777' });
    expect(edition.status).toBe(409);
    const roles = await api('PUT', `/users/${id}/role-assignment`, { token, body: { roles: ['veterinarian'] } });
    expect(roles.status).toBe(400);
    expect(userRecord(id)).toMatchObject({ status: 'DEACTIVATED', phone: '0991100021' });
  });

  it('CP-243 exige el motivo de la baja', async () => {
    const token = await loginAs(EMAIL.admin);
    for (const reason of ['', '   ']) {
      const response = await deactivateUser(EMAIL.luisTorres, token, reason);
      expect(response.status).toBe(400);
      expect(response.body.message).toBe('Ingrese el motivo de la baja');
    }
    expect(userRecord(userId(EMAIL.luisTorres))?.status).toBe('ACTIVE');
  });

  it('CP-245 impide dar de baja al último Administrador activo', async () => {
    psql(`UPDATE users SET status = 'DEACTIVATED'
      WHERE id <> ${literal(userId(EMAIL.admin))}
        AND id IN (
          SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
          WHERE r.name IN ('administrator', 'superadmin')
        )`);
    psql(`INSERT INTO role_permissions (role_id, permission_id, granted_at, created_at, updated_at)
      SELECT r.id, p.id, NOW(), NOW(), NOW() FROM roles r JOIN permissions p ON p.module = 'users' AND p.action = 'deactivate'
      WHERE r.name = 'manager' ON CONFLICT (role_id, permission_id) DO NOTHING`);
    const managerToken = await loginAs(EMAIL.manager);
    const response = await deactivateUser(EMAIL.admin, managerToken);
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Debe existir al menos un Administrador activo');
    expect(userRecord(userId(EMAIL.admin))?.status).toBe('ACTIVE');
  });

  it('CP-246 impide dar de baja la propia cuenta', async () => {
    const token = await loginAs(EMAIL.admin);
    const response = await deactivateUser(EMAIL.admin, token);
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('No puede dar de baja su propia cuenta');
    expect(userRecord(userId(EMAIL.admin))?.status).toBe('ACTIVE');
  });

  it('CP-247 quita solo el rol de personal cuando la persona también es Cliente', async () => {
    const token = await loginAs(EMAIL.admin);
    const id = userId(EMAIL.anaRuizDual);
    const response = await deactivateUser(EMAIL.anaRuizDual, token);
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ACTIVE');
    expect(response.body.data.roles.map((role: { name: string }) => role.name)).toEqual(['client']);
    const roles = psqlJson<string[]>(
      `SELECT coalesce(jsonb_agg(r.name ORDER BY r.name), '[]'::jsonb)::text FROM user_roles ur JOIN roles r ON r.id = ur.role_id
       WHERE ur.user_id = ${literal(id)}`,
    );
    expect(roles).toEqual(['client']);
    const login = await api('POST', '/auth/login', { body: { email: EMAIL.anaRuizDual, password: 'QaVet2026' } });
    expect(login.status).toBe(200);
    expect(login.body.data.user.roles.map((role: { name: string }) => role.name)).toEqual(['client']);
  });

  it('CP-248 deniega la baja al Gerente', async () => {
    const token = await loginAs(EMAIL.manager);
    const response = await deactivateUser(EMAIL.luisTorres, token);
    expect(response.status).toBe(403);
    expect(response.body.message).toBe('No tiene permisos para realizar esta acción');
    expect(userRecord(userId(EMAIL.luisTorres))?.status).toBe('ACTIVE');
  });
});

describe('SP02 · Seguridad, RNF y resiliencia', () => {
  const roleNamesOf = (id: string) =>
    psqlJson<string[]>(
      `SELECT coalesce(jsonb_agg(r.name ORDER BY r.name), '[]'::jsonb)::text
       FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ${literal(id)}`,
    ) ?? [];

  it('CP-249 da de baja a una persona con rol dual y conserva únicamente el acceso Cliente', async () => {
    const adminToken = await loginAs(EMAIL.admin);
    const id = userId(EMAIL.anaRuizDual);
    expect(roleNamesOf(id)).toEqual(expect.arrayContaining(['cashier', 'client']));

    const response = await deactivateUser(EMAIL.anaRuizDual, adminToken);
    expect(response.status).toBe(200);
    expect(roleNamesOf(id)).toEqual(['client']);

    const login = await api('POST', '/auth/login', { body: { email: EMAIL.anaRuizDual, password: 'QaVet2026' } });
    expect(login.status).toBe(200);
    const clientToken = login.body.data.accessToken as string;
    const session = await api('GET', '/auth/me', { token: clientToken });
    expect(session.status).toBe(200);
    expect(session.body.data.user.roles.map((role: { name: string }) => role.name)).toEqual(['client']);

    const denied = await api('GET', '/users', { token: clientToken });
    const deniedRoles = await api('GET', '/roles/permissions', { token: clientToken });
    expect(denied.status).toBe(403);
    expect(deniedRoles.status).toBe(403);
    addApiEvidenceCheck('Acceso Cliente conservado', session.status === 200);
    addApiEvidenceCheck('Acceso Cajero revocado', denied.status === 403 && deniedRoles.status === 403);
  });

  it('CP-250 niega la baja de personal a los 7 roles sin permiso (USR-19 mapeado a luisTorresActive)', async () => {
    const target = EMAIL.luisTorres;
    const targetId = userId(target);
    const before = userRecord(targetId);
    const roles = [EMAIL.manager, EMAIL.veterinarian, EMAIL.technician, EMAIL.receptionist, EMAIL.cashier, EMAIL.warehouse, EMAIL.client];
    const responses: number[] = [];
    for (const email of roles) {
      const token = await loginAs(email);
      expect(await permissionsOf(token)).not.toContain('users:deactivate');
      const users = await api('GET', '/users?q=1105021016', { token });
      const detail = await api('GET', `/users/${targetId}`, { token });
      const deactivate = await deactivateUser(target, token, 'Intento no autorizado');
      responses.push(users.status, detail.status, deactivate.status);
    }
    expect(new Set(responses)).toEqual(new Set([403]));
    expect(userRecord(targetId)).toEqual(before);
    addApiEvidenceCheck('7 roles reciben HTTP 403', responses.every((status) => status === 403), responses);
    addApiEvidenceCheck('Usuario objetivo sin cambios', userRecord(targetId)?.status === before?.status);
  });

  it('CP-251 rechaza JWT ausente, expirado, alterado y tokens Cliente sin modificar PostgreSQL', async () => {
    const adminToken = await loginAs(EMAIL.admin);
    const expired = expiredJwt(adminToken);
    const tampered = tamperedJwt(adminToken);
    const clientToken = await loginAs(EMAIL.client);
    const endpoints = [
      { method: 'PATCH', path: `/clients/${clientId(CLIENT_ACTIVE)}`, body: clientContact },
      { method: 'PATCH', path: `/users/${userId(EMAIL.carlos)}`, body: userContact(EMAIL.carlos) },
      { method: 'PUT', path: `/roles/${roleId('cashier')}/permissions`, body: { permissionKeys: rolePermissionKeys('cashier') } },
      { method: 'PATCH', path: `/pets/species/${speciesId('Especie QA Activa')}/status`, body: { isActive: false } },
      { method: 'PATCH', path: `/pets/breeds/${breedId('Raza QA Inactiva')}/inactivate` },
    ];
    const before = databaseSnapshot();
    const invalidStatuses: number[] = [];
    const clientStatuses: number[] = [];
    for (const endpoint of endpoints) {
      for (const token of [undefined, expired, tampered]) {
        const response = await api(endpoint.method, endpoint.path, { token, body: endpoint.body });
        invalidStatuses.push(response.status);
      }
      const response = await api(endpoint.method, endpoint.path, { token: clientToken, body: endpoint.body });
      clientStatuses.push(response.status);
    }
    expect(new Set(invalidStatuses)).toEqual(new Set([401]));
    expect(new Set(clientStatuses)).toEqual(new Set([403]));
    expect(databaseSnapshot()).toEqual(before);
    addApiEvidenceCheck('100% JWT inválidos reciben 401', invalidStatuses.every((status) => status === 401), invalidStatuses);
    addApiEvidenceCheck('100% Cliente sin escritura recibe 403', clientStatuses.every((status) => status === 403), clientStatuses);
    addApiEvidenceCheck('PostgreSQL sin modificaciones', JSON.stringify(databaseSnapshot()) === JSON.stringify(before));
  });

  it('CP-252 respalda y restaura una base aislada conservando filas y checksums', async () => {
    const restoreDb = 'vetmanage_cp252_restore';
    const dump = '/qa-backups/cp252-vetmanage.dump';
    try {
      postgresCommand('pg_dump', ['-U', 'vetmanage', '-h', '127.0.0.1', '-p', '56432', '-Fc', '-f', dump, STAGING_DB]);
      const dumpList = postgresCommand('pg_restore', ['-l', dump]);
      expect(dumpList).toContain('TABLE DATA public users');
      addApiEvidenceCheck('Backup generado y legible', dumpList.includes('TABLE DATA public clients'));

      postgresCommand('dropdb', ['-U', 'vetmanage', '-h', '127.0.0.1', '-p', '56432', '--if-exists', restoreDb]);
      postgresCommand('createdb', ['-U', 'vetmanage', '-h', '127.0.0.1', '-p', '56432', restoreDb]);
      postgresCommand('pg_restore', ['-U', 'vetmanage', '-h', '127.0.0.1', '-p', '56432', '-d', restoreDb, '--no-owner', '--no-privileges', dump]);

      const tables = ['users', 'persons', 'clients', 'species', 'breeds'];
      for (const table of tables) {
        const sourceCount = tableCount(STAGING_DB, table);
        const restoredCount = tableCount(restoreDb, table);
        expect(restoredCount, `${table}: filas restauradas`).toBe(sourceCount);
        const sourceChecksum = tableChecksum(STAGING_DB, table, ['id']);
        const restoredChecksum = tableChecksum(restoreDb, table, ['id']);
        expect(restoredChecksum, `${table}: checksum de ids`).toBe(sourceChecksum);
      }
      addApiEvidenceCheck('Restauración íntegra en BD aislada', true);
    } finally {
      try {
        postgresCommand('dropdb', ['-U', 'vetmanage', '-h', '127.0.0.1', '-p', '56432', '--if-exists', restoreDb]);
        postgresCommand('rm', ['-f', dump]);
      } catch {
        // La limpieza no debe ocultar el resultado del respaldo/restauración.
      }
    }
  });

  it('CP-253 bloquea IDOR de Bodeguero, Cajero y Cliente y audita los intentos', async () => {
    const bodeguero = await loginAs(EMAIL.warehouse);
    const cajero = await loginAs(EMAIL.cashier);
    const cliente = await loginAs(EMAIL.client);
    const clientIds = psqlJson<string[]>('SELECT jsonb_agg(id::text ORDER BY id)::text FROM (SELECT id FROM clients ORDER BY id LIMIT 10) t') ?? [];
    const userIds = psqlJson<string[]>('SELECT jsonb_agg(id::text ORDER BY id)::text FROM (SELECT id FROM users ORDER BY id LIMIT 10) t') ?? [];
    const before = auditCount('1=1');
    let attempts = 0;
    const statuses: number[] = [];
    const piiLeaks: string[] = [];
    for (const token of [bodeguero, cajero]) {
      for (const id of clientIds) {
        const response = await api('GET', `/clients/${id}`, { token });
        attempts += 1;
        statuses.push(response.status);
        if (![403, 404].includes(response.status)) piiLeaks.push(JSON.stringify(response.body));
      }
      for (const id of userIds) {
        const response = await api('GET', `/users/${id}`, { token });
        attempts += 1;
        statuses.push(response.status);
        if (response.status !== 403) piiLeaks.push(JSON.stringify(response.body));
      }
    }
    const carlosId = userId(EMAIL.carlos);
    const clientDirect = await api('GET', `/users/${carlosId}`, { token: cliente });
    const clientPatch = await api('PATCH', `/users/${carlosId}`, { token: cliente, body: userContact(EMAIL.carlos) });
    statuses.push(clientDirect.status, clientPatch.status);
    attempts += 2;
    const auditDelta = auditCount('1=1') - before;

    expect(statuses.every((status) => [403, 404].includes(status))).toBe(true);
    expect(piiLeaks).toEqual([]);
    expect.soft(auditDelta, 'Los intentos denegados deben quedar auditados').toBeGreaterThanOrEqual(attempts);
    addApiEvidenceCheck('IDOR sin acceso en 42 intentos', statuses.every((status) => [403, 404].includes(status)), statuses.length);
    addApiEvidenceCheck('Sin PII en respuestas denegadas', piiLeaks.length === 0);
    addApiEvidenceCheck('Auditoría de intentos denegados', auditDelta >= attempts, { attempts, auditDelta });
  });

  it('CP-254 valida TLS/HSTS y cifrado de PII en reposo', async () => {
    const health = await api('GET', '/health');
    let hsts = '';
    try {
      const response = await fetch(`${API_URL}/health`);
      hsts = response.headers.get('strict-transport-security') ?? '';
    } catch {
      hsts = '';
    }
    const pii = psqlJson<any[]>(
      `SELECT coalesce(jsonb_agg(jsonb_build_object('email', p.email, 'phone', p.phone, 'password', u.password) ORDER BY u.id), '[]'::jsonb)::text
       FROM users u JOIN persons p ON p.id = u.person_id`,
    ) ?? [];
    const plaintextPii = pii.filter((row) => typeof row.email === 'string' && row.email.includes('@')).length;
    const hashedPasswords = pii.filter((row) => /^(scrypt\$|\$2[aby]\$|\$argon2)/.test(String(row.password))).length;
    const storedHashes = pii.filter((row) => typeof row.password === 'string' && row.password.includes('$')).length;
    const tlsEnabled = API_URL.startsWith('https://') && Boolean(hsts);

    addApiEvidenceCheck('TLS >= 1.2 y HSTS activos', tlsEnabled, { API_URL, hsts });
    addApiEvidenceCheck('Contraseñas almacenadas con hash', storedHashes === pii.length, { storedHashes, total: pii.length });
    addApiEvidenceCheck('Hash seguro (bcrypt/argon2/scrypt)', hashedPasswords === pii.length, { hashedPasswords, total: pii.length });
    addApiEvidenceCheck('PII en reposo cifrada', plaintextPii === 0, { plaintextPii, total: pii.length });
    expect(health.status).toBe(200);
    expect.soft(tlsEnabled).toBe(true);
    expect.soft(storedHashes).toBe(pii.length);
    expect.soft(hashedPasswords).toBe(pii.length);
    expect.soft(plaintextPii).toBe(0);
  });

  it('CP-255 ejecuta la matriz 7x9 y aplica revocación en caliente', async () => {
    const roles = [
      EMAIL.admin,
      EMAIL.manager,
      EMAIL.veterinarian,
      EMAIL.technician,
      EMAIL.receptionist,
      EMAIL.cashier,
      EMAIL.warehouse,
    ];
    const activeClientId = clientId(CLIENT_ACTIVE);
    const currentClient = clientRecord(activeClientId)!;
    const clientBody = {
      firstName: currentClient.firstName,
      lastName: currentClient.lastName,
      email: currentClient.email,
      phone: currentClient.phone ?? '',
      address: currentClient.address ?? '',
    };
    const cashierKeys = rolePermissionKeys('cashier');
    const scenarios = [
      { name: 'GET /clients', permission: 'clients:read', call: (token: string) => api('GET', `/clients?search=1105021073`, { token }) },
      { name: 'PATCH /clients/:id', permission: 'clients:update', call: (token: string) => api('PATCH', `/clients/${activeClientId}`, { token, body: clientBody }) },
      { name: 'PATCH /clients/:id/activate', permission: 'clients:activate', call: (token: string) => api('PATCH', `/clients/${activeClientId}/activate`, { token }) },
      { name: 'PATCH species/:id/status', permission: 'species:change-status', call: (token: string) => api('PATCH', `/pets/species/${speciesId('Especie QA Activa')}/status`, { token, body: { isActive: true } }) },
      { name: 'PATCH breeds/:id/inactivate', permission: 'breeds:change-status', call: (token: string) => api('PATCH', `/pets/breeds/${breedId('Raza QA Inactiva')}/inactivate`, { token }) },
      { name: 'GET /users/:id', permission: 'users:read', call: (token: string) => api('GET', `/users/${userId(EMAIL.carlos)}`, { token }) },
      { name: 'PATCH /users/:id', permission: 'users:update', call: (token: string) => api('PATCH', `/users/${userId(EMAIL.carlos)}`, { token, body: userContact(EMAIL.carlos) }) },
      { name: 'PUT /roles/:id/permissions', permission: 'roles:manage-permissions', call: (token: string) => api('PUT', `/roles/${roleId('cashier')}/permissions`, { token, body: { permissionKeys: cashierKeys } }) },
      { name: 'PATCH /users/:id/deactivate', permission: 'users:deactivate', call: (token: string) => api('PATCH', `/users/${userId(EMAIL.carlos)}/deactivate`, { token, body: { reason: '' } }) },
    ];
    let allowedChecks = 0;
    let deniedChecks = 0;
    for (const email of roles) {
      const token = await loginAs(email);
      const permissions = await permissionsOf(token);
      for (const scenario of scenarios) {
        const response = await scenario.call(token);
        const allowed = permissions.includes(scenario.permission);
        if (allowed) {
          allowedChecks += 1;
          expect.soft([200, 400, 409], `${email} · ${scenario.name} permitido`).toContain(response.status);
        } else {
          deniedChecks += 1;
          expect.soft(response.status, `${email} · ${scenario.name} denegado`).toBe(403);
        }
      }
    }
    addApiEvidenceCheck('Matriz permitida evaluada', allowedChecks > 0, allowedChecks);
    addApiEvidenceCheck('Matriz denegada evaluada', deniedChecks > 0, deniedChecks);

    const adminToken = await loginAs(EMAIL.admin);
    const receptionToken = await loginAs(EMAIL.receptionist);
    expect((await api('GET', '/clients', { token: receptionToken })).status).toBe(200);
    const receptionKeys = rolePermissionKeys('receptionist');
    const revoked = await setRolePermissions('receptionist', receptionKeys.filter((key) => key !== 'clients:read'), adminToken);
    expect(revoked.status).toBe(200);
    const afterRevoke = await api('GET', '/clients', { token: receptionToken });
    expect(afterRevoke.status).toBe(403);
    addApiEvidenceCheck('Revocación de permiso en caliente', afterRevoke.status === 403);

    const hotSessionUser = EMAIL.technician;
    const hotToken = await loginAs(hotSessionUser);
    const beforeDeactivation = await api('GET', '/pets', { token: hotToken });
    expect([200, 403]).toContain(beforeDeactivation.status);
    const deactivated = await deactivateUser(hotSessionUser, adminToken);
    expect(deactivated.status).toBe(200);
    const afterDeactivation = await api('GET', '/pets', { token: hotToken });
    expect(afterDeactivation.status).toBe(401);
    addApiEvidenceCheck('Baja de usuario invalida sesión en caliente', afterDeactivation.status === 401);
  }, 120_000);

  it('CP-256 comprueba el límite de inactividad de 30 minutos', async () => {
    const token = await loginAs(EMAIL.veterinarian);
    const payload = jwtPayload(token);
    const accessTtl = Number(payload.exp) - Number(payload.iat);
    const sessionTtl = psqlNumber(
      `SELECT coalesce(max(extract(epoch FROM (expires_at - created_at))), 0)
       FROM user_sessions WHERE user_id = ${literal(userId(EMAIL.veterinarian))}`,
    );
    const activityColumns = psqlNumber(
      `SELECT count(*) FROM information_schema.columns
       WHERE table_name = 'user_sessions' AND column_name IN ('last_activity', 'last_seen_at', 'activity_at')`,
    );
    addApiEvidenceCheck('JWT de acceso de 15 min (esperado 30 min de inactividad)', accessTtl === 1800, { accessTtl });
    addApiEvidenceCheck('Sesión de 12 h (esperado 30 min de inactividad)', sessionTtl === 1800, { sessionTtl });
    addApiEvidenceCheck('Campo de última actividad', activityColumns > 0, { activityColumns });
    expect.soft(accessTtl).toBe(1800);
    expect.soft(sessionTtl).toBe(1800);
    expect.soft(activityColumns).toBeGreaterThan(0);
  });

  it('CP-257 registra auditoría completa e inmutable de operaciones críticas', async () => {
    const adminToken = await loginAs(EMAIL.admin);
    const receptionToken = await loginAs(EMAIL.receptionist);

    await api('PATCH', `/clients/${clientId(CLIENT_ACTIVE)}`, { token: receptionToken, body: clientContact });
    await api('PATCH', `/clients/${clientId(CLIENT_INACTIVE)}/activate`, { token: receptionToken });
    await api('PATCH', `/users/${userId(EMAIL.carlos)}`, { token: adminToken, body: { ...userContact(EMAIL.carlos), phone: '0999999999' } });
    const cashierKeys = rolePermissionKeys('cashier');
    await setRolePermissions('cashier', [...new Set([...cashierKeys, 'medical-history:read'])], adminToken);
    await deactivateUser(EMAIL.luisTorres, adminToken, 'Renuncia');
    const failed = await api('POST', '/auth/login', { body: { email: EMAIL.carlos, password: 'ClaveIncorrecta123' } });
    expect([401, 400]).toContain(failed.status);

    const events = psqlJson<any[]>(
      `SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'userId', user_id, 'role', role, 'occurredAt', occurred_at, 'action', action,
        'module', module, 'entityId', affected_record, 'previousValue', previous_value, 'newValue', new_value
      ) ORDER BY occurred_at DESC), '[]'::jsonb)::text
       FROM (SELECT * FROM audit_logs ORDER BY occurred_at DESC LIMIT 6) t`,
    ) ?? [];
    const loginFailAudited = auditCount("action ILIKE '%login%' OR module ILIKE '%sesi%' OR action ILIKE '%sesión%'");
    const required = ['userId', 'role', 'occurredAt', 'action', 'module', 'entityId'];
    const complete = events.every((event) => required.every((key) => event[key] !== null && event[key] !== undefined && event[key] !== ''));
    const firstId = events[0]?.id ? literal(events[0].id) : 'NULL::uuid';
    let updateRejected = false;
    let deleteRejected = false;
    try { psql(`UPDATE audit_logs SET action = 'ALTERADA' WHERE id = ${firstId}`); } catch { updateRejected = true; }
    try { psql(`DELETE FROM audit_logs WHERE id = ${firstId}`); } catch { deleteRejected = true; }

    addApiEvidenceCheck('6 eventos de auditoría consultables', events.length === 6, { events: events.length });
    addApiEvidenceCheck('Columnas obligatorias completas', complete);
    addApiEvidenceCheck('Login fallido auditado', loginFailAudited > 0, { loginFailAudited });
    addApiEvidenceCheck('UPDATE de auditoría rechazado', updateRejected);
    addApiEvidenceCheck('DELETE de auditoría rechazado', deleteRejected);
    expect.soft(events.length).toBe(6);
    expect.soft(complete).toBe(true);
    expect.soft(loginFailAudited).toBeGreaterThan(0);
    expect(updateRejected).toBe(true);
    expect(deleteRejected).toBe(true);
  });

  it('CP-262 verifica pipeline CI, Quality Gate y cobertura >= 70%', async () => {
    const root = resolve(process.cwd(), '..');
    const ciPath = resolve(root, '.github/workflows/ci.yml');
    const sonarPath = resolve(root, 'sonar-project.properties');
    const coveragePath = resolve(root, 'qa/sprint-2/reports/coverage/coverage-summary.json');
    const ci = existsSync(ciPath) ? readFileSync(ciPath, 'utf8') : '';
    let linesPct = 0;
    try {
      linesPct = JSON.parse(readFileSync(coveragePath, 'utf8')).total.lines.pct as number;
    } catch {
      linesPct = 0;
    }
    const hasPipeline = ci.includes('test:cov') && ci.includes('build');
    const hasSonar = existsSync(sonarPath);
    addApiEvidenceCheck('Pipeline con unitarias y build', hasPipeline, { ciPath });
    addApiEvidenceCheck('SonarQube configurado', hasSonar, { sonarPath });
    addApiEvidenceCheck('Cobertura de líneas >= 70%', linesPct >= 70, { linesPct });
    expect.soft(hasPipeline).toBe(true);
    expect.soft(hasSonar).toBe(true);
    expect.soft(linesPct).toBeGreaterThanOrEqual(70);
  });

  it('CP-267 exige idempotencia ante dos peticiones concurrentes idénticas', async () => {
    const receptionToken = await loginAs(EMAIL.receptionist);
    const vetToken = await loginAs(EMAIL.veterinarian);
    const adminToken = await loginAs(EMAIL.admin);
    const inactiveClientId = clientId(CLIENT_INACTIVE);
    const activeSpeciesId = speciesId('Especie QA Activa');
    const inactiveBreedId = breedId('Raza QA Inactiva');
    const targetUserId = userId(EMAIL.luisTorres);
    const pairs = [
      {
        name: 'activar cliente',
        where: "module = 'Clientes' AND action = 'Activar'",
        before: clientRecord(inactiveClientId)?.status,
        calls: () => [api('PATCH', `/clients/${inactiveClientId}/activate`, { token: receptionToken }), api('PATCH', `/clients/${inactiveClientId}/activate`, { token: receptionToken })],
      },
      {
        name: 'inactivar especie',
        where: "module = 'Especies' AND action = 'Inactivar'",
        before: speciesRecord(activeSpeciesId)?.isActive,
        calls: () => [api('PATCH', `/pets/species/${activeSpeciesId}/status`, { token: vetToken, body: { isActive: false } }), api('PATCH', `/pets/species/${activeSpeciesId}/status`, { token: vetToken, body: { isActive: false } })],
      },
      {
        name: 'activar raza',
        where: "module = 'Razas' AND action = 'Activar'",
        before: breedRecord(inactiveBreedId)?.isActive,
        calls: () => [api('PATCH', `/pets/breeds/${inactiveBreedId}/activate`, { token: vetToken }), api('PATCH', `/pets/breeds/${inactiveBreedId}/activate`, { token: vetToken })],
      },
      {
        name: 'dar de baja usuario',
        where: "module = 'Usuarios' AND action = 'Dar de baja'",
        before: userRecord(targetUserId)?.status,
        calls: () => [deactivateUser(EMAIL.luisTorres, adminToken, 'Renuncia'), deactivateUser(EMAIL.luisTorres, adminToken, 'Renuncia')],
      },
    ];

    for (const pair of pairs) {
      const auditBefore = auditCount(pair.where);
      const [first, second] = await Promise.all(pair.calls());
      const statuses = [first.status, second.status].sort((a, b) => a - b);
      const auditDelta = auditCount(pair.where) - auditBefore;
      addApiEvidenceCheck(`${pair.name}: HTTP 200 + 409`, statuses[0] === 200 && statuses[1] === 409, statuses);
      addApiEvidenceCheck(`${pair.name}: exactamente 1 evento`, auditDelta === 1, { auditDelta, before: pair.before });
      expect.soft(statuses, `${pair.name} debería ser 200 + 409`).toEqual([200, 409]);
      expect.soft(auditDelta, `${pair.name} debería auditar una sola vez`).toBe(1);
    }
  });
});
