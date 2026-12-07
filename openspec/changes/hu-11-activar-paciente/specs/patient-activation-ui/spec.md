## ADDED Requirements

### Requirement: Activate action in the patient record
The patient record in `/pets` SHALL show the button «Activar» only to users with `pets:activate` and only for patients with status «Inactivo». Pressing it SHALL open a confirmation that shows the transition «Inactivo → Activo».

#### Scenario: Positive - activation confirmed
- **WHEN** a Receptionist opens the record of an inactive patient, presses «Activar» and confirms
- **THEN** the record and the list show «Activo» and the message «Paciente activado exitosamente» is shown

#### Scenario: Positive - activation cancelled
- **WHEN** the user presses «Activar» and then «Cancelar»
- **THEN** no request is sent and the patient stays «Inactivo»

#### Scenario: Negative - deactivated or active patient
- **WHEN** the user opens the record of a patient «De baja» or «Activo»
- **THEN** the record does not show «Activar»

#### Scenario: Negative - role without permission
- **WHEN** a Veterinarian or a Veterinary Technician opens the record of an inactive patient
- **THEN** the record does not show «Activar»

#### Scenario: Negative - API error
- **WHEN** the API rejects the activation
- **THEN** the patient keeps its status and the API message is shown

### Requirement: Activate from the list and client status (Sprint 3 defects)
The column «Acciones» of the patient list SHALL show «Activar» for inactive patients with an active client, with the same confirmation. When the client is not active, the record SHALL NOT show «Activar» and SHALL explain why.

#### Scenario: Activate from the list (DEF-S3-38)
- **WHEN** a Receptionist presses «Activar» in the row of an inactive patient and confirms
- **THEN** the row shows «Activo» without opening the record

#### Scenario: Client not active (DEF-S3-35, DEF-S3-36)
- **WHEN** the record of an inactive patient belongs to a client «De baja» or «Inactivo»
- **THEN** «Activar» is not shown and the record explains that the client must be active
