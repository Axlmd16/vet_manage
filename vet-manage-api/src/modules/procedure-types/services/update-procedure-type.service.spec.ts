import 'reflect-metadata';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERMISSIONS_METADATA } from '../../identity/decorators/require-permissions.decorator.js';
import { ProcedureTypesController } from '../routes/procedure-types.controller.js';
import type { ProcedureTypesRepository } from '../repositories/procedure-types.repository.js';
import { UpdateProcedureTypeService } from './update-procedure-type.service.js';

const ACTOR_ID = 'user-1';
const tx = { name: 'tx' };
const existing = { id: 'pt-1', name: 'Cirugía', description: 'Quirúrgicos', isActive: true };

describe('UpdateProcedureTypeService', () => {
  const findById = vi.fn();
  const findByName = vi.fn();
  const update = vi.fn();
  const audit = { record: vi.fn(async () => undefined) };
  const prisma = { $transaction: vi.fn(async (run: (client: unknown) => unknown) => run(tx)) };
  let service: UpdateProcedureTypeService;

  beforeEach(() => {
    vi.resetAllMocks();
    findById.mockResolvedValue(existing);
    findByName.mockResolvedValue(null);
    update.mockImplementation(async (_id, data) => ({ ...existing, ...data }));
    service = new UpdateProcedureTypeService(
      { findById, findByName, update } as unknown as ProcedureTypesRepository,
      prisma as never,
      audit as never,
    );
  });

  it('actualiza nombre y descripción y deja constancia en la auditoría', async () => {
    const result = await service.execute('pt-1', { name: '  Cirugía mayor ', description: ' Con anestesia ' }, ACTOR_ID);

    expect(update).toHaveBeenCalledWith('pt-1', { name: 'Cirugía mayor', description: 'Con anestesia' }, tx);
    expect(result).toMatchObject({ name: 'Cirugía mayor', description: 'Con anestesia' });
    expect(audit.record).toHaveBeenCalledWith(tx, expect.objectContaining({
      actorId: ACTOR_ID,
      action: 'Actualizar',
      module: 'Tipos de procedimiento',
      affectedRecord: 'Cirugía mayor',
      previousValue: { name: 'Cirugía', description: 'Quirúrgicos' },
    }));
  });

  it('no escribe ni audita cuando nada cambia', async () => {
    const result = await service.execute('pt-1', { name: 'Cirugía', description: 'Quirúrgicos' }, ACTOR_ID);

    expect(result).toBe(existing);
    expect(update).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('permite cambiar solo la capitalización del propio nombre', async () => {
    findByName.mockResolvedValue(existing);

    await service.execute('pt-1', { name: 'CIRUGÍA', description: 'Quirúrgicos' }, ACTOR_ID);

    expect(update).toHaveBeenCalledWith('pt-1', { name: 'CIRUGÍA', description: 'Quirúrgicos' }, tx);
  });

  it('rechaza un nombre que ya usa otro tipo', async () => {
    findByName.mockResolvedValue({ id: 'pt-2', name: 'Eutanasia' });

    await expect(service.execute('pt-1', { name: 'eutanasia' }, ACTOR_ID)).rejects.toMatchObject({
      statusCode: 409,
      message: 'La categoría "eutanasia" ya existe',
    });
    expect(update).not.toHaveBeenCalled();
  });

  it('rechaza un nombre vacío', async () => {
    await expect(service.execute('pt-1', { name: '   ' }, ACTOR_ID)).rejects.toMatchObject({
      statusCode: 400,
      message: 'El nombre es obligatorio',
    });
  });

  it('responde 404 si el tipo no existe', async () => {
    findById.mockResolvedValue(null);

    await expect(service.execute('nope', { name: 'Cirugía' }, ACTOR_ID)).rejects.toMatchObject({ statusCode: 404 });
  });

  it('exige el permiso procedure-types:update en la ruta de edición', () => {
    const method = Object.getOwnPropertyDescriptor(ProcedureTypesController.prototype, 'updateProcedureType')?.value;

    expect(Reflect.getMetadata(PERMISSIONS_METADATA, method as object)).toEqual(['procedure-types:update']);
  });
});
