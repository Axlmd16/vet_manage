import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { RegisterProcedureDto } from '../dtos/register-procedure.dto.js';
import { ProceduresRepository } from '../repositories/procedures.repository.js';
import { RegisterProcedureService } from '../services/register-procedure.service.js';

@Controller('procedures')
export class ProceduresController {
  constructor(
    private readonly proceduresRepository: ProceduresRepository,
    private readonly registerProcedureService: RegisterProcedureService,
  ) {}

  @Get()
  @RequirePermissions('procedures:read')
  async listProcedures() {
    return success(await this.proceduresRepository.findAll(), 'Procedimientos consultados correctamente');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('procedures:create')
  async registerProcedure(@Body() dto: RegisterProcedureDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const created = await this.registerProcedureService.execute(dto, request.user.id);
    return success(created, 'Procedimiento registrado exitosamente', HttpStatus.CREATED);
  }
}
