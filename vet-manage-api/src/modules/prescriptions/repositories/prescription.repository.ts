import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import type { PrescriptionInput } from '../services/prescription-rules.js';

type Db = Prisma.TransactionClient;

const userName = { select: { id: true, person: { select: { firstName: true, lastName: true } } } } as const;

const prescriptionSelect = {
  id: true,
  generalIndications: true,
  observations: true,
  createdAt: true,
  updatedAt: true,
  createdBy: userName,
  updatedBy: userName,
  items: {
    orderBy: { position: 'asc' },
    select: {
      id: true,
      position: true,
      medicationName: true,
      presentation: true,
      concentration: true,
      doseAmount: true,
      doseUnit: true,
      route: true,
      frequency: true,
      duration: true,
    },
  },
} satisfies Prisma.PrescriptionSelect;

const appointmentSelect = {
  id: true,
  estado: true,
  paciente: {
    select: {
      id: true,
      name: true,
      client: { select: { id: true, person: { select: { firstName: true, lastName: true } } } },
    },
  },
  clinicalAttention: { select: { id: true } },
  prescription: { select: prescriptionSelect },
} satisfies Prisma.CitaSelect;

export type AppointmentPrescription = Prisma.CitaGetPayload<{ select: typeof appointmentSelect }>;

@Injectable()
export class PrescriptionRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(operation: (db: Db) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(operation);
  }

  // Serializa el guardado de la receta con el registro de la atención (HU-30),
  // que bloquea la misma fila de la cita.
  async lockAppointment(id: string, db: Db): Promise<void> {
    await db.$queryRaw`SELECT id FROM "citas" WHERE id = ${id}::uuid FOR UPDATE`;
  }

  findByAppointment(id: string, db: Db | PrismaService = this.prisma) {
    return db.cita.findUnique({ where: { id }, select: appointmentSelect });
  }

  async save(
    appointment: { id: string; patientId: string; prescriptionId: string | null },
    input: PrescriptionInput,
    actorId: string,
    now: Date,
    db: Db,
  ) {
    const items = input.items.map((item, position) => ({ ...item, position }));

    if (!appointment.prescriptionId) {
      await db.prescription.create({
        data: {
          appointmentId: appointment.id,
          patientId: appointment.patientId,
          generalIndications: input.generalIndications,
          observations: input.observations,
          createdByUserId: actorId,
          createdAt: now,
          items: { create: items },
        },
      });
      return;
    }

    // El listado se reemplaza completo: primero se retiran los medicamentos anteriores
    // para que las posiciones nuevas no choquen con el índice único.
    await db.prescriptionItem.deleteMany({ where: { prescriptionId: appointment.prescriptionId } });
    await db.prescription.update({
      where: { id: appointment.prescriptionId },
      data: {
        generalIndications: input.generalIndications,
        observations: input.observations,
        updatedByUserId: actorId,
        updatedAt: now,
        items: { create: items },
      },
    });
  }
}
