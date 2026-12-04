import { Injectable } from '@nestjs/common';

export type VaccineOption = {
  id: string;
  name: string;
  laboratory: string;
  // Producto del inventario (Módulo 3); null mientras se use la lista fija.
  productId: string | null;
};

// Origen de las vacunas que se pueden elegir. Los servicios dependen solo de esta interfaz.
export interface VaccineCatalog {
  list(): Promise<VaccineOption[]>;
  findById(id: string): Promise<VaccineOption | null>;
}

export const VACCINE_CATALOG = Symbol('VACCINE_CATALOG');

// TEMPORAL (decisión del PO, 02/12/2026): el Módulo 3 todavía no expone sus productos.
// Cuando lo haga, se registra un adaptador del inventario con el token VACCINE_CATALOG en lugar de esta lista.
const STATIC_VACCINES: readonly VaccineOption[] = [
  { id: 'static-rabia', name: 'Rabia', laboratory: 'Zoetis', productId: null },
  { id: 'static-sextuple-canina', name: 'Séxtuple canina', laboratory: 'Zoetis', productId: null },
  { id: 'static-parvovirus', name: 'Parvovirus canino', laboratory: 'MSD Salud Animal', productId: null },
  { id: 'static-moquillo', name: 'Moquillo (distemper)', laboratory: 'MSD Salud Animal', productId: null },
  { id: 'static-leptospirosis', name: 'Leptospirosis', laboratory: 'Boehringer Ingelheim', productId: null },
  { id: 'static-triple-felina', name: 'Triple felina', laboratory: 'Boehringer Ingelheim', productId: null },
  { id: 'static-leucemia-felina', name: 'Leucemia felina', laboratory: 'Virbac', productId: null },
];

@Injectable()
export class StaticVaccineCatalog implements VaccineCatalog {
  async list(): Promise<VaccineOption[]> {
    return STATIC_VACCINES.map((vaccine) => ({ ...vaccine }));
  }

  async findById(id: string): Promise<VaccineOption | null> {
    const vaccine = STATIC_VACCINES.find((item) => item.id === id);
    return vaccine ? { ...vaccine } : null;
  }
}
