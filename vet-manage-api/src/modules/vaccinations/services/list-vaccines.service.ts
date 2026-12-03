import { Inject, Injectable } from '@nestjs/common';
import { VACCINE_CATALOG, type VaccineCatalog } from '../catalog/vaccine-catalog.js';

export type VaccineListItem = { id: string; name: string; laboratory: string };

// Vacunas que se pueden elegir al registrar (HU-21). Hoy salen de la lista fija; luego, del inventario.
@Injectable()
export class ListVaccinesService {
  constructor(@Inject(VACCINE_CATALOG) private readonly catalog: VaccineCatalog) {}

  async list(): Promise<VaccineListItem[]> {
    return (await this.catalog.list()).map(({ id, name, laboratory }) => ({ id, name, laboratory }));
  }
}
