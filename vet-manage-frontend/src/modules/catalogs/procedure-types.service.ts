import { getJson, postJson } from '../../infrastructure/api/http-client';

export interface ProcedureType {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterProcedureTypeDraft {
  name: string;
  description?: string;
}

export const procedureTypesApi = {
  list() {
    return getJson<ProcedureType[]>('/procedure-types');
  },
  listActive() {
    return getJson<Pick<ProcedureType, 'id' | 'name'>[]>('/procedure-types/active');
  },
  register(draft: RegisterProcedureTypeDraft) {
    return postJson<ProcedureType, RegisterProcedureTypeDraft>('/procedure-types', draft);
  },
};
