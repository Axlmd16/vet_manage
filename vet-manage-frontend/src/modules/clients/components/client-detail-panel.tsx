import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckIcon,
  HomeIcon,
  IdCardIcon,
  InfoIcon,
  MailIcon,
  PauseIcon,
  PencilIcon,
  PhoneIcon,
  PlayIcon,
  PlusIcon,
} from '../../../common/components/icons';
import { ActionTile, CopyButton, PanelDangerCard, SidePanel } from '../../../common/ui';
import { formatPhone, IDENTIFICATION_LABELS } from '../form-rules';
import { clientsApi } from '../services/clients-api';
import type { ClientListItem, ClientPet, UpdateClientInput } from '../types';
import { ClientEditForm } from './client-edit-form';
import { ClientStatusTag } from './client-status-tag';

export type ClientDetailPermissions = {
  canUpdate: boolean;
  canCreatePet?: boolean;
  canReadPets?: boolean;
  canInactivate: boolean;
  canActivate: boolean;
  canDeactivate: boolean;
};

type ClientDetailPanelProps = {
  client: ClientListItem | null;
  permissions: ClientDetailPermissions;
  onEdit: (clientId: string, input: UpdateClientInput) => Promise<void>;
  onStatusChange: (client: ClientListItem, targetStatus: 'ACTIVE' | 'INACTIVE') => void;
  onDeactivate: (client: ClientListItem) => void;
  onClose: () => void;
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

// Colores de la inicial de cada mascota, como en el prototipo.
const PET_TONES = [
  ['#ffede3', '#b4552a'],
  ['#e6f1ff', '#2f5fd0'],
  ['#efeaff', '#6b4fc8'],
  ['#e6f7ef', '#1e7a52'],
  ['#fff4dc', '#96600f'],
] as const;

type PetsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: ClientPet[] };

export function ClientDetailPanel(props: ClientDetailPanelProps) {
  if (!props.client) return null;
  return <ClientDetailPanelContent key={props.client.id} {...props} client={props.client} />;
}

