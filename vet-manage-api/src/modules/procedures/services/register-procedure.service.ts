import { Injectable } from '@nestjs/common';
import type { Prisma, Procedure } from '../../../generated/prisma/client.js';
import { ApiException } from '../../../common/errors/api-exception.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../audit/audit.catalog.js';
import { AuditService } from '../../audit/services/audit.service.js';
import { RegisterProcedureDto } from '../dtos/register-procedure.dto.js';
import { ProceduresRepository } from '../repositories/procedures.repository.js';

const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';

@Injectable()
export class RegisterProcedureService {
  constructor(
    private readonly proceduresRepository: ProceduresRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async execute(dto: RegisterProcedureDto, actorId: string): Promise<Procedure> {
    const name = dto.name?.trim();
    if (!name) throw ApiException.badRequest('El nombre del procedimiento es obligatorio');
    if (!Number.isFinite(dto.basePrice) || dto.basePrice < 0) {
      throw ApiException.badRequest('El precio base no puede ser negativo');
    }

    const procedureType = await this.proceduresRepository.findProcedureType(dto.procedureTypeId);
    if (!procedureType) throw ApiException.notFound('El tipo de procedimiento seleccionado no existe');
    if (!procedureType.isActive) throw ApiException.conflict('El tipo de procedimiento seleccionado está inactivo');

    const duplicateMessage = `Ya existe el procedimiento "${name}" para el tipo "${procedureType.name}"`;
    if (await this.proceduresRepository.findByNameInType(procedureType.id, name)) {
      throw ApiException.conflict(duplicateMessage);
    }

    const supplies = dto.supplies ?? [];
    if (new Set(supplies.map(({ productId }) => productId)).size !== supplies.length) {
      throw ApiException.badRequest('No se puede repetir un insumo en el procedimiento');
    }
    const activeProducts = await this.proceduresRepository.findActiveProducts(
      supplies.map(({ productId }) => productId),
    );
    if (activeProducts.length !== supplies.length) {
      throw ApiException.badRequest('Uno o más insumos no existen o están inactivos');
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await this.proceduresRepository.create(
          {
            procedureTypeId: procedureType.id,
            name,
            description: dto.description,
            basePrice: dto.basePrice,
            prerequisites: dto.prerequisites,
            requiresHospitalization: dto.requiresHospitalization ?? false,
            supplies,
          },
          tx,
        );
        await this.publishInAgenda(tx, created);
        await this.audit.record(tx, {
          actorId,
          action: AUDIT_ACTIONS.register,
          module: AUDIT_MODULES.procedures,
          affectedRecord: `${created.name} (${procedureType.name})`,
        });
        return created;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw ApiException.conflict(duplicateMessage);
      throw error;
    }
  }

  // Publica el procedimiento como servicio de agenda para que aparezca en las
  // citas mientras esté activo y desaparezca cuando se inactiva.
  private async publishInAgenda(
    tx: Prisma.TransactionClient,
    procedure: {
      id: string;
      name: string;
      basePrice: Prisma.Decimal;
      requiresHospitalization: boolean;
      procedureType: { name: string };
    },
  ) {
    const nombre = await this.uniqueServiceName(
      tx,
      `${procedure.name} (${procedure.procedureType.name})`,
    );
    const service = await tx.servicio.create({
      data: {
        nombre,
        duracionMaximaMin: procedure.requiresHospitalization ? 120 : 60,
        estado: true,
        procedureId: procedure.id,
      },
      select: { id: true },
    });

    const branches = await tx.sucursal.findMany({
      where: { estado: true },
      select: { id: true },
    });
    if (branches.length === 0) return;

    await tx.tarifa.createMany({
      data: branches.map((branch) => ({
        servicioId: service.id,
        sucursalId: branch.id,
        importe: procedure.basePrice,
        estado: true,
      })),
    });
  }

  private async uniqueServiceName(tx: Prisma.TransactionClient, base: string) {
    let nombre = base;
    let suffix = 2;
    while (await tx.servicio.findUnique({ where: { nombre }, select: { id: true } })) {
      nombre = `${base} #${suffix}`;
      suffix += 1;
    }
    return nombre;
  }
}
