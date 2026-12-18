import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { PrescriptionRepository } from './repositories/prescription.repository.js';
import { PrescriptionsController } from './routes/prescriptions.controller.js';
import { GetAppointmentPrescriptionService } from './services/get-appointment-prescription.service.js';
import { SaveAppointmentPrescriptionService } from './services/save-appointment-prescription.service.js';

// Recetas médicas del Módulo 1 (HU-34).
@Module({
  imports: [PrismaModule, IdentityModule],
  controllers: [PrescriptionsController],
  providers: [PrescriptionRepository, GetAppointmentPrescriptionService, SaveAppointmentPrescriptionService],
})
export class PrescriptionsModule {}