function ClientDetailPanelContent({
  client,
  permissions,
  onEdit,
  onStatusChange,
  onDeactivate,
  onClose,
}: Omit<ClientDetailPanelProps, 'client'> & { client: ClientListItem }) {
  const editFormId = useId();
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [savingEdit, setSavingEdit] = useState(false);
  const [petsState, setPetsState] = useState<PetsState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    clientsApi
      .pets(client.id)
      .then((loaded) => {
        if (!cancelled) setPetsState({ status: 'ready', items: loaded });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setPetsState({
            status: 'error',
            message: cause instanceof Error ? cause.message : 'No se pudieron cargar las mascotas.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [client.id]);

  const fullName = `${client.firstName} ${client.lastName}`;
  const isDeactivated = client.status === 'DEACTIVATED';
  const canEdit = permissions.canUpdate && !isDeactivated;
  const canCreatePet = Boolean(permissions.canCreatePet) && client.status === 'ACTIVE';
  const canInactivate = permissions.canInactivate && client.status === 'ACTIVE';
  const canActivate = permissions.canActivate && client.status === 'INACTIVE';
  const canDeactivate = permissions.canDeactivate && !isDeactivated;
  const hasViewActions = canEdit || canCreatePet || canInactivate || canActivate;

  async function handleSaveEdit(input: UpdateClientInput) {
    await onEdit(client.id, input);
    setSavingEdit(false);
    setMode('view');
  }

  const initials = `${client.firstName.trim()[0] ?? ''}${client.lastName.trim()[0] ?? ''}`.toUpperCase();
  const header = (
    <div className="vm-detail-head">
      <span
        className={`vm-detail-head__avatar vm-detail-head__avatar--round${isDeactivated ? ' vm-detail-head__avatar--muted' : ''}`}
        aria-hidden="true"
      >
        {initials}
      </span>
      <div className="vm-detail-head__text">
        <h2 className="vm-detail-head__name">{fullName}</h2>
        <span className="vm-detail-head__sub">
          {mode === 'edit'
            ? `${IDENTIFICATION_LABELS[client.identificationType]} ${client.identification}`
            : client.email}
        </span>
        <ClientStatusTag status={client.status} />
      </div>
    </div>
  );

  const footer = mode === 'edit' ? (
    <div className="client-panel__footer-edit">
      <button
        type="button"
        className="vm-btn vm-btn--secondary"
        disabled={savingEdit}
        onClick={() => setMode('view')}
      >
        Cancelar
      </button>
      <button
        type="submit"
        form={editFormId}
        className="vm-btn vm-btn--primary"
        disabled={savingEdit}
      >
        <CheckIcon size={15} />
        {savingEdit ? 'Guardando…' : 'Guardar Cambios'}
      </button>
    </div>
  ) : undefined;

  const contactRows = [
    { key: 'id', label: IDENTIFICATION_LABELS[client.identificationType], value: client.identification, icon: <IdCardIcon size={17} />, num: true },
    { key: 'email', label: 'Correo', value: client.email, icon: <MailIcon size={17} /> },
    { key: 'phone', label: 'Teléfono', value: formatPhone(client), icon: <PhoneIcon size={17} />, num: true },
    { key: 'address', label: 'Dirección', value: client.address ?? '', icon: <HomeIcon size={17} />, empty: 'Sin dirección registrada' },
  ];

  return (
    <SidePanel
      open
      onClose={onClose}
      ariaLabel={`Detalle de ${fullName}`}
      className="vm-panel--wide"
      closeDisabled={savingEdit}
      header={header}
      footer={footer}
    >
      {mode === 'view' && hasViewActions && (
        <div className="vm-tiles" role="group" aria-label="Acciones del cliente">
          {canEdit && (
            <ActionTile
              icon={<PencilIcon size={18} />}
              tone="primary"
              label="Editar datos"
              hint="Contacto y dirección"
              onClick={() => setMode('edit')}
            />
          )}
          {canCreatePet && (
            <ActionTile
              icon={<PlusIcon size={18} />}
              tone="success"
              label="Nueva mascota"
              hint="Para este cliente"
              to="/pets/new"
              linkState={{
                client: {
                  id: client.id,
                  identification: client.identification,
                  firstName: client.firstName,
                  lastName: client.lastName,
                },
              }}
            />
          )}
          {canInactivate && (
            <ActionTile
              icon={<PauseIcon size={18} />}
              tone="warning"
              label="Inactivar"
              hint="Deja de ser elegible"
              onClick={() => onStatusChange(client, 'INACTIVE')}
            />
          )}
          {canActivate && (
            <ActionTile
              icon={<PlayIcon size={18} />}
              tone="success"
              label="Activar"
              hint="Vuelve a citas y ventas"
              onClick={() => onStatusChange(client, 'ACTIVE')}
            />
          )}
        </div>
      )}

      {isDeactivated && (
        <div className="vm-callout vm-callout--muted" role="group" aria-label="Datos de la baja">
          <span className="vm-callout__icon"><InfoIcon size={16} /></span>
          <div className="vm-callout__copy">
            <strong>Cliente dado de baja el {formatDate(client.deactivatedAt)}</strong>
            <span>Por {client.deactivatedBy ?? '—'}. Motivo: {client.deactivationReason ?? '—'}.</span>
          </div>
        </div>
      )}

      {client.status === 'INACTIVE' && mode === 'view' && (
        <div className="vm-callout">
          <span className="vm-callout__icon"><PauseIcon size={16} /></span>
          <div className="vm-callout__copy">
            <strong>Cliente inactivo</strong>
            <span>No se puede elegir en citas ni ventas.</span>
          </div>
        </div>
      )}

      {mode === 'edit' ? (
        <ClientEditForm
          key={client.id}
          client={client}
          formId={editFormId}
          onSubmit={handleSaveEdit}
          onSavingChange={setSavingEdit}
        />
      ) : (
        <section className="vm-box" aria-label="Información de contacto">
          <h3 className="vm-box__head">
            Información de contacto
            <span className="vm-box__head-aside">Registrado el {formatDate(client.createdAt)}</span>
          </h3>
          <dl style={{ margin: 0 }}>
            {contactRows.map((row) => {
              const value = row.value || row.empty || '—';
              return (
                <div className="vm-box__row" key={row.key}>
                  <span className="vm-box__row-icon">{row.icon}</span>
                  <div className="vm-box__row-copy">
                    <dt>{row.label}</dt>
                    <dd className={row.num ? 'vm-table__num' : undefined}>{value}</dd>
                  </div>
                  {row.value && <CopyButton value={row.value} label={row.label.toLowerCase()} />}
                </div>
              );
            })}
          </dl>
        </section>
      )}

      <section className="vm-box" aria-label="Mascotas del cliente">
        <h3 className="vm-box__head">
          Mascotas
          {petsState.status === 'ready' && <span className="vm-box__count">{petsState.items.length}</span>}
        </h3>
        {petsState.status === 'loading' ? (
          <div className="vm-box__row vm-box__row--empty">Cargando mascotas…</div>
        ) : petsState.status === 'error' ? (
          <div className="vm-box__row vm-box__row--empty" role="alert">{petsState.message}</div>
        ) : petsState.items.length > 0 ? (
          petsState.items.map((pet, index) => {
            const tone = PET_TONES[index % PET_TONES.length];
            const content = (
              <>
                <span
                  className="vm-box__row-icon vm-box__row-icon--letter"
                  style={{ background: tone[0], color: tone[1] }}
                  aria-hidden="true"
                >
                  {pet.name.trim()[0]?.toUpperCase()}
                </span>
                <span className="vm-box__row-copy">
                  <span className="vm-box__row-value">{pet.name}</span>
                  <span className="vm-box__row-label">{pet.species} · {pet.breed}</span>
                </span>
                {permissions.canReadPets && <span className="vm-box__row-link">Ver ficha</span>}
              </>
            );
            return permissions.canReadPets ? (
              <Link
                key={pet.id}
                className="vm-box__row"
                to={`/pets/${pet.id}`}
                aria-label={`Ver ficha de ${pet.name}`}
              >
                {content}
              </Link>
            ) : (
              <div key={pet.id} className="vm-box__row">{content}</div>
            );
          })
        ) : (
          <div className="vm-box__row vm-box__row--empty">Sin mascotas registradas</div>
        )}
      </section>

      {mode === 'view' && canDeactivate && (
        <PanelDangerCard
          title="Dar de baja"
          description="Es definitivo: el cliente no podrá reactivarse. Facturas e historial se conservan."
          actionLabel="Dar de baja"
          onAction={() => onDeactivate(client)}
        />
      )}
    </SidePanel>
  );
}
