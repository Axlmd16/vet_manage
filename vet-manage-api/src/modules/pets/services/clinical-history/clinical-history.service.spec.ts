import { describe, expect, it, vi } from 'vitest';
import { ClinicalHistoryService, CLINICAL_HISTORY_MESSAGES } from './clinical-history.service.js';

const makeService = () => {
  const prisma = {
    clinicalHistory: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    clinicalHistoryCorrection: {
      create: vi.fn(),
    },
    $transaction: vi.fn(async (cb: (tx: unknown) => unknown) => cb(prisma)),
  };
  const patients = { findById: vi.fn() };
  const audit = { record: vi.fn() };
  const service = new ClinicalHistoryService(prisma as never, patients as never, audit as never);
  return { service, prisma, patients, audit };
};

describe('ClinicalHistoryService', () => {
  const patientId = '11111111-1111-1111-1111-111111111111';
  const actorId = '22222222-2222-2222-2222-222222222222';

  it('rechaza paciente inexistente', async () => {
    const { service, patients } = makeService();
    patients.findById.mockResolvedValue(null);
    await expect(service.getByPatientId(patientId)).rejects.toMatchObject({
      statusCode: 404,
      message: CLINICAL_HISTORY_MESSAGES.patientNotFound,
    });
  });

  it('devuelve vista vacía para paciente activo sin historia', async () => {
    const { service, prisma, patients } = makeService();
    patients.findById.mockResolvedValue({ id: patientId, name: 'Luna', status: 'ACTIVE' });
    prisma.clinicalHistory.findUnique.mockResolvedValue(null);
    await expect(service.getByPatientId(patientId)).resolves.toEqual({ clinicalHistory: null, canRegister: true, canCorrect: false });
  });

  it('rechaza registro si paciente no está activo', async () => {
    const { service, patients } = makeService();
    patients.findById.mockResolvedValue({ id: patientId, name: 'Luna', status: 'INACTIVE' });
    await expect(service.register(patientId, { antecedents: '1234567890', currentStatus: '1234567890' }, actorId))
      .rejects.toMatchObject({ statusCode: 409, message: CLINICAL_HISTORY_MESSAGES.patientNotActive });
  });

  it('rechaza campos con longitud inválida', async () => {
    const { service, patients } = makeService();
    patients.findById.mockResolvedValue({ id: patientId, name: 'Luna', status: 'ACTIVE' });
    await expect(service.register(patientId, { antecedents: 'corto', currentStatus: '1234567890' }, actorId))
      .rejects.toMatchObject({ statusCode: 400, message: CLINICAL_HISTORY_MESSAGES.invalidLength });
  });

  it('rechaza historia duplicada', async () => {
    const { service, prisma, patients } = makeService();
    patients.findById.mockResolvedValue({ id: patientId, name: 'Luna', status: 'ACTIVE' });
    prisma.clinicalHistory.findUnique.mockResolvedValue({ id: 'h1' });
    await expect(service.register(patientId, { antecedents: 'Antecedente válido', currentStatus: 'Estado actual válido' }, actorId))
      .rejects.toMatchObject({ statusCode: 409, message: CLINICAL_HISTORY_MESSAGES.alreadyExists });
  });

  it('registra historia clínica válida', async () => {
    const { service, prisma, patients, audit } = makeService();
    patients.findById.mockResolvedValue({ id: patientId, name: 'Luna', status: 'ACTIVE' });
    prisma.clinicalHistory.findUnique.mockResolvedValue(null);
    prisma.clinicalHistory.create.mockResolvedValue({
      id: 'h1', historyNumber: 'HC-000001', patientId, antecedents: 'Antecedente válido', currentStatus: 'Estado actual válido',
      createdByUserId: actorId, createdAt: new Date('2026-01-01T10:00:00.000Z'), updatedAt: new Date('2026-01-01T10:00:00.000Z'), corrections: [],
    });

    const result = await service.register(patientId, { antecedents: ' Antecedente válido ', currentStatus: ' Estado actual válido ' }, actorId);
    expect(result.historyNumber).toBe('HC-000001');
    expect(prisma.clinicalHistory.create).toHaveBeenCalled();
    expect(audit.record).toHaveBeenCalled();
  });

  it('registra corrección manteniendo historia original', async () => {
    const { service, prisma, patients, audit } = makeService();
    patients.findById.mockResolvedValue({ id: patientId, name: 'Luna', status: 'ACTIVE' });
    prisma.clinicalHistory.findUnique
      .mockResolvedValueOnce({ id: 'h1' })
      .mockResolvedValueOnce({
        id: 'h1', historyNumber: 'HC-000001', patientId, antecedents: 'Original intacto', currentStatus: 'Estado actual válido',
        createdByUserId: actorId, createdAt: new Date('2026-01-01T10:00:00.000Z'), updatedAt: new Date('2026-01-01T10:00:00.000Z'),
        corrections: [{ id: 'c1', clinicalHistoryId: 'h1', reason: 'Error de digitación', antecedents: 'Antecedente corregido', createdByUserId: actorId, createdAt: new Date('2026-01-02T10:00:00.000Z') }],
      });
    prisma.clinicalHistoryCorrection.create.mockResolvedValue({ id: 'c1' });

    const result = await service.correct(patientId, { reason: 'Error de digitación', antecedents: 'Antecedente corregido' }, actorId);
    expect(result.antecedents).toBe('Original intacto');
    expect(result.corrections).toHaveLength(1);
    expect(result.corrections[0].reason).toBe('Error de digitación');
    expect(audit.record).toHaveBeenCalled();
  });
});
