import { getJson, postJson, putJson } from '../../../infrastructure/api/http-client';
import type { RegisterVaccinationDraft, UpdateVaccinationDraft, Vaccination, VaccinationChange, VaccineOption } from '../types';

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
  update(patientId: string, vaccinationId: string, draft: UpdateVaccinationDraft) {
    return putJson<Vaccination, UpdateVaccinationDraft>(`/pets/${patientId}/vaccinations/${vaccinationId}`, draft);
  },
  listChanges(patientId: string, vaccinationId: string) {
    return getJson<VaccinationChange[]>(`/pets/${patientId}/vaccinations/${vaccinationId}/changes`);
  },
};
