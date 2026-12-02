## ADDED Requirements

### Requirement: Vaccinations section in the patient record
The patient record in `/pets` SHALL show a section «Vacunaciones» to users with `vaccinations:read`, listing the patient's vaccinations by application date, newest first, with the vaccine, laboratory, lot, dose, next date, responsible and registration date and time (`DD-MM-AAAA HH:mm`). It SHALL show the button «Registrar vacunación» only to users with `vaccinations:create` and only for active patients.

#### Scenario: Positive - section and button
- **WHEN** a Veterinarian opens the record of an active patient
- **THEN** the record shows the section «Vacunaciones» and the button «Registrar vacunación»

#### Scenario: Negative - role without permission
- **WHEN** a Receptionist opens a patient record
- **THEN** the record does not show the section «Vacunaciones» nor the button

#### Scenario: Negative - inactive or deactivated patient
- **WHEN** a Veterinary Technician opens the record of an inactive or deactivated patient
- **THEN** the button «Registrar vacunación» is not shown

### Requirement: Vaccination form
The form SHALL show the patient's current weight in its header, a vaccine selector with the laboratory shown read-only, and the fields application date, lot, dose, next vaccine date and observations. It SHALL apply the same rules as the API before sending, highlight the invalid fields and show the same messages. It SHALL NOT have fields for the responsible user or the registration time.

#### Scenario: Positive - current weight in the header
- **WHEN** the form opens for a patient that weighs 12.5 kg
- **THEN** the header shows «Peso vigente: 12,5 kg»

#### Scenario: Positive - registration saved
- **WHEN** the user fills the required fields with valid values and presses «Guardar»
- **THEN** the form closes, «Vacunación registrada exitosamente» is shown and the vaccination appears at the top of the list

#### Scenario: Negative - empty or invalid fields
- **WHEN** the user leaves the lot empty or enters the dose "0 ml" and presses «Guardar»
- **THEN** no request is sent, the fields are highlighted and the corresponding message is shown

#### Scenario: Negative - API error
- **WHEN** the API rejects the registration
- **THEN** the form stays open with the entered data and shows the API message

#### Scenario: Positive - cancel
- **WHEN** the user presses «Cancelar»
- **THEN** the form closes without sending a request
