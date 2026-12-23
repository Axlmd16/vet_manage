import { Injectable } from '@nestjs/common';
import type { ProcedureType } from '../../../generated/prisma/client.js';
import { ApiException } from '../../../common/errors/api-exception.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../audit/audit.catalog.js';
import { AuditService } from '../../audit/services/audit.service.js';
import { UpdateProcedureTypeDto } from '../dtos/update-procedure-type.dto.js';
import { ProcedureTypesRepository } from '../repositories/procedure-types.repository.js';

const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';

@Injectable()
export class UpdateProcedureTypeService {
  constructor(
    private readonly procedureTypesRepository: ProcedureTypesRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, dto: UpdateProcedureTypeDto, actorId: string): Promise<ProcedureType> {
    const name = dto.name?.trim();
    if (!name) throw ApiException.badRequest('El nombre es obligatorio');
    const description = dto.description?.trim() || null;

    const duplicateMessage = `La categoría "${name}" ya existe`;

    try {
      return await this.prisma.$transaction(async (tx) => {
        const existing = await this.procedureTypesRepository.findById(id, tx);
        if (!existing) throw ApiException.notFound('Tipo de procedimiento no encontrado');

        const sameName = await this.procedureTypesRepository.findByName(name);
        if (sameName && sameName.id !== id) throw ApiException.conflict(duplicateMessage);

        if (existing.name === name && (existing.description ?? null) === description) return existing;

        const updated = await this.procedureTypesRepository.update(id, { name, description }, tx);
        await this.audit.record(tx, {
          actorId,
          action: AUDIT_ACTIONS.update,
          module: AUDIT_MODULES.procedureTypes,
          affectedRecord: updated.name,
          previousValue: { name: existing.name, description: existing.description },
          newValue: { name: updated.name, description: updated.description },
        });
        return updated;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw ApiException.conflict(duplicateMessage);
      throw error;
    }
  }
}
