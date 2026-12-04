## ADDED Requirements

### Requirement: Edit action in the patient record
The patient record in `/pets` SHALL show the button «Editar» only to users with `pets:update` and only when the patient status is not `DEACTIVATED`.

#### Scenario: Positive - edit available
- **WHEN** a Receptionist opens the record of an active or inactive patient
- **THEN** the record shows «Editar»

#### Scenario: Negative - deactivated patient
- **WHEN** a Manager opens the record of a patient with status «De baja»
- **THEN** the record does not show «Editar» and the data stay read-only

#### Scenario: Negative - Veterinary Technician
- **WHEN** a Veterinary Technician opens a patient record
- **THEN** the record does not show «Editar» and only allows consulting the data

### Requirement: Edit form
The edit form SHALL load the current data, show the patient code and the client in read-only mode and apply the same client-side rules as the registration form before sending. It SHALL send only the modified fields.

#### Scenario: Positive - save changes
- **WHEN** the user changes the weight and presses «Guardar»
- **THEN** the form sends only `weightKg`, shows «Datos del paciente actualizados exitosamente» and the record shows the new weight

#### Scenario: Positive - code and client read-only
- **WHEN** the edit form opens
- **THEN** the code and the client are shown as text, not as editable fields

#### Scenario: Negative - required field empty
- **WHEN** the user clears the name and presses «Guardar»
- **THEN** no request is sent, the field is highlighted and «Por favor, complete todos los campos obligatorios» is shown

#### Scenario: Negative - API rejects the change
- **WHEN** the API answers an error
- **THEN** the form stays open with the entered data and shows the API message

#### Scenario: Positive - cancel
- **WHEN** the user presses «Cancelar»
- **THEN** the form closes without sending a request and the record keeps the previous data
