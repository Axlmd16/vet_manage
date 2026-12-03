import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { RegisterVaccinationDto } from '../dtos/register-vaccination.dto.js';
import { ListPatientVaccinationsService } from '../services/list-patient-vaccinations.service.js';
import { ListVaccinesService } from '../services/list-vaccines.service.js';
import { RegisterVaccinationService } from '../services/register-vaccination.service.js';
import { VACCINATION_MESSAGES } from '../services/vaccination-rules.js';

// Vacunaciones (HU-21): Veterinario y Técnico Veterinario.
@Controller()
export class VaccinationsController {
  constructor(
    private readonly registerVaccination: RegisterVaccinationService,
    private readonly listPatientVaccinations: ListPatientVaccinationsService,
    private readonly listVaccines: ListVaccinesService,
  ) {}

  @Get('vaccinations/vaccines')
  @RequirePermissions('vaccinations:create')
  async vaccines() {
    return success(await this.listVaccines.list());
  }

  @Get('pets/:patientId/vaccinations')
  @RequirePermissions('vaccinations:read')
  async list(@Param('patientId', ParseUUIDPipe) patientId: string) {
    return success(await this.listPatientVaccinations.list(patientId), VACCINATION_MESSAGES.listed);
  }

  @Post('pets/:patientId/vaccinations')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('vaccinations:create')
  async register(
    @Param('patientId', ParseUUIDPipe) patientId: string,
    @Body() dto: RegisterVaccinationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    const { message, vaccination } = await this.registerVaccination.register(patientId, dto, request.user.id);
    return success(vaccination, message, 201);
  }
}
