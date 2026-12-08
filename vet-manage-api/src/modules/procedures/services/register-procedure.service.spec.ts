import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProceduresRepository } from '../repositories/procedures.repository.js';
import { RegisterProcedureService } from './register-procedure.service.js';

const actorId = 'user-1';
const type = { id: 'type-1', name: 'Cirugía', isActive: true };
const tx = {
  servicio: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  sucursal: { findMany: vi.fn() },
  tarifa: { createMany: vi.fn() },
};

describe('RegisterProcedureService', () => {
  const findProcedureType = vi.fn();
  const findByNameInType = vi.fn();
  const findActiveProducts = vi.fn();
  const create = vi.fn();
  const audit = { record: vi.fn(async () => undefined) };
  const prisma = { $transaction: vi.fn(async (run: (client: unknown) => unknown) => run(tx)) };
  let service: RegisterProcedureService;

  beforeEach(() => {
    vi.resetAllMocks();
    findProcedureType.mockResolvedValue(type);
    findByNameInType.mockResolvedValue(null);
    findActiveProducts.mockResolvedValue([{ id: 'product-1' }]);
    create.mockResolvedValue({
      id: 'procedure-1',
      name: 'Castración Felina',
      basePrice: 75,
      requiresHospitalization: false,
      procedureType: { id: type.id, name: type.name },
      supplies: [{ productId: 'product-1', quantity: 2 }],
    });
    tx.servicio.findUnique.mockResolvedValue(null);
    tx.servicio.create.mockResolvedValue({ id: 'service-1' });
    tx.sucursal.findMany.mockResolvedValue([{ id: 'branch-1' }, { id: 'branch-2' }]);
    tx.tarifa.createMany.mockResolvedValue({ count: 2 });
    service = new RegisterProcedureService(
      { findProcedureType, findByNameInType, findActiveProducts, create } as unknown as ProceduresRepository,
      prisma as never,
      audit as never,
    );
  });

  it('creates a normalized procedure, links required supplies and audits it', async () => {
    const result = await service.execute({
      procedureTypeId: type.id,
      name: '  Castración Felina  ',
      basePrice: 75,
      prerequisites: '  Ayuno  ',
      supplies: [{ productId: 'product-1', quantity: 2 }],
    }, actorId);

    expect(findByNameInType).toHaveBeenCalledWith(type.id, 'Castración Felina');
    expect(findActiveProducts).toHaveBeenCalledWith(['product-1']);
    expect(create).toHaveBeenCalledWith({
      procedureTypeId: type.id,
      name: 'Castración Felina',
      description: undefined,
      basePrice: 75,
      prerequisites: '  Ayuno  ',
      requiresHospitalization: false,
      supplies: [{ productId: 'product-1', quantity: 2 }],
    }, tx);
    expect(result.id).toBe('procedure-1');
    expect(tx.servicio.create).toHaveBeenCalledWith({
      data: {
        nombre: 'Castración Felina (Cirugía)',
        duracionMaximaMin: 60,
        estado: true,
        procedureId: 'procedure-1',
      },
      select: { id: true },
    });
    expect(tx.tarifa.createMany).toHaveBeenCalledWith({
      data: [
        { servicioId: 'service-1', sucursalId: 'branch-1', importe: 75, estado: true },
        { servicioId: 'service-1', sucursalId: 'branch-2', importe: 75, estado: true },
      ],
    });
    expect(audit.record).toHaveBeenCalledWith(tx, {
      actorId,
      action: 'Registrar',
      module: 'Procedimientos',
      affectedRecord: 'Castración Felina (Cirugía)',
    });
  });

  it('publica el procedimiento con duración de hospitalización y nombre de servicio único', async () => {
    findActiveProducts.mockResolvedValue([]);
    create.mockResolvedValue({
      id: 'procedure-2',
      name: 'Osteosíntesis',
      basePrice: 300,
      requiresHospitalization: true,
      procedureType: { id: type.id, name: type.name },
      supplies: [],
    });
    tx.servicio.findUnique
      .mockResolvedValueOnce({ id: 'existing-service' })
      .mockResolvedValueOnce(null);

    await service.execute({
      procedureTypeId: type.id,
      name: 'Osteosíntesis',
      basePrice: 300,
      requiresHospitalization: true,
    }, actorId);

    expect(tx.servicio.create).toHaveBeenCalledWith({
      data: {
        nombre: 'Osteosíntesis (Cirugía) #2',
        duracionMaximaMin: 120,
        estado: true,
        procedureId: 'procedure-2',
      },
      select: { id: true },
    });
  });

  it('no crea tarifas si todavía no hay sucursales activas', async () => {
    findActiveProducts.mockResolvedValue([]);
    tx.sucursal.findMany.mockResolvedValue([]);

    await service.execute({
      procedureTypeId: type.id,
      name: 'Castración Felina',
      basePrice: 75,
    }, actorId);

    expect(tx.tarifa.createMany).not.toHaveBeenCalled();
  });

  it.each([-0.01, Number.NaN])('rejects invalid prices (%s)', async (basePrice) => {
    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'Consulta',
      basePrice,
    }, actorId)).rejects.toMatchObject({ statusCode: 400 });
    expect(findProcedureType).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a name already registered for the selected type', async () => {
    findByNameInType.mockResolvedValue({ id: 'existing', name: 'Ecografía Abdominal' });

    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'ecografía abdominal',
      basePrice: 0,
    }, actorId)).rejects.toMatchObject({ statusCode: 409 });
    expect(create).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('rejects inactive types and unavailable supplies', async () => {
    findProcedureType.mockResolvedValue({ ...type, isActive: false });
    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'Consulta',
      basePrice: 0,
    }, actorId)).rejects.toMatchObject({ statusCode: 409 });

    findProcedureType.mockResolvedValue(type);
    findActiveProducts.mockResolvedValue([]);
    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'Consulta',
      basePrice: 0,
      supplies: [{ productId: 'product-1', quantity: 1 }],
    }, actorId)).rejects.toMatchObject({ statusCode: 400 });
    expect(create).not.toHaveBeenCalled();
  });
});
