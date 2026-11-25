## ADDED Requirements

### Requirement: Search breeds by name
<<<<<<< HEAD
<<<<<<< HEAD
`BreedsPage` SHALL show a search field «Buscar raza por nombre» (maximum 100 characters). The list SHALL update with the breeds that match, without distinguishing case or accents, after the user stops typing for 300 ms, and SHALL return to the full list when the field is cleared.

#### Scenario: Positive - search by name
- **WHEN** the Veterinarian types "labra" in the search field
- **THEN** the table shows only the breeds whose name contains "labra"

#### Scenario: Positive - clear the search
- **WHEN** the user clears the search field
- **THEN** the table shows all the breeds again

#### Scenario: Boundary - search field limit
- **WHEN** the user types or pastes more than 100 characters
- **THEN** the field keeps only the first 100 characters

### Requirement: Filter breeds by species
`BreedsPage` SHALL show a species filter with the option «Todas las especies» and every registered species, active or inactive. Selecting a species SHALL show only its breeds; the filter SHALL combine with the name search.

#### Scenario: Positive - filter by species
- **WHEN** the Receptionist selects "Felino"
- **THEN** the table shows only breeds of Felino

#### Scenario: Positive - search and filter combined
=======
`BreedsPage` SHALL show a search field «Buscar raza por nombre». The list SHALL update with the breeds that match, without distinguishing case or accents, after the user stops typing for 300 ms, and SHALL return to the full list when the field is cleared.
=======
`BreedsPage` SHALL show a search field «Buscar raza por nombre» (maximum 100 characters). The list SHALL update with the breeds that match, without distinguishing case or accents, after the user stops typing for 300 ms, and SHALL return to the full list when the field is cleared.
>>>>>>> 0b0ce81 (docs(openspec): HU-20 con casos límite y sin acceso del Administrador a razas)

#### Scenario: Positive - search by name
- **WHEN** the Veterinarian types "labra" in the search field
- **THEN** the table shows only the breeds whose name contains "labra"

#### Scenario: Positive - clear the search
- **WHEN** the user clears the search field
- **THEN** the table shows all the breeds again

#### Scenario: Boundary - search field limit
- **WHEN** the user types or pastes more than 100 characters
- **THEN** the field keeps only the first 100 characters

### Requirement: Filter breeds by species
`BreedsPage` SHALL show a species filter with the option «Todas las especies» and every registered species, active or inactive. Selecting a species SHALL show only its breeds; the filter SHALL combine with the name search.

#### Scenario: Positive - filter by species
- **WHEN** the Receptionist selects "Felino"
- **THEN** the table shows only breeds of Felino

<<<<<<< HEAD
#### Scenario: Search and filter combined
>>>>>>> c741737 (docs(openspec): proponer el cambio de HU-20 consultar raza)
=======
#### Scenario: Positive - search and filter combined
>>>>>>> 0b0ce81 (docs(openspec): HU-20 con casos límite y sin acceso del Administrador a razas)
- **WHEN** the user selects "Canino" and types "mestizo"
- **THEN** the table shows only "Mestizo" of Canino

### Requirement: No results message
When no breed matches the search or the filter, `BreedsPage` SHALL show «No se encontraron razas con el criterio ingresado» instead of the table.

<<<<<<< HEAD
<<<<<<< HEAD
#### Scenario: Negative - no breeds found
- **WHEN** the user types "xyz"
- **THEN** the page shows «No se encontraron razas con el criterio ingresado»

#### Scenario: Negative - API error
- **WHEN** the API fails while searching
- **THEN** the page shows the error message and keeps the filters typed

### Requirement: Breed details in read-only mode
Selecting a breed in the results SHALL open a read-only panel with its name, associated species, description (or «Sin descripción») and status («Activa» or «Inactiva»). The edit action (HU-18) SHALL remain visible only to users with `breeds:update`.

#### Scenario: Positive - view a breed
- **WHEN** the Veterinary Technician selects "Siamés"
- **THEN** the panel shows the name "Siamés", the species "Felino", its description and the status «Activa», without editing controls

#### Scenario: Positive - breed without description
- **WHEN** the user selects a breed without description
- **THEN** the panel shows «Sin descripción»

### Requirement: Access by permission
The breeds page SHALL be available to users with `breeds:read` (Manager, Veterinarian, Veterinary Technician and Receptionist) and SHALL show the no-permission notice to other roles, including the Administrator.

#### Scenario: Negative - Cashier or Administrator opens the breeds page
- **WHEN** a Cashier or an Administrator opens the catalog of breeds
=======
#### Scenario: No breeds found
=======
#### Scenario: Negative - no breeds found
>>>>>>> 0b0ce81 (docs(openspec): HU-20 con casos límite y sin acceso del Administrador a razas)
- **WHEN** the user types "xyz"
- **THEN** the page shows «No se encontraron razas con el criterio ingresado»

#### Scenario: Negative - API error
- **WHEN** the API fails while searching
- **THEN** the page shows the error message and keeps the filters typed

### Requirement: Breed details in read-only mode
Selecting a breed in the results SHALL open a read-only panel with its name, associated species, description (or «Sin descripción») and status («Activa» or «Inactiva»). The edit action (HU-18) SHALL remain visible only to users with `breeds:update`.

#### Scenario: Positive - view a breed
- **WHEN** the Veterinary Technician selects "Siamés"
- **THEN** the panel shows the name "Siamés", the species "Felino", its description and the status «Activa», without editing controls

#### Scenario: Positive - breed without description
- **WHEN** the user selects a breed without description
- **THEN** the panel shows «Sin descripción»

<<<<<<< HEAD
#### Scenario: Cashier opens the breeds page
- **WHEN** a Cashier opens the catalog of breeds
>>>>>>> c741737 (docs(openspec): proponer el cambio de HU-20 consultar raza)
=======
### Requirement: Access by permission
The breeds page SHALL be available to users with `breeds:read` (Manager, Veterinarian, Veterinary Technician and Receptionist) and SHALL show the no-permission notice to other roles, including the Administrator.

#### Scenario: Negative - Cashier or Administrator opens the breeds page
- **WHEN** a Cashier or an Administrator opens the catalog of breeds
>>>>>>> 0b0ce81 (docs(openspec): HU-20 con casos límite y sin acceso del Administrador a razas)
- **THEN** the page shows «No tiene permisos para realizar esta acción» and no breed data
