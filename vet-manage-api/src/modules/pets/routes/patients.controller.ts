import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { JwtAuthGuard } from '../../identity/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../../identity/guards/permissions.guard.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { DeactivatePatientDto } from '../dtos/patients/deactivate-patient.dto.js';
import { RegisterPatientDto } from '../dtos/patients/register-patient.dto.js';
import { SearchPatientsQueryDto } from '../dtos/patients/search-patients-query.dto.js';
import { DeactivatePatientService } from '../services/patients/deactivate-patient.service.js';
import { PATIENT_MESSAGES, RegisterPatientService } from '../services/patients/register-patient.service.js';
import { SearchPatientsService } from '../services/patients/search-patients.service.js';

@Controller('pets')
export class PatientsController {
  constructor(
    private readonly registerPatientService: RegisterPatientService,
    private readonly searchPatientsService: SearchPatientsService,
    private readonly deactivatePatientService: DeactivatePatientService,
  ) {}

  // Recepcionista, Gerente, Veterinario y Técnico tienen pets:read.
  @Get()
  @RequirePermissions('pets:read')
  async listPatients(@Query() query: SearchPatientsQueryDto) {
    return success(await this.searchPatientsService.search(query));
  }

  // Recepcionista, Gerente y Veterinario tienen pets:create.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('pets:create')
  async registerPatient(@Body() dto: RegisterPatientDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    return success(await this.registerPatientService.execute(dto, request.user.id), PATIENT_MESSAGES.registered, 201);
  }

  // Baja definitiva (HU-09): solo Gerente y Veterinario (pets:deactivate).
  @Patch(':patientId/deactivate')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions('pets:deactivate')
  async deactivatePatient(
    @Param('patientId', ParseUUIDPipe) patientId: string,
    @Body() dto: DeactivatePatientDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    const { message, patient } = await this.deactivatePatientService.execute(patientId, dto.reason, request.user.id);
    return success(patient, message);
  }
}
