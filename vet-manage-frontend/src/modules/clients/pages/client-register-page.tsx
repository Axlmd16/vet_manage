import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InfoIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { PageHeader } from '../../../common/ui';
import { ClientField as Field } from '../components/client-field';
import { ClientPhoneField } from '../components/client-phone-field';
import {
  buildClientInput,
  DEFAULT_PHONE_CODE,
  describeApiError,
  IDENTIFICATION_LABELS,
  IDENTIFICATION_LENGTH,
  registrationOutcome,
  validateRegistration,
} from '../form-rules';
import type { FieldErrors, Form } from '../form-rules';
import { clientsApi } from '../services/clients-api';
import type { IdentificationType } from '../types';
import './client-register-page.css';

const IDENTIFICATION_OPTIONS: readonly IdentificationType[] = ['CEDULA', 'RUC'];

const emptyForm: Form = {
  identificationType: 'CEDULA',
  identification: '',
  firstName: '',
  lastName: '',
  email: '',
  phoneCountryCode: DEFAULT_PHONE_CODE,
  phone: '',
  address: '',
};

export function ClientRegisterPage() {
  const [form, setForm] = useState<Form>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  function update(field: keyof Form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  // Al cambiar entre cédula y RUC se limpia el número, porque cambia su longitud y su validación.
  function changeIdentificationType(value: IdentificationType) {
    if (value === form.identificationType) return;
    setForm((current) => ({ ...current, identificationType: value, identification: '' }));
    setErrors((current) => ({ ...current, identificationType: undefined, identification: undefined }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const validation = validateRegistration(form);
    if (validation.message) {
      setErrors(validation.errors);
      showToast(validation.message, 'error');
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const client = await clientsApi.register(buildClientInput(form));
      const outcome = registrationOutcome(client);
      showToast(outcome.message, outcome.type);
      navigate('/clients');
    } catch (cause) {
      const failure = describeApiError(cause);
      setErrors(failure.errors);
      showToast(failure.message, 'error');
      setSaving(false);
    }
  }

  return (
    <section className="client-register-page vm-scope">
      <PageHeader
        breadcrumb={
          <>
            <Link to="/clients">Clientes</Link>
            <span aria-hidden="true">/</span>
            <span>Registrar cliente</span>
          </>
        }
        title="Registrar cliente"
        description="Los campos con * son obligatorios. Después podrás registrar sus mascotas."
      />

      <form className="vm-card client-register-form" onSubmit={submit} noValidate>
        <section className="client-register-section">
          <div className="client-register-section__info">
            <h2>Identificación</h2>
            <p>La cédula o el RUC identifican al cliente en todo el sistema y no se pueden modificar luego.</p>
          </div>
          <div className="client-register-section__grid-2">
            <div className="vm-field">
              <span className="vm-field__label">
                Tipo de identificación<b className="vm-field__required"> *</b>
              </span>
              <div className="client-id-toggle" role="radiogroup" aria-label="Tipo de identificación">
                {IDENTIFICATION_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={form.identificationType === option}
                    disabled={saving}
                    onClick={() => changeIdentificationType(option)}
                  >
                    {IDENTIFICATION_LABELS[option]}
                  </button>
                ))}
              </div>
              {errors.identificationType && <small className="vm-field__error">{errors.identificationType}</small>}
            </div>

            <Field
              label={`Número de ${IDENTIFICATION_LABELS[form.identificationType]}`}
              required
              error={errors.identification}
            >
              <input
                value={form.identification}
                inputMode="numeric"
                maxLength={IDENTIFICATION_LENGTH[form.identificationType]}
                placeholder={`${IDENTIFICATION_LENGTH[form.identificationType]} dígitos`}
                autoComplete="off"
                disabled={saving}
                aria-invalid={Boolean(errors.identification)}
                onChange={(event) => update('identification', event.target.value.replace(/\D/g, ''))}
              />
            </Field>
          </div>
        </section>

        <section className="client-register-section">
          <div className="client-register-section__info">
            <h2>Datos personales</h2>
            <p>Entre 3 y 100 caracteres cada uno.</p>
          </div>
          <div className="client-register-section__grid-2">
            <Field label="Nombres" required error={errors.firstName}>
              <input
                value={form.firstName}
                maxLength={100}
                placeholder="Nombres completos"
                disabled={saving}
                aria-invalid={Boolean(errors.firstName)}
                onChange={(event) => update('firstName', event.target.value)}
              />
            </Field>
            <Field label="Apellidos" required error={errors.lastName}>
              <input
                value={form.lastName}
                maxLength={100}
                placeholder="Apellidos completos"
                disabled={saving}
                aria-invalid={Boolean(errors.lastName)}
                onChange={(event) => update('lastName', event.target.value)}
              />
            </Field>
          </div>
        </section>

        <section className="client-register-section">
          <div className="client-register-section__info">
            <h2>Contacto</h2>
            <p>Al correo llegarán las credenciales de acceso del cliente.</p>
          </div>
          <div className="client-register-section__grid-2">
            <Field label="Correo electrónico" required error={errors.email}>
              <input
                type="email"
                value={form.email}
                maxLength={255}
                placeholder="cliente@correo.com"
                autoComplete="off"
                disabled={saving}
                aria-invalid={Boolean(errors.email)}
                onChange={(event) => update('email', event.target.value)}
              />
            </Field>
            <ClientPhoneField
              code={form.phoneCountryCode}
              number={form.phone}
              codeError={errors.phoneCountryCode}
              numberError={errors.phone}
              disabled={saving}
              onCodeChange={(value) => update('phoneCountryCode', value)}
              onNumberChange={(value) => update('phone', value)}
            />
          </div>
        </section>

        <section className="client-register-section">
          <div className="client-register-section__info">
            <h2>Dirección</h2>
            <p>Domicilio de contacto del propietario.</p>
          </div>
          <div className="client-register-section__fields">
            <Field label="Dirección" required error={errors.address}>
              <input
                value={form.address}
                maxLength={255}
                placeholder="Av. Universitaria y Lourdes"
                autoComplete="off"
                disabled={saving}
                aria-invalid={Boolean(errors.address)}
                onChange={(event) => update('address', event.target.value)}
              />
            </Field>

            <div className="client-register-note">
              <InfoIcon size={18} />
              <p>Se enviará una contraseña temporal al correo registrado para que el cliente acceda al sistema.</p>
            </div>
          </div>
        </section>

        <footer className="client-register-footer">
          <span className="client-register-footer__hint">
            Al editar, el tipo y número de identificación quedan bloqueados.
          </span>
          <div className="client-register-footer__actions">
            <Link className="vm-btn vm-btn--secondary" to="/clients">Cancelar</Link>
            <button className="vm-btn vm-btn--primary" type="submit" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar cliente'}
            </button>
          </div>
        </footer>
      </form>
    </section>
  );
}
