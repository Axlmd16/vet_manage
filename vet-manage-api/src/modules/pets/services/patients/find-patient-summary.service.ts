import { Injectable } from '@nestjs/common';
import type { RecordStatus } from '../../../../generated/prisma/client.js';
import { PatientRepository } from '../../repositories/patient.repository.js';

export type PatientSummary = {
  id: string;
  name: string;
  code: string;
  status: RecordStatus;
  birthDate: Date;
  weightKg: number;
};

// Consulta de solo lectura para otros módulos (por ejemplo, vacunaciones): no exponen la tabla de pacientes.
@Injectable()
export class FindPatientSummaryService {
  constructor(private readonly patients: PatientRepository) {}

  async findById(patientId: string): Promise<PatientSummary | null> {
    const patient = await this.patients.findSummary(patientId);
    return patient ? { ...patient, weightKg: Number(patient.weightKg) } : null;
  }
}
