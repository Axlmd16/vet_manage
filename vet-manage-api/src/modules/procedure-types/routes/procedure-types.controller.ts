import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { RegisterProcedureTypeDto } from '../dtos/register-procedure-type.dto.js';
import { ProcedureTypesRepository } from '../repositories/procedure-types.repository.js';
import { RegisterProcedureTypeService } from '../services/register-procedure-type.service.js';

@Controller('procedure-types')
export class ProcedureTypesController {
  constructor(
    private readonly procedureTypesRepository: ProcedureTypesRepository,
    private readonly registerProcedureTypeService: RegisterProcedureTypeService,
  ) {}

  @Get()
  @RequirePermissions('procedure-types:read')
  async listProcedureTypes() {
    return success(await this.procedureTypesRepository.findAll(), 'Tipos de procedimiento consultados correctamente');
  }

  @Get('active')
  @RequirePermissions('procedure-types:read')
  async listActiveProcedureTypes() {
    return success(await this.procedureTypesRepository.findActive(), 'Tipos de procedimiento activos');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('procedure-types:create')
  async registerProcedureType(@Body() dto: RegisterProcedureTypeDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const created = await this.registerProcedureTypeService.execute(dto, request.user.id);
    return success(created, 'Tipo de procedimiento registrado exitosamente', HttpStatus.CREATED);
  }
}
