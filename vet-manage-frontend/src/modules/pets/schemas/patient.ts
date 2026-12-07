import type { Gender, PatientChanges, PatientSearchItem, RegisterPatientDraft, ReproductiveStatus } from '../types';

// Mismos mensajes y reglas que el API (patient-rules.ts y birth-date.ts).
export const PATIENT_FORM_MESSAGES = {
  missing: 'Por favor, complete todos los campos obligatorios',
  clientRequired: 'Debe seleccionar un cliente registrado',
  invalidBirthDate: 'Fecha de nacimiento inválida',
  invalidMeasures: 'El peso y la talla deben ser valores numéricos mayores que cero',
  weightTooLarge: 'El peso no puede superar 1500 kg',
  heightTooLarge: 'La talla no puede superar 300 cm',
  invalidNameCharacters: 'El nombre solo admite letras, números, espacios, puntos, guiones y apóstrofos',
  invalidColorCharacters: 'El color solo admite letras, espacios, comas, guiones y barras',
} as const;

export const PATIENT_WEIGHT_MAX_KG = 1500;
export const PATIENT_HEIGHT_MAX_CM = 300;
export const MAX_PATIENT_AGE_YEARS = 50;
const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} .'-]*$/u;
const COLOR_PATTERN = /^\p{L}[\p{L} ,/-]*$/u;

export type PatientFormInput = {
  name: string;
  speciesId: string;
  breedId: string;
  gender: Gender | '';
  birthDate: string;
  weightKg: string;
  heightCm: string;
  reproductiveStatus: ReproductiveStatus | '';
  color: string;
  clientId: string;
};

export type PatientField = keyof PatientFormInput;
export type PatientFieldErrors = Partial<Record<PatientField, string>>;

type PatientValidation =
  | { valid: true; value: RegisterPatientDraft; errors: null; message: null }
  | { valid: false; value: null; errors: PatientFieldErrors; message: string };

export const emptyPatientForm: PatientFormInput = {
  name: '',
  speciesId: '',
  breedId: '',
  gender: '',
  birthDate: '',
  weightKg: '',
  heightCm: '',
  reproductiveStatus: '',
  color: '',
  clientId: '',
};

const REQUIRED: PatientField[] = ['name', 'speciesId', 'breedId', 'gender', 'birthDate', 'weightKg', 'heightCm', 'reproductiveStatus'];
const NUMBER_PATTERN = /^\d+([.,]\d+)?$/;

// Igual que el backend: DD-MM-YYYY, fecha existente, no futura y de hace como máximo 50 años.
export function isValidBirthDate(value: string, today: Date = new Date()): boolean {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value.trim());
  if (!match) return false;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return false;
  const endOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (date.getTime() > endOfToday.getTime()) return false;
  // El 29-02 pasa al 28-02 cuando hace 50 años no fue bisiesto.
  const oldestYear = today.getFullYear() - MAX_PATIENT_AGE_YEARS;
  const lastDay = new Date(oldestYear, today.getMonth() + 1, 0).getDate();
  const oldest = new Date(oldestYear, today.getMonth(), Math.min(today.getDate(), lastDay));
  return date.getTime() >= oldest.getTime();
}

// Acepta coma o punto como separador decimal; devuelve NaN si no es un número positivo válido.
export function parseMeasure(value: string): number {
  const trimmed = value.trim();
  return NUMBER_PATTERN.test(trimmed) ? Number(trimmed.replace(',', '.')) : Number.NaN;
}

// DEF-S3-26: mientras se escribe, deja solo dígitos y un separador decimal con hasta 2 decimales.
export function sanitizeMeasureInput(value: string): string {
  const cleaned = value.replace(/[^\d.,]/g, '');
  const match = /^(\d{0,4})([.,]\d{0,2})?/.exec(cleaned);
  return match ? `${match[1]}${match[2] ?? ''}` : '';
}

// Inserta los guiones mientras se escribe: "10052024" → "10-05-2024".
export function maskBirthDate(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('-');
}

type DetailFields = Pick<PatientFormInput, 'name' | 'color'>;

// Límites de peso y talla (DEF-S3-22) y caracteres de nombre y color (DEF-S3-27), comunes al registro y la edición.
function detailError(
  input: DetailFields,
  weightKg: number,
  heightCm: number,
): { field: 'name' | 'color' | 'weightKg' | 'heightCm'; message: string } | null {
  if (weightKg > PATIENT_WEIGHT_MAX_KG) return { field: 'weightKg', message: PATIENT_FORM_MESSAGES.weightTooLarge };
  if (heightCm > PATIENT_HEIGHT_MAX_CM) return { field: 'heightCm', message: PATIENT_FORM_MESSAGES.heightTooLarge };
  if (!NAME_PATTERN.test(input.name.trim())) return { field: 'name', message: PATIENT_FORM_MESSAGES.invalidNameCharacters };
  const color = input.color.trim();
  if (color && !COLOR_PATTERN.test(color)) return { field: 'color', message: PATIENT_FORM_MESSAGES.invalidColorCharacters };
  return null;
}

