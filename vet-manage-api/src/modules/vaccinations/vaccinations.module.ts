import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PetsModule } from '../pets/pets.module.js';
import { StaticVaccineCatalog, VACCINE_CATALOG } from './catalog/vaccine-catalog.js';
import { VaccinationRepository } from './repositories/vaccination.repository.js';
import { VaccinationsController } from './routes/vaccinations.controller.js';
import { ListPatientVaccinationsService } from './services/list-patient-vaccinations.service.js';
import { ListVaccinesService } from './services/list-vaccines.service.js';
import { RegisterVaccinationService } from './services/register-vaccination.service.js';

// Vacunaciones del Módulo 1 (HU-21).
@Module({
  imports: [PrismaModule, AuditModule, IdentityModule, PetsModule],
  controllers: [VaccinationsController],
  providers: [
    VaccinationRepository,
    RegisterVaccinationService,
    ListPatientVaccinationsService,
    ListVaccinesService,
    // TEMPORAL: lista fija hasta que el Módulo 3 exponga sus productos (tarea 5.1 de hu-21-registrar-vacunacion).
    { provide: VACCINE_CATALOG, useClass: StaticVaccineCatalog },
  ],
})
export class VaccinationsModule {}
