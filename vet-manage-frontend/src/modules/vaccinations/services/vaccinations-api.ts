import { getJson, postJson } from '../../../infrastructure/api/http-client';
import type { RegisterVaccinationDraft, Vaccination, VaccineOption } from '../types';

export const vaccinationsApi = {
  // TEMPORAL: lista fija del API hasta que el Módulo 3 exponga sus productos.
  listVaccines() {
    return getJson<VaccineOption[]>('/vaccinations/vaccines');
  },
  listByPatient(patientId: string) {
    return getJson<Vaccination[]>(`/pets/${patientId}/vaccinations`);
  },
  register(patientId: string, draft: RegisterVaccinationDraft) {
    return postJson<Vaccination, RegisterVaccinationDraft>(`/pets/${patientId}/vaccinations`, draft);
  },
};
