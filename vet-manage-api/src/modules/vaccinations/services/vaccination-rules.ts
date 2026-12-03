import { ApiException } from '../../../common/errors/api-exception.js';
import type { DoseUnit } from '../../../generated/prisma/client.js';
import { clinicToday } from '../../pets/services/patients/birth-date.js';

export const VACCINATION_MESSAGES = {
  registered: 'Vacunación registrada exitosamente',
  listed: 'Vacunaciones consultadas correctamente',
  missing: 'Por favor, complete todos los campos obligatorios',
  invalidApplicationDate: 'Fecha de aplicación inválida',
  futureApplicationDate: 'La fecha de aplicación no puede ser posterior a la fecha actual',
  beforeBirth: 'La fecha de aplicación no puede ser anterior a la fecha de nacimiento del paciente',
  invalidNextDoseDate: 'Fecha de la próxima vacuna inválida',
  nextDoseNotAfter: 'La fecha de la próxima vacuna debe ser posterior a la fecha de aplicación',
  invalidDose: 'La dosis debe ser una cantidad mayor a cero con su unidad (ml, mg, tableta o dosis)',
  invalidLot: 'El lote solo admite letras, números y guiones, hasta 20 caracteres',
  observationsTooLong: 'Las observaciones no pueden superar 500 caracteres',
  vaccineUnavailable: 'La vacuna seleccionada no está disponible',
  patientNotFound: 'Paciente no encontrado',
  patientNotActive: 'Solo se pueden registrar vacunaciones de pacientes activos',
} as const;

export const OBSERVATIONS_MAX = 500;
export const REQUIRED_FIELDS = ['applicationDate', 'vaccineId', 'lot', 'dose'] as const;

const DATE_PATTERN = /^(\d{2})-(\d{2})-(\d{4})$/;
const LOT_PATTERN = /^[A-Za-z0-9-]{1,20}$/;
// Hasta 4 enteros y 2 decimales (máximo 9999,99), coma o punto, y una unidad permitida.
const DOSE_PATTERN = /^(\d{1,4}(?:[.,]\d{1,2})?)\s*(ml|mg|tabletas?|dosis)$/i;

const UNITS: Record<string, DoseUnit> = { ml: 'ML', mg: 'MG', tableta: 'TABLET', tabletas: 'TABLET', dosis: 'DOSE' };
export const DOSE_UNIT_LABELS: Record<DoseUnit, string> = { ML: 'ml', MG: 'mg', TABLET: 'tableta', DOSE: 'dosis' };

export const fail = (message: string, status: number, fields: string[], code: string) =>
  new ApiException(message, status, fields, code);

export const isBlank = (value: unknown) =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

// Fecha DD-MM-AAAA existente, como medianoche UTC. null si el formato o el día no existen.
export function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string') return null;
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists ? date : null;
}

export function formatDate(date: Date): string {
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${date.getUTCFullYear()}`;
}

// «Hoy» en la zona horaria de la clínica, no en la del servidor.
export const isAfterToday = (date: Date, now: Date = new Date()) => date.getTime() > clinicToday(now);

export function parseDose(value: unknown): { amount: number; unit: DoseUnit } | null {
  if (typeof value !== 'string') return null;
  const match = DOSE_PATTERN.exec(value.trim());
  if (!match) return null;
  const amount = Number(match[1].replace(',', '.'));
  if (!(amount > 0)) return null;
  return { amount, unit: UNITS[match[2].toLowerCase()] };
}

export const isValidLot = (value: string) => LOT_PATTERN.test(value);

export const formatDose = (amount: number, unit: DoseUnit) => `${String(amount).replace('.', ',')} ${DOSE_UNIT_LABELS[unit]}`;