export function validatePatientDraft(input: PatientFormInput, today: Date = new Date()): PatientValidation {
  const errors: PatientFieldErrors = {};

  for (const field of REQUIRED) {
    if (!input[field].trim()) errors[field] = 'Campo obligatorio';
  }
  if (!input.clientId) errors.clientId = PATIENT_FORM_MESSAGES.clientRequired;

  const missingOthers = REQUIRED.some((field) => errors[field]);
  if (missingOthers) return { valid: false, value: null, errors, message: PATIENT_FORM_MESSAGES.missing };
  if (errors.clientId) return { valid: false, value: null, errors, message: PATIENT_FORM_MESSAGES.clientRequired };

  if (!isValidBirthDate(input.birthDate, today)) {
    return {
      valid: false,
      value: null,
      errors: { birthDate: PATIENT_FORM_MESSAGES.invalidBirthDate },
      message: PATIENT_FORM_MESSAGES.invalidBirthDate,
    };
  }

  const weightKg = parseMeasure(input.weightKg);
  const heightCm = parseMeasure(input.heightCm);
  if (!(weightKg > 0)) errors.weightKg = PATIENT_FORM_MESSAGES.invalidMeasures;
  if (!(heightCm > 0)) errors.heightCm = PATIENT_FORM_MESSAGES.invalidMeasures;
  if (errors.weightKg || errors.heightCm) {
    return { valid: false, value: null, errors, message: PATIENT_FORM_MESSAGES.invalidMeasures };
  }

  const detail = detailError(input, weightKg, heightCm);
  if (detail) return { valid: false, value: null, errors: { [detail.field]: detail.message }, message: detail.message };

  return {
    valid: true,
    value: {
      name: input.name.trim(),
      speciesId: input.speciesId,
      breedId: input.breedId,
      gender: input.gender as Gender,
      birthDate: input.birthDate.trim(),
      weightKg,
      heightCm,
      reproductiveStatus: input.reproductiveStatus as ReproductiveStatus,
      color: input.color.trim() || undefined,
      clientId: input.clientId,
    },
    errors: null,
    message: null,
  };
}

// ---------- Actualización del paciente (HU-08) ----------

export const PATIENT_EDIT_MESSAGES = {
  noChanges: 'No hay cambios para guardar',
} as const;

export type PatientEditInput = Omit<PatientFormInput, 'clientId'>;
type PatientEditField = keyof PatientEditInput;
type PatientEditErrors = Partial<Record<PatientEditField, string>>;

type PatientEditValidation =
  | { valid: true; changes: PatientChanges; errors: null; message: null }
  | { valid: false; changes: null; errors: PatientEditErrors; message: string };

// Datos del paciente en el formato del formulario, para precargar la edición.
export function toPatientEditInput(patient: PatientSearchItem): PatientEditInput {
  return {
    name: patient.name,
    speciesId: patient.species.id,
    breedId: patient.breed.id,
    gender: patient.gender,
    birthDate: patient.birthDate,
    weightKg: String(patient.weightKg),
    heightCm: String(patient.heightCm),
    reproductiveStatus: patient.reproductiveStatus,
    color: patient.color ?? '',
  };
}

// Mismas reglas que el registro; devuelve solo los campos que cambiaron.
export function validatePatientChanges(
  initial: PatientEditInput,
  input: PatientEditInput,
  today: Date = new Date(),
): PatientEditValidation {
  const errors: PatientEditErrors = {};
  for (const field of REQUIRED) {
    const key = field as PatientEditField;
    if (!input[key].trim()) errors[key] = 'Campo obligatorio';
  }
  if (Object.keys(errors).length > 0) return { valid: false, changes: null, errors, message: PATIENT_FORM_MESSAGES.missing };

  if (!isValidBirthDate(input.birthDate, today)) {
    return {
      valid: false,
      changes: null,
      errors: { birthDate: PATIENT_FORM_MESSAGES.invalidBirthDate },
      message: PATIENT_FORM_MESSAGES.invalidBirthDate,
    };
  }

  const weightKg = parseMeasure(input.weightKg);
  const heightCm = parseMeasure(input.heightCm);
  if (!(weightKg > 0)) errors.weightKg = PATIENT_FORM_MESSAGES.invalidMeasures;
  if (!(heightCm > 0)) errors.heightCm = PATIENT_FORM_MESSAGES.invalidMeasures;
  if (errors.weightKg || errors.heightCm) {
    return { valid: false, changes: null, errors, message: PATIENT_FORM_MESSAGES.invalidMeasures };
  }

  const detail = detailError(input, weightKg, heightCm);
  if (detail) return { valid: false, changes: null, errors: { [detail.field]: detail.message }, message: detail.message };

  const changes: PatientChanges = {};
  const name = input.name.trim();
  if (name !== initial.name.trim()) changes.name = name;
  if (input.speciesId !== initial.speciesId) changes.speciesId = input.speciesId;
  if (input.breedId !== initial.breedId) changes.breedId = input.breedId;
  if (input.gender !== initial.gender) changes.gender = input.gender as Gender;
  if (input.birthDate.trim() !== initial.birthDate) changes.birthDate = input.birthDate.trim();
  if (weightKg !== parseMeasure(initial.weightKg)) changes.weightKg = weightKg;
  if (heightCm !== parseMeasure(initial.heightCm)) changes.heightCm = heightCm;
  if (input.reproductiveStatus !== initial.reproductiveStatus) {
    changes.reproductiveStatus = input.reproductiveStatus as ReproductiveStatus;
  }
  const color = input.color.trim();
  if (color !== initial.color.trim()) changes.color = color || null;

  return { valid: true, changes, errors: null, message: null };
}
