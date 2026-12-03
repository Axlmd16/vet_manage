import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../audit/audit.catalog.js';
import { AuditService } from '../../audit/services/audit.service.js';
import { FindPatientSummaryService, type PatientSummary } from '../../pets/services/patients/find-patient-summary.service.js';
import { VACCINE_CATALOG, type VaccineCatalog } from '../catalog/vaccine-catalog.js';
import type { RegisterVaccinationDto } from '../dtos/register-vaccination.dto.js';
import { VaccinationRepository, type NewVaccination } from '../repositories/vaccination.repository.js';
import { toVaccinationItem, type VaccinationItem } from './vaccination-response.js';
import {
  fail,
  isAfterToday,
  isBlank,
  isValidLot,
  OBSERVATIONS_MAX,
  parseDate,
  parseDose,
  REQUIRED_FIELDS,
  VACCINATION_MESSAGES,
} from './vaccination-rules.js';

export type RegisteredVaccinationResult = { message: string; vaccination: VaccinationItem };

// Registra una vacunación (HU-21). El responsable y la fecha de registro los pone el servidor.
@Injectable()
export class RegisterVaccinationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly vaccinations: VaccinationRepository,
    private readonly patients: FindPatientSummaryService,
    @Inject(VACCINE_CATALOG) private readonly catalog: VaccineCatalog,
    private readonly audit: AuditService,
  ) {}

  async register(patientId: string, dto: RegisterVaccinationDto, actorId: string): Promise<RegisteredVaccinationResult> {
    const patient = await this.patients.findById(patientId);
    if (!patient) throw fail(VACCINATION_MESSAGES.patientNotFound, 404, [], 'VACCINATION_PATIENT_NOT_FOUND');
    if (patient.status !== 'ACTIVE') throw fail(VACCINATION_MESSAGES.patientNotActive, 409, [], 'VACCINATION_PATIENT_NOT_ACTIVE');

    const data = await this.validate(dto, patient, actorId);

    const created = await this.prisma.$transaction(async (tx) => {
      const vaccination = await this.vaccinations.create(data, tx);
      await this.audit.record(tx, {
        actorId,
        action: AUDIT_ACTIONS.register,
        module: AUDIT_MODULES.vaccinations,
        affectedRecord: `${data.vaccineName} - ${patient.name} (${patient.code})`,
      });
      return vaccination;
    });

    return { message: VACCINATION_MESSAGES.registered, vaccination: toVaccinationItem(created) };
  }

  // Valida todo antes de escribir, en el orden de los criterios de aceptación.
  private async validate(dto: RegisterVaccinationDto, patient: PatientSummary, actorId: string): Promise<NewVaccination> {
    const missing = REQUIRED_FIELDS.filter((field) => isBlank(dto[field]));
    if (missing.length > 0) throw fail(VACCINATION_MESSAGES.missing, 400, [...missing], 'VACCINATION_MISSING_FIELDS');

    const applicationDate = parseDate(dto.applicationDate);
    if (!applicationDate) {
      throw fail(VACCINATION_MESSAGES.invalidApplicationDate, 400, ['applicationDate'], 'VACCINATION_INVALID_APPLICATION_DATE');
    }
    if (isAfterToday(applicationDate)) {
      throw fail(VACCINATION_MESSAGES.futureApplicationDate, 400, ['applicationDate'], 'VACCINATION_FUTURE_APPLICATION_DATE');
    }
    if (applicationDate.getTime() < patient.birthDate.getTime()) {
      throw fail(VACCINATION_MESSAGES.beforeBirth, 400, ['applicationDate'], 'VACCINATION_BEFORE_BIRTH');
    }

    let nextDoseDate: Date | null = null;
    if (!isBlank(dto.nextDoseDate)) {
      nextDoseDate = parseDate(dto.nextDoseDate);
      if (!nextDoseDate) throw fail(VACCINATION_MESSAGES.invalidNextDoseDate, 400, ['nextDoseDate'], 'VACCINATION_INVALID_NEXT_DOSE_DATE');
      if (nextDoseDate.getTime() <= applicationDate.getTime()) {
        throw fail(VACCINATION_MESSAGES.nextDoseNotAfter, 400, ['nextDoseDate'], 'VACCINATION_NEXT_DOSE_NOT_AFTER');
      }
    }

    const dose = parseDose(dto.dose);
    if (!dose) throw fail(VACCINATION_MESSAGES.invalidDose, 400, ['dose'], 'VACCINATION_INVALID_DOSE');

    const lot = typeof dto.lot === 'string' ? dto.lot.trim() : '';
    if (!isValidLot(lot)) throw fail(VACCINATION_MESSAGES.invalidLot, 400, ['lot'], 'VACCINATION_INVALID_LOT');

    let observations: string | null = null;
    if (!isBlank(dto.observations)) {
      observations = String(dto.observations).trim();
      if (observations.length > OBSERVATIONS_MAX) {
        throw fail(VACCINATION_MESSAGES.observationsTooLong, 400, ['observations'], 'VACCINATION_OBSERVATIONS_TOO_LONG');
      }
    }

    const vaccine = await this.catalog.findById(String(dto.vaccineId).trim());
    if (!vaccine) throw fail(VACCINATION_MESSAGES.vaccineUnavailable, 400, ['vaccineId'], 'VACCINATION_VACCINE_UNAVAILABLE');

    return {
      patientId: patient.id,
      productId: vaccine.productId,
      vaccineName: vaccine.name,
      laboratory: vaccine.laboratory,
      lot,
      doseAmount: dose.amount,
      doseUnit: dose.unit,
      applicationDate,
      nextDoseDate,
      observations,
      appliedById: actorId,
    };
  }
}
