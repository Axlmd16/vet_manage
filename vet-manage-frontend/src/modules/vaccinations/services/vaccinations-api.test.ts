import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getJson, postJson } from '../../../infrastructure/api/http-client';
import { vaccinationsApi } from './vaccinations-api';

vi.mock('../../../infrastructure/api/http-client', () => ({ getJson: vi.fn(), postJson: vi.fn() }));

describe('vaccinationsApi (HU-21)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('consulta las vacunas disponibles', async () => {
    await vaccinationsApi.listVaccines();
    expect(getJson).toHaveBeenCalledWith('/vaccinations/vaccines');
  });

  it('lista y registra las vacunaciones del paciente bajo /pets/:id/vaccinations', async () => {
    await vaccinationsApi.listByPatient('pt-1');
    await vaccinationsApi.register('pt-1', { applicationDate: '15-05-2026', vaccineId: 'static-rabia', lot: 'A123', dose: '1 ml' });

    expect(getJson).toHaveBeenCalledWith('/pets/pt-1/vaccinations');
    expect(postJson).toHaveBeenCalledWith('/pets/pt-1/vaccinations', {
      applicationDate: '15-05-2026', vaccineId: 'static-rabia', lot: 'A123', dose: '1 ml',
    });
  });
});
