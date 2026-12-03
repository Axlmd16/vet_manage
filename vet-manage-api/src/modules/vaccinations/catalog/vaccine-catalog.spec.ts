import { describe, expect, it } from 'vitest';
import { StaticVaccineCatalog } from './vaccine-catalog.js';

describe('StaticVaccineCatalog (HU-21, temporal)', () => {
  it('lista vacunas con id único, nombre y laboratorio, sin producto del inventario', async () => {
    const vaccines = await new StaticVaccineCatalog().list();

    expect(vaccines.length).toBeGreaterThan(0);
    expect(new Set(vaccines.map((vaccine) => vaccine.id)).size).toBe(vaccines.length);
    for (const vaccine of vaccines) {
      expect(vaccine.name).not.toBe('');
      expect(vaccine.laboratory).not.toBe('');
      expect(vaccine.productId).toBeNull();
    }
  });

  it('busca por id y devuelve null si no existe', async () => {
    const catalog = new StaticVaccineCatalog();

    await expect(catalog.findById('static-rabia')).resolves.toMatchObject({ name: 'Rabia' });
    await expect(catalog.findById('no-existe')).resolves.toBeNull();
  });

  it('devuelve copias: modificar el resultado no cambia el catálogo', async () => {
    const catalog = new StaticVaccineCatalog();
    const [first] = await catalog.list();
    first.name = 'Modificada';

    await expect(catalog.findById(first.id)).resolves.not.toMatchObject({ name: 'Modificada' });
  });
});
