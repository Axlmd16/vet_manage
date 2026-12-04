import { ApiException } from '../../../../common/errors/api-exception.js';
import type { Gender, ReproductiveStatus } from '../../../../generated/prisma/client.js';
import { parseBirthDate } from './birth-date.js';

// Reglas y mensajes de los datos del paciente, compartidos por el registro (HU-07) y la actualización (HU-08).
export const PATIENT_MESSAGES = {
  registered: 'Paciente registrado exitosamente',
  updated: 'Datos del paciente actualizados exitosamente',
  missing: 'Por favor, complete todos los campos obligatorios',
  clientRequired: 'Debe seleccionar un cliente registrado',
  clientUnavailable: 'El cliente seleccionado no está disponible',
  clientDeactivated: 'El cliente está desactivado',
  invalidBirthDate: 'Fecha de nacimiento inválida',
  invalidMeasures: 'El peso y la talla deben ser valores numéricos mayores que cero',
  invalidGender: 'El sexo debe ser Macho o Hembra',
  invalidReproductiveStatus: 'El estado reproductivo debe ser Esterilizado, No esterilizado o Desconocido',
  nameTooLong: 'El nombre no puede exceder los 100 caracteres',
  colorTooLong: 'El color no puede exceder los 50 caracteres',
  measureTooLarge: 'El peso y la talla no pueden superar 9999.99',
  invalidId: 'Identificador inválido',
  speciesNotFound: 'La especie seleccionada no existe',
  speciesInactive: 'La especie seleccionada no está disponible',
  breedNotFound: 'La raza seleccionada no existe',
  breedInactive: 'La raza seleccionada no está disponible',
  breedMismatch: 'La raza no corresponde a la especie seleccionada',
  patientNotFound: 'Paciente no encontrado',
  deactivatedNotEditable: 'No se puede editar un paciente dado de baja',
} as const;

export const PATIENT_NAME_MAX = 100;
export const PATIENT_COLOR_MAX = 50;
export const PATIENT_MEASURE_MAX = 9999.99;
export const GENDERS: readonly string[] = ['MALE', 'FEMALE'];
export const REPRODUCTIVE_STATUSES: readonly string[] = ['STERILIZED', 'NOT_STERILIZED', 'UNKNOWN'];
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isBlank = (value: unknown) =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
export const text = (value: unknown) => (typeof value === 'string' ? value.trim() : String(value));

// Acepta números o textos numéricos ("12.5"); cualquier otra cosa es NaN.
export const toNumber = (value: unknown) => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(value)) return Number(value);
  return Number.NaN;
};

export const fail = (message: string, status: number, fields: string[], code: string) =>
  new ApiException(message, status, fields, code);

const fieldsWhere = (checks: [string, boolean][]) => checks.filter(([, invalid]) => invalid).map(([field]) => field);
const roundMeasure = (value: number) => Math.round(value * 100) / 100;

export function checkName(value: unknown): string {
  const name = text(value);
  if (name.length > PATIENT_NAME_MAX) throw fail(PATIENT_MESSAGES.nameTooLong, 400, ['name'], 'PATIENT_INVALID_NAME');
  return name;
}

export function checkGender(value: unknown): Gender {
  const gender = text(value);
  if (!GENDERS.includes(gender)) throw fail(PATIENT_MESSAGES.invalidGender, 400, ['gender'], 'PATIENT_INVALID_GENDER');
  return gender as Gender;
}

export function checkReproductiveStatus(value: unknown): ReproductiveStatus {
  const status = text(value);
  if (!REPRODUCTIVE_STATUSES.includes(status)) {
    throw fail(PATIENT_MESSAGES.invalidReproductiveStatus, 400, ['reproductiveStatus'], 'PATIENT_INVALID_REPRODUCTIVE_STATUS');
  }
  return status as ReproductiveStatus;
}

export function checkBirthDate(value: unknown): Date {
  const birthDate = parseBirthDate(value);
  if (!birthDate) throw fail(PATIENT_MESSAGES.invalidBirthDate, 400, ['birthDate'], 'PATIENT_INVALID_BIRTH_DATE');
  return birthDate;
}

// Valida juntos peso y talla para indicar todos los campos inválidos; un campo ausente (undefined) no se revisa.
export function checkMeasures(input: { weightKg?: unknown; heightCm?: unknown }): { weightKg?: number; heightCm?: number } {
  const entries = (['weightKg', 'heightCm'] as const)
    .filter((field) => input[field] !== undefined)
    .map((field) => [field, toNumber(input[field])] as const);

  // !(x > 0) también atrapa NaN.
  const invalid = fieldsWhere(entries.map(([field, value]) => [field, !(value > 0)]));
  if (invalid.length > 0) throw fail(PATIENT_MESSAGES.invalidMeasures, 400, invalid, 'PATIENT_INVALID_MEASURES');

  const tooLarge = fieldsWhere(entries.map(([field, value]) => [field, value > PATIENT_MEASURE_MAX]));
  if (tooLarge.length > 0) throw fail(PATIENT_MESSAGES.measureTooLarge, 400, tooLarge, 'PATIENT_INVALID_MEASURES');

  return Object.fromEntries(entries.map(([field, value]) => [field, roundMeasure(value)]));
}

export function checkColor(value: unknown): string | null {
  const color = isBlank(value) ? null : text(value);
  if (color && color.length > PATIENT_COLOR_MAX) throw fail(PATIENT_MESSAGES.colorTooLong, 400, ['color'], 'PATIENT_INVALID_COLOR');
  return color;
}
