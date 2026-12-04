import { Injectable } from '@nestjs/common';
import type { DoseUnit, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';

export type NewVaccination = {
  patientId: string;
  productId: string | null;
  vaccineId: string;
  vaccineName: string;
  laboratory: string;
  lot: string;
  doseAmount: number;
  doseUnit: DoseUnit;
  applicationDate: Date;
  nextDoseDate: Date | null;
  observations: string | null;
  appliedById: string;
};

const vaccinationSelect = {
  id: true,
  patientId: true,
  vaccineId: true,
  vaccineName: true,
  laboratory: true,
  lot: true,
  doseAmount: true,
  doseUnit: true,
  applicationDate: true,
  nextDoseDate: true,
  observations: true,
  status: true,
  voidedAt: true,
  voidReason: true,
  voidedBy: { select: { id: true, person: { select: { firstName: true, lastName: true } } } },
  createdAt: true,
  appliedBy: { select: { id: true, person: { select: { firstName: true, lastName: true } } } },
} as const;

export type VaccinationRecord = Prisma.VaccinationGetPayload<{ select: typeof vaccinationSelect }>;

const changeSelect = {
  id: true,
  field: true,
  previousValue: true,
  newValue: true,
  changedAt: true,
  changedBy: { select: { id: true, person: { select: { firstName: true, lastName: true } } } },
} as const;

export type VaccinationChangeRecord = Prisma.VaccinationChangeGetPayload<{ select: typeof changeSelect }>;

export type NewVaccinationChange = {
  vaccinationId: string;
  field: string;
  previousValue: string | null;
  newValue: string | null;
  changedById: string;
};

@Injectable()
export class VaccinationRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: NewVaccination, tx: Prisma.TransactionClient): Promise<VaccinationRecord> {
    return tx.vaccination.create({ data, select: vaccinationSelect });
  }

  // Más reciente primero; a igual fecha de aplicación, el último registrado primero.
  listByPatient(patientId: string): Promise<VaccinationRecord[]> {
    return this.prisma.vaccination.findMany({
      where: { patientId },
      select: vaccinationSelect,
      orderBy: [{ applicationDate: 'desc' }, { createdAt: 'desc' }],
    });
  }

  findByIdAndPatient(vaccinationId: string, patientId: string): Promise<VaccinationRecord | null> {
    return this.prisma.vaccination.findFirst({
      where: { id: vaccinationId, patientId },
      select: vaccinationSelect,
    });
  }

  update(id: string, data: Omit<NewVaccination, 'patientId' | 'appliedById'>, tx: Prisma.TransactionClient): Promise<VaccinationRecord> {
    return tx.vaccination.update({ where: { id }, data, select: vaccinationSelect });
  }

  createChanges(changes: NewVaccinationChange[], tx: Prisma.TransactionClient): Promise<{ count: number }> {
    return tx.vaccinationChange.createMany({ data: changes });
  }

  listChanges(vaccinationId: string): Promise<VaccinationChangeRecord[]> {
    return this.prisma.vaccinationChange.findMany({
      where: { vaccinationId },
      select: changeSelect,
      orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
    });
  }
}
