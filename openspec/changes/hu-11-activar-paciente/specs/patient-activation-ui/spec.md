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
