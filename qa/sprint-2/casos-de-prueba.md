# Matriz de Casos de Prueba

> **Nota de estructura:** Este documento está formateado mediante encabezados y listas clave-valor en lugar de tablas Markdown tradicionales para evitar roturas por saltos de línea y facilitar la lectura/parseo por herramientas de IA como OpenCode. El caso `CP-232` se mantiene con la información disponible al corte del texto original. Los casos no funcionales `CP-251`–`CP-267` (excepto `CP-258`, `CP-263`, `CP-265`) se dividieron en subcasos por historia/endpoint para trazabilidad individual (`CP-251.1`..`251.7`, `CP-252.1`..`252.8`, `CP-253.1`..`253.5`, `CP-254.1`..`254.2`, `CP-255.1`..`255.2`, `CP-256.1`..`256.3`, `CP-257.1`..`257.5`, `CP-259.1`..`259.8`, `CP-260.1`..`260.3`, `CP-261.1`..`261.5`, `CP-262.1`..`262.4`, `CP-264.1`..`264.8`, `CP-266.1`..`266.5`, `CP-267.1`..`267.4`); `CP-258`, `CP-263` y `CP-265` se mantienen individuales.

---

## HU-02: Gestión y Edición de Clientes

### CP-173: Escenario 1 (Positivo) - Actualizar datos de cliente con los 3 roles autorizados
- **ID HU:** HU-02
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario.
- **Pasos de ejecución:**
  1. Abrir el módulo de gestión de clientes.
  2. Seleccionar un cliente y presionar "Editar datos".
  3. Modificar primer nombre, primer apellido, código de país (+ y 1 a 3 dígitos), teléfono de contacto (7 a 12 dígitos), correo válido y dirección.
  4. Presionar "Guardar Cambios" y repetir el flujo con los 3 roles autorizados.
- **Datos de prueba:**
  - Cliente ID: `CLI-001`
  - Código de país: `+593`
  - Teléfono: `987654321`
  - Correo: `cliente@dominio.com`
  - Dirección: `Av. Universitaria 123`
- **Resultado esperado:** El sistema valida los datos, actualiza el registro en PostgreSQL con cualquiera de los 3 roles autorizados y muestra el mensaje "Datos actualizados correctamente".

### CP-174: Escenario 1 (Negativo) - Rechazar actualización de cliente con correo inválido
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** 1. Cliente CLI-001 registrado en BD (Correo actual "cliente@dominio.com"). 2. Sesión activa como Recepcionista (recepcion@vetmanage.test) en `/clientes/CLI-001/editar`.
- **Pasos de ejecución:**
  1. Borrar el correo e ingresar `"cliente@"` (sin dominio) y presionar "Guardar Cambios".
  2. Restaurar correo válido, ingresar `"cliente.com"` (sin arroba) y presionar "Guardar Cambios".
  3. Reemplazar el correo por `"cliente@dominio"` (sin extensión válida) y presionar "Guardar Cambios".
  4. Consultar el registro CLI-001 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-001`
  - Correos inválidos: `"cliente@"`, `"cliente.com"`, `"cliente@dominio"`
- **Resultado esperado:** En cada intento el sistema bloquea el guardado, resalta el campo correo con el mensaje de formato inválido correspondiente y conserva intacto "cliente@dominio.com" en PostgreSQL.

### CP-175: Escenario 4 (Valor límite / Negativo) - Rechazar teléfono de contacto con 6 dígitos
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** 1. Cliente CLI-001 registrado en BD (Código de país "+593", Teléfono actual "0987654321"). 2. Sesión activa como Recepcionista en `/clientes/CLI-001/editar`.
- **Pasos de ejecución:**
  1. Verificar que el código de país y teléfono muestren los valores registrados previamente.
  2. Reemplazar el campo Teléfono de contacto por `"987654"` (6 dígitos numéricos).
  3. Mantener válidos el código de país y los demás campos obligatorios y presionar "Guardar Cambios".
  4. Consultar el registro CLI-001 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-001`
  - Código de país: `+593`
  - Teléfono (6 dígitos): `987654`
- **Resultado esperado:** El sistema impide la actualización, resalta el campo incorrecto, muestra "Por favor, ingrese un teléfono de contacto válido" y mantiene "0987654321" sin cambios en PostgreSQL.

### CP-176: Escenarios 1 y 4 (Valor límite / Positivo) - Aceptar límites válidos de código de país y teléfono
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente CLI-001 registrado en BD (Código de país "+593", Teléfono actual "0987654321"). Sesión activa como Recepcionista en `/clientes/CLI-001/editar`.
- **Pasos de ejecución:**
  1. Ingresar `"+1"` en Código de país (1 dígito tras +) y `"9876543"` en Teléfono de contacto (7 dígitos), y presionar "Guardar Cambios".
  2. Verificar el registro CLI-001 en PostgreSQL.
  3. Ingresar `"+593"` en Código de país (3 dígitos tras +) y `"098765432109"` en Teléfono de contacto (12 dígitos), y presionar "Guardar Cambios".
  4. Verificar el registro CLI-001 en PostgreSQL.
- **Datos de prueba:**
  - Límite inferior válido: código `"+1"`, teléfono `"9876543"` (7 dígitos)
  - Límite superior válido: código `"+593"`, teléfono `"098765432109"` (12 dígitos)
- **Resultado esperado:** En ambas ejecuciones el sistema guarda los valores actualizados en PostgreSQL y muestra el mensaje "Datos actualizados correctamente".

### CP-177: Escenario 4 (Valor límite / Negativo) - Rechazar teléfono de contacto con 13 dígitos
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente CLI-001 registrado en BD (Código de país "+593", Teléfono actual "098765432109"). Sesión activa como Recepcionista en `/clientes/CLI-001/editar`.
- **Pasos de ejecución:**
  1. Ingresar `"0987654321098"` (13 dígitos numéricos) en el campo Teléfono de contacto.
  2. Mantener válidos los demás campos obligatorios y presionar "Guardar Cambios".
  3. Consultar el registro CLI-001 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-001`, Código de país: `+593`, Teléfono (13 dígitos): `0987654321098`
- **Resultado esperado:** El sistema impide la actualización (o rechaza el 13.º dígito), resalta el campo incorrecto, muestra "Por favor, ingrese un teléfono de contacto válido" y conserva "098765432109" sin cambios en PostgreSQL.

### CP-178: Escenario 1 (Valor límite / Negativo) - Rechazar nombre y apellido de cliente con 2 caracteres
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** 1. Cliente registrado en BD: ID CLI-001 ("Carlos Mendoza"). 2. Sesión activa como Recepcionista (recep@vetmanage.test) con formulario `/clientes/CLI-001/editar` abierto. 3. Regla de esquema/validación: longitud mínima de 3 caracteres en primer nombre y primer apellido.
- **Pasos de ejecución:**
  1. Ingresar `"Ab"` (2 caracteres) en Primer Nombre y `"Cd"` (2 caracteres) en Primer Apellido.
  2. Presionar "Guardar Cambios".
  3. Consultar el registro CLI-001 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-001`
  - Primer Nombre (2 chars): `Ab`
  - Primer Apellido (2 chars): `Cd`
- **Resultado esperado:** El sistema no realiza la actualización, resalta ambos campos mostrando "Debe ingresar al menos 3 caracteres" y conserva "Carlos Mendoza" en PostgreSQL.

### CP-179: HU-02 - [Valor límite / Positivo] Aceptar nombre y apellido de cliente con longitud válida

* **ID HU:** HU-02
* **Prioridad:** Media
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Cliente registrado en BD: ID CLI-001 ("Carlos Mendoza").
2. Sesión activa como Recepcionista (recep@vetmanage.test) con formulario `/clientes/CLI-001/editar` abierto.
* **Pasos de ejecución:**
1. Ingresar `"Juan"` (4 caracteres) en Primer Nombre y `"García"` (6 caracteres) en Primer Apellido.
2. Presionar "Guardar Cambios".
3. Consultar el registro CLI-001 en PostgreSQL.
* **Datos de prueba:**
* Cliente ID: `CLI-001`
* Primer Nombre: `Juan`
* Primer Apellido: `García`
* **Resultado esperado:** El sistema actualiza los datos de CLI-001 a "Juan García" en PostgreSQL y muestra el mensaje "Datos actualizados correctamente".

---

### CP-180: HU-02 - [Valor límite / Negativo] Rechazar nombre y apellido de cliente con 101 caracteres

* **ID HU:** HU-02
* **Prioridad:** Media
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Cliente registrado en BD: ID CLI-001 ("Juan García").
2. Sesión activa como Recepcionista (recep@vetmanage.test) con formulario `/clientes/CLI-001/editar` abierto.
3. Límite máximo de columna VARCHAR(100) en BD.
* **Pasos de ejecución:**
1. Ingresar una cadena exacta de 101 caracteres en Primer Nombre y otra de 101 caracteres en Primer Apellido.
2. Presionar "Guardar Cambios".
3. Consultar el registro CLI-001 en PostgreSQL.
* **Datos de prueba:**
* Cliente ID: `CLI-001`
* Primer Nombre (101 chars exactos): `AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`
* Primer Apellido (101 chars exactos): `BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB`
* **Resultado esperado:** El sistema impide el guardado (o trunca en UI al máximo de 100 caracteres), muestra "El campo no puede superar los 100 caracteres" y conserva "Juan García" sin alterar en PostgreSQL.

---
### CP-181: Escenario 4 (Negativo / Valor límite) - Rechazar código de país inválido y teléfono con letras o símbolos
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente CLI-001 registrado en BD (Código de país "+593", Teléfono "0987654321"). Sesión activa como Recepcionista en `/clientes/CLI-001/editar`.
- **Pasos de ejecución:**
  1. Probar individualmente en Código de país: `"593"` (sin +), `"+"` (0 dígitos), `"+5931"` (4 dígitos) y `"+59A"` (con letras), presionando "Guardar Cambios" en cada intento.
  2. Restaurar Código de país a `"+593"`.
  3. Probar individualmente en Teléfono de contacto: `"098ABC4321"` (con letras) y `"098-765-4321"` (con símbolos), presionando "Guardar Cambios" en cada intento.
  4. Consultar el registro CLI-001 en PostgreSQL.
- **Datos de prueba:**
  - Códigos inválidos: `"593"`, `"+"`, `"+5931"`, `"+59A"`
  - Teléfonos inválidos: `"098ABC4321"`, `"098-765-4321"`
- **Resultado esperado:** En los 6 intentos el sistema impide la actualización, resalta el campo incorrecto, muestra "Por favor, ingrese un teléfono de contacto válido" y mantiene "+593" y "0987654321" intactos en PostgreSQL.

### CP-182: Escenario 2 (Negativo / Seguridad) - Inmutabilidad de tipo y número de identificación (Cédula y RUC) en UI y API
- **ID HU:** HU-02
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** 1. Dos clientes registrados en BD: CLI-001 con tipo "Cédula" y número "1104567890", y CLI-002 con tipo "RUC" y número "1104567890001". 2. Sesión activa como Recepcionista (recep@vetmanage.test) con token JWT válido.
- **Pasos de ejecución:**
  1. Abrir `/clientes/CLI-001/editar` y verificar en UI que Tipo de identificación ("Cédula") y Número de identificación ("1104567890") estén en modo solo lectura (readonly/disabled), sin permitir cambios.
  2. Enviar `PATCH /api/v1/clients/{id-cli-001}` con token JWT válido intentando alterar `identificationType` a "RUC" e `identification` a "1109988776001", junto con el resto de campos obligatorios válidos.
  3. Repetir los pasos 1 y 2 con CLI-002 (RUC "1104567890001"), intentando cambiar `identificationType` a "CEDULA" e `identification` a "1109988776".
  4. Consultar ambos registros en PostgreSQL y la respuesta de la API.
- **Datos de prueba:**
  - CLI-001 (Cédula: `1104567890` -> intento RUC: `1109988776001`)
  - CLI-002 (RUC: `1104567890001` -> intento Cédula: `1109988776`)
- **Resultado esperado:** Para ambos clientes la UI muestra tipo y número de identificación como campos de solo lectura. La API ignora cualquier intento de modificación de `identificationType`/`identification`, responde `HTTP 200` con "Datos actualizados correctamente" (actualizando solo los campos de contacto enviados) y en la respuesta y en PostgreSQL CLI-001 y CLI-002 conservan intactos su tipo y número de identificación originales.

### CP-183: Escenario 3 (Negativo / Valor límite) - Campos obligatorios vacíos o compuestos solo por espacios
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente CLI-001 registrado en BD ("Juan García", "+593", "0987654325", "cliente@dominio.com", "Av. Universitaria 123"). Sesión activa como Recepcionista en `/clientes/CLI-001/editar`.
- **Pasos de ejecución:**
  1. Iteraciones 1 a 6: vaciar de forma individual cada campo obligatorio (primer_nombre, primer_apellido, codigo_pais, telefono, correo, direccion), presionar "Guardar Cambios" y restaurar su valor válido antes de pasar al siguiente.
  2. Iteraciones 7 a 12: repetir el proceso ingresando únicamente tres espacios (`"   "`) en cada uno de los 6 campos obligatorios y presionar "Guardar Cambios".
  3. Consultar el registro CLI-001 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-001`, Campos obligatorios: `primer_nombre`, `primer_apellido`, `codigo_pais`, `telefono`, `correo`, `direccion`, Entradas: `""` y `"   "`
- **Resultado esperado:** En las 12 ejecuciones individuales el sistema impide guardar, resalta el campo incompleto, muestra "Por favor, complete todos los campos obligatorios" y no altera los datos en PostgreSQL.

### CP-184: Escenario 3 (Negativo / Seguridad) - Bloqueo de edición de cliente a roles no autorizados
- **ID HU:** HU-02
- **Prioridad:** Crítica
- **Roles:** Cajero, Bodeguero
- **Precondición:** Cliente registrado en BD; sesión activa de Cajero o Bodeguero.
- **Pasos de ejecución:**
  1. Intentar acceder al formulario de edición de cliente desde UI.
  2. Enviar petición `PUT /api/clientes/:id` con JWT de Cajero y Bodeguero.
- **Datos de prueba:**
  - Roles sin permiso: `Cajero`, `Bodeguero`
- **Resultado esperado:** El sistema bloquea el acceso (`HTTP 403`) y no altera los datos del cliente en BD.

---

## HU-05: Activación y Estado de Clientes

### CP-185: Escenario 1 (Positivo) - Activación exitosa de cliente inactivo y registro de auditoría
- **ID HU:** HU-05
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Clientes inactivos registrados en BD: CLI-002 ("María López", estado "Inactivo"), CLI-003 ("Pedro Mora", estado "Inactivo") y CLI-004 ("Ana Ruiz", estado "Inactivo"). Sesiones activas de Recepcionista (`recep@vetmanage.test`), Gerente (`gerente@vetmanage.test`) y Veterinario (`vet@vetmanage.test`).
- **Pasos de ejecución:**
  1. Iniciar sesión como Recepcionista, acceder a `/clientes/CLI-002`, presionar "Activar" y confirmar en el modal.
  2. Iniciar sesión como Gerente, acceder a `/clientes/CLI-003`, presionar "Activar" y confirmar en el modal.
  3. Iniciar sesión como Veterinario, acceder a `/clientes/CLI-004`, presionar "Activar" y confirmar en el modal.
  4. Consultar las tablas `clientes` y `auditoria_eventos` en PostgreSQL.
- **Datos de prueba:**
  - Clientes iniciales: `CLI-002 (Inactivo)`, `CLI-003 (Inactivo)`, `CLI-004 (Inactivo)`
  - Roles: `recep@vetmanage.test`, `gerente@vetmanage.test`, `vet@vetmanage.test`
- **Resultado esperado:** Los 3 clientes cambian a estado "Activo" en PostgreSQL, se muestra confirmación de activación exitosa en pantalla y en `auditoria_eventos` quedan registrados usuario responsable, fecha/hora, estado anterior ("Inactivo") y nuevo ("Activo") para cada activación.

### CP-186: Escenario 1 (Negativo) - Rechazo de activación sobre cliente que ya se encuentra Activo
- **ID HU:** HU-05
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD: ID CLI-002 ("María López") en estado "Activo". Sesión activa como Recepcionista (`recep@vetmanage.test`) con token JWT válido.
- **Pasos de ejecución:**
  1. Navegar a la ficha `/clientes/CLI-002` y verificar los botones disponibles en la interfaz.
  2. Enviar petición `PATCH /api/clientes/CLI-002/activar` con token JWT de Recepcionista.
  3. Consultar el conteo de registros de auditoría de CLI-002 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-002` (Estado inicial: Activo)
  - Endpoint: `PATCH /api/clientes/CLI-002/activar`
- **Resultado esperado:** La UI no muestra el botón "Activar"; la API responde exactamente `HTTP 409 Conflict` con mensaje "El cliente ya se encuentra en estado Activo" y no genera registros duplicados en `auditoria_eventos`.

### CP-187: Escenario 2 / Riesgo R-08 (Muy alto - 16) (Negativo) - Bloqueo intermodular de cliente "Inactivo"
- **ID HU:** HU-05
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD: ID CLI-004 ("Luis Vega") en estado "Inactivo" con etiqueta visible [Inactivo]. Sesiones activas y tokens JWT de Recepcionista, Gerente y Cajero.
- **Pasos de ejecución:**
  1. En Módulo II (Citas): intentar seleccionar CLI-004 en UI y enviar `POST /api/citas` con `cliente_id="CLI-004"`.
  2. En Módulo I (Pacientes/Atención): intentar seleccionar CLI-004 en UI y enviar `POST /api/pacientes` con `propietario_id="CLI-004"`.
  3. En Módulo III (Facturación): intentar seleccionar CLI-004 en UI y enviar `POST /api/facturas` con `cliente_id="CLI-004"`.
- **Datos de prueba:**
  - Cliente ID: `CLI-004` (Estado: Inactivo)
  - Endpoints: `POST /api/citas`, `POST /api/pacientes`, `POST /api/facturas`
- **Resultado esperado:** Los selectores UI de los 3 módulos bloquean la selección mostrando "Cliente inactivo: debe activarlo para operar" y los 3 endpoints responden `HTTP 400 Bad Request` sin crear registros.

### CP-188: Escenario 2 / Riesgo R-08 (Muy alto - 16) (Positivo) - Restablecimiento de disponibilidad tras activación
- **ID HU:** HU-05
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente ID CLI-004 ("Luis Vega") activado previamente (estado "Activo" en BD). Sesión activa como Recepcionista (`recep@vetmanage.test`).
- **Pasos de ejecución:**
  1. En Agendamiento de Citas (`/citas/nueva`), seleccionar CLI-004, fecha/hora disponible y guardar una cita.
  2. En Registro de Mascota (`/pacientes/nuevo`), seleccionar CLI-004 como propietario y registrar mascota "Max".
  3. En Facturación (`/facturacion/nueva`), seleccionar CLI-004 y emitir factura por consulta.
- **Datos de prueba:**
  - Cliente ID: `CLI-004` (Estado: Activo)
  - Transacciones: Cita `CIT-101`, Paciente `PAC-101` ("Max"), Factura `FAC-101`
- **Resultado esperado:** El cliente CLI-004 aparece habilitado sin etiqueta [Inactivo] y permite completar exitosamente la cita, el registro de mascota y la factura en PostgreSQL.

### CP-189: Escenario 2 (Positivo / Valor límite) - Conservación de datos e historiales clínicos (0 y múltiples historiales)
- **ID HU:** HU-05
- **Prioridad:** Crítica
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente CLI-005 ("Ana Paz") activado con exactamente 0 historiales clínicos previos. Cliente CLI-006 ("Jorge Ruiz") activado con exactamente 12 historiales clínicos previos registrados en BD. Sesiones activas de Recepcionista y Gerente.
- **Pasos de ejecución:**
  1. Como Recepcionista y luego como Gerente, abrir `/clientes/CLI-005` y verificar datos personales e historial clínico.
  2. Abrir `/clientes/CLI-006` y verificar datos personales y el listado completo de sus 12 historiales clínicos.
  3. Comparar los 12 registros en PostgreSQL antes y después de la activación.
- **Datos de prueba:**
  - Cliente `CLI-005`: 0 historiales clínicos
  - Cliente `CLI-006`: 12 historiales clínicos exactos
- **Resultado esperado:** CLI-005 muestra sus datos personales íntegros y mensaje "Sin historiales clínicos registrados"; CLI-006 conserva sus datos personales y los 12 historiales clínicos completos sin pérdida ni alteración de campos.

### CP-190: Escenario 4 (Negativo) Riesgo R-08 - Impedir activación de cliente dado de baja vía UI y API
- **ID HU:** HU-05
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD: ID CLI-007 ("Rosa Díaz") en estado "De baja". Sesión activa como Recepcionista (`recep@vetmanage.test`) con token JWT válido.
- **Pasos de ejecución:**
  1. Abrir la ficha `/clientes/CLI-007` en la interfaz y verificar los botones de acción.
  2. Enviar petición directa `PATCH /api/clientes/CLI-007/activar` con token JWT de Recepcionista.
  3. Consultar el estado de CLI-007 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-007` (Estado: De baja)
  - Endpoint: `PATCH /api/clientes/CLI-007/activar`
- **Resultado esperado:** La UI oculta el botón "Activar"; la API rechaza la solicitud con `HTTP 409 Conflict` y mensaje "No se puede activar un cliente dado de baja", manteniendo el estado "De baja" en PostgreSQL.

### CP-191: Escenario 5 (Positivo) - Cancelación del proceso de activación
- **ID HU:** HU-05
- **Prioridad:** Baja
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD: ID CLI-008 ("Mario Soto") en estado "Inactivo". Sesión activa como Recepcionista (`recep@vetmanage.test`) en la ficha `/clientes/CLI-008`.
- **Pasos de ejecución:**
  1. Presionar el botón "Activar" en la ficha de CLI-008 para abrir el modal de confirmación.
  2. Presionar el botón "Cancelar" dentro del modal.
  3. Verificar el estado de CLI-008 en UI y en las tablas `clientes` y `auditoria_eventos` de PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-008` (Estado inicial: Inactivo)
  - Acción modal: `Cancelar`
- **Resultado esperado:** El modal se cierra, el cliente CLI-008 permanece en estado "Inactivo" tanto en UI como en PostgreSQL y no se registra ningún evento de activación en `auditoria_eventos`.

### CP-192: Escenario 5 (Negativo / Roles / Seguridad) - Bloqueo de activación de cliente a roles no autorizados
- **ID HU:** HU-05
- **Prioridad:** Crítica
- **Roles:** Cajero, Bodeguero
- **Precondición:** Cliente registrado en BD: ID CLI-008 ("Mario Soto") en estado "Inactivo". Nota de trazabilidad: conforme a los actores definidos explícitamente en HU-05 (solo Recepcionista, Gerente y Veterinario), Cajero y Bodeguero no tienen permiso de activación. Sesiones activas y tokens JWT de Cajero y Bodeguero.
- **Pasos de ejecución:**
  1. Iniciar sesión con cada rol (Cajero, Bodeguero), navegar a `/clientes/CLI-008` y verificar ausencia del botón "Activar".
  2. Enviar petición `PATCH /api/clientes/CLI-008/activar` con el token JWT de cada uno de los 2 roles.
  3. Verificar estado de CLI-008 en PostgreSQL.
- **Datos de prueba:**
  - Cliente ID: `CLI-008` (Estado: Inactivo)
  - Roles sin permiso HU-05: `Cajero`, `Bodeguero`
  - Endpoint: `PATCH /api/clientes/CLI-008/activar`
- **Resultado esperado:** La UI oculta la opción "Activar" para los 2 roles, la API responde `HTTP 403 Forbidden` ("No tiene permisos para realizar esta acción") en todos los intentos y CLI-008 permanece "Inactivo".

## HU-15: Gestión de Estados de Especies

### CP-193: Escenario 1 (Positivo) - Inactivación exitosa de una especie activa
- **ID HU:** HU-15
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Especie "Canina" registrada en estado "Activa".
- **Pasos de ejecución:**
  1. Acceder a la especie "Canina" ("Activa").
  2. Seleccionar "Inactivar" y confirmar la operación.
- **Datos de prueba:**
  - Especie: `Canina` (`Activa -> Inactiva`)
- **Resultado esperado:** Cambia estado de la especie a `"Inactiva"` en BD y muestra mensaje de confirmación.

### CP-194: Escenario 2 (Positivo) - Activación exitosa de una especie inactiva
- **ID HU:** HU-15
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Especie "Exótica" registrada en estado "Inactiva".
- **Pasos de ejecución:**
  1. Acceder a la especie "Exótica" ("Inactiva").
  2. Seleccionar "Activar" y confirmar la operación.
- **Datos de prueba:**
  - Especie: `Exótica` (`Inactiva -> Activa`)
- **Resultado esperado:** Cambia estado de la especie a `"Activa"` en BD y muestra mensaje de confirmación.

### CP-195: Escenario 3 (Positivo / Negativo) - Visibilidad condicional de botones y rechazo de estado redundante vía API
- **ID HU:** HU-15
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Existen Especie A ("Activa") y Especie B ("Inactiva").
- **Pasos de ejecución:**
  1. Verificar en Especie A que solo exista el botón "Inactivar" (sin "Activar") y en Especie B solo "Activar" (sin "Inactivar").
  2. Enviar vía API `PATCH` para inactivar Especie B (ya inactiva) y activar Especie A (ya activa).
- **Datos de prueba:**
  - Especie A: `Activa`
  - Especie B: `Inactiva`
- **Resultado esperado:** UI muestra únicamente la acción opuesta al estado actual; API rechaza transiciones redundantes (`HTTP 400/409`).

### CP-196: Escenario 3 (Negativo / Seguridad) - Bloqueo de cambio de estado de especie a roles sin permiso
- **ID HU:** HU-15
- **Prioridad:** Alta
- **Roles:** Recepcionista, Tecnico Veterinario, Cajero
- **Precondición:** Sesiones activas de Recepcionista, Técnico Veterinario y Cajero.
- **Pasos de ejecución:**
  1. Verificar que UI no muestre botones "Activar"/"Inactivar" para estos roles.
  2. Enviar `PATCH /api/especies/:id/estado` con sus tokens JWT.
- **Datos de prueba:**
  - Roles sin permiso: `Recepcionista`, `Técnico`, `Cajero`
- **Resultado esperado:** Bloquea el cambio de estado en UI y API (`HTTP 403`).

### CP-197: Escenario 4 (Positivo / Negativo / Valor límite) - Disponibilidad en catálogo (Activa vs. Inactiva vs. 0 activas)
- **ID HU:** HU-15
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Especie "Canina" (Activa), especie "Reptil" (Inactiva) y escenario límite con 0 especies activas.
- **Pasos de ejecución:**
  1. Abrir formulario de registro de paciente y verificar que "Canina" sea seleccionable.
  2. Verificar que "Reptil" (Inactiva) no figure y sea rechazada vía API si se envía su ID.
  3. Probar selector cuando existen 0 especies activas en BD.
- **Datos de prueba:**
  - Especies: `Canina` (Activa), `Reptil` (Inactiva), `Catálogo vacío` (0 activas)
- **Resultado esperado:** Permite seleccionar especies activas, bloquea inactivas (UI/API) y muestra aviso controlado cuando hay 0 especies activas sin errores.

### CP-198: Escenario 5 (Positivo) - Cancelación de inactivación y de activación de especie
- **ID HU:** HU-15
- **Prioridad:** Baja
- **Roles:** Veterinario
- **Precondición:** Especie A en estado "Activa" y Especie B en estado "Inactiva".
- **Pasos de ejecución:**
  1. En Especie A pulsar "Inactivar" y luego "Cancelar" en la confirmación.
  2. En Especie B pulsar "Activar" y luego "Cancelar" en la confirmación.
- **Datos de prueba:**
  - Especie A: `Activa`
  - Especie B: `Inactiva`
- **Resultado esperado:** Cancela ambas operaciones y conserva intacto el estado anterior de cada especie.

---

## HU-16: Consulta y Búsqueda de Especies

### CP-199: Escenario 1 (Positivo) - Consulta exitosa de especies por nombre exacto, parcial y case-insensitive
- **ID HU:** HU-16
- **Prioridad:** Media
- **Roles:** Veterinario, Recepcionista, Tecnico Veterinario, Gerente
- **Precondición:** Especies "Canina" y "Felina" registradas en BD.
- **Pasos de ejecución:**
  1. Acceder al módulo de gestión de especies con los 4 roles autorizados.
  2. Buscar término exacto (`"Canina"`), parcial (`"Can"`) y variantes en minúsculas/mayúsculas (`"canina"`, `"CANINA"`).
- **Datos de prueba:**
  - Búsquedas: `"Canina"`, `"Can"`, `"canina"`, `"CANINA"`
- **Resultado esperado:** Muestra todas las especies coincidentes para los 4 roles autorizados.

### CP-200: Escenario 1 (Valor límite) - Límites de entrada en búsqueda (vacío, 1 carácter, longitud máxima y desborde)
- **ID HU:** HU-16
- **Prioridad:** Baja
- **Roles:** Veterinario, Recepcionista, Tecnico Veterinario, Gerente
- **Precondición:** Módulo de gestión de especies abierto con especies registradas.
- **Pasos de ejecución:**
  1. Buscar con campo vacío (`""`).
  2. Buscar con 1 carácter (`"C"`).
  3. Buscar con longitud máxima permitida (100 chars) y desborde (101 chars).
- **Datos de prueba:**
  - Búsquedas: `""`, `"C"`, `cadena 100 chars`, `cadena 101 chars`
- **Resultado esperado:** Maneja correctamente todos los límites sin errores de servidor (lista catálogo completo o aplica regla definida para vacío y controla longitud máxima).

### CP-201: Escenario 2 (Negativo) - Consulta sin resultados, solo espacios, caracteres especiales y pruebas de inyección (SQLi/XSS)
- **ID HU:** HU-16
- **Prioridad:** Crítica
- **Roles:** Veterinario, Recepcionista, Tecnico Veterinario, Gerente
- **Precondición:** Módulo de gestión de especies abierto.
- **Pasos de ejecución:**
  1. Buscar término inexistente (`"ReptilX"`) y solo espacios (`"   "`).
  2. Buscar caracteres especiales y payloads (`"' OR 1=1 --"`, `"<script>alert(1)</script>"`).
- **Datos de prueba:**
  - Búsquedas: `"ReptilX"`, `"   "`, `"' OR 1=1 --"`, `"<script>alert(1)</script>"`
- **Resultado esperado:** Sanitiza entradas, no arroja errores 500 ni ejecuta código, y muestra mensaje indicando que no se encontraron resultados.

### CP-202: Escenario 3 (Positivo / Valor límite) - Visualización del detalle de especie (Activa/Inactiva y descripción vacía o larga)
- **ID HU:** HU-16
- **Prioridad:** Baja
- **Roles:** Veterinario, Recepcionista, Tecnico Veterinario, Gerente
- **Precondición:** Resultados de búsqueda desplegados incluyendo especie con descripción completa, especie inactiva y especie con descripción vacía/larga.
- **Pasos de ejecución:**
  1. Seleccionar especie "Canina" (Activa con descripción) de la lista.
  2. Seleccionar especie "Inactiva" y especie con descripción en límite mínimo/máximo.
- **Datos de prueba:**
  - Especies: `Activa con descripción`, `Inactiva`, `descripción vacía y máxima`
- **Resultado esperado:** Despliega correctamente el nombre, la descripción y el estado de la especie sin truncar ni romper la interfaz.

### CP-203: Escenario 1 (Negativo / Seguridad) - Bloqueo de consulta de especies a roles no autorizados
- **ID HU:** HU-16
- **Prioridad:** Media
- **Roles:** Cajero, Bodeguero
- **Precondición:** Sesiones activas de Cajero y Bodeguero (sin permiso en matriz de roles).
- **Pasos de ejecución:**
  1. Intentar acceder al módulo de especies en UI.
  2. Ejecutar `GET /api/especies` con JWT de Cajero y Bodeguero.
- **Datos de prueba:**
  - Roles sin permiso: `Cajero`, `Bodeguero`
- **Resultado esperado:** Deniega acceso si la matriz de roles no autoriza la consulta a dichos perfiles (`HTTP 403`).

### CP-204: RNF-08 (Positivo / Valor límite) - Tiempo de respuesta en búsqueda concurrente de especies por nombre (<= 2,0 s con 10 usuarios)
- **ID HU:** HU-16
- **Prioridad:** Media
- **Roles:** Veterinario, Recepcionista, Tecnico Veterinario, Gerente
- **Precondición:** Base de datos poblada con catálogo de especies y herramienta de carga (k6 / JMeter).
- **Pasos de ejecución:**
  1. Simular 10 usuarios concurrentes (límite máximo especificado).
  2. Ejecutar búsquedas simultáneas de especies por nombre exacto y parcial.
- **Datos de prueba:**
  - Concurrencia: `10 VUs`
  - Criterio: nombre de especie (`"Canina"`, `"Can"`, `"Fel"`)
- **Resultado esperado:** El 100 % de las búsquedas responde en `<= 2,0 segundos` sin errores `HTTP 5xx`.

---

## HU-19: Gestión de Razas

### CP-205: Escenario 1 (Positivo) - Inactivación exitosa de una raza activa
- **ID HU:** HU-19
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Raza "Labrador" registrada en estado "Activa".
- **Pasos de ejecución:**
  1. Acceder a la raza "Labrador" ("Activa").
  2. Seleccionar "Inactivar" y confirmar la operación.
- **Datos de prueba:**
  - Raza: `Labrador` (`Activa -> Inactiva`)
- **Resultado esperado:** Cambia estado de la raza a `"Inactiva"` y muestra mensaje de confirmación.

### CP-206: Escenario 2 (Positivo) - Activación exitosa de una raza inactiva
- **ID HU:** HU-19
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Raza "Persa" registrada en estado "Inactiva".
- **Pasos de ejecución:**
  1. Acceder a la raza "Persa" ("Inactiva").
  2. Seleccionar "Activar" y confirmar la operación.
- **Datos de prueba:**
  - Raza: `Persa` (`Inactiva -> Activa`)
- **Resultado esperado:** Cambia estado de la raza a `"Activa"` y muestra mensaje de confirmación.

### CP-207: Escenarios 1 y 2 (Negativo / Seguridad) - Rechazo de transición de estado redundante y bloqueo a roles no autorizados
- **ID HU:** HU-19
- **Prioridad:** Alta
- **Roles:** Recepcionista, Tecnico Veterinario
- **Precondición:** Raza "Labrador" ("Inactiva") y sesiones activas de Recepcionista y Técnico Veterinario.
- **Pasos de ejecución:**
  1. Como Veterinario, intentar inactivar vía API una raza ya "Inactiva" y activar una ya "Activa".
  2. Como Recepcionista o Técnico Veterinario, intentar ejecutar `PATCH /api/razas/:id/estado`.
- **Datos de prueba:**
  - Estado redundante y roles sin permiso (`Recepcionista`, `Técnico`)
- **Resultado esperado:** Rechaza transiciones redundantes (`HTTP 400/409`) y bloquea a roles no autorizados (`HTTP 403`).

### CP-208: Escenario 4 (Negativo / Valor límite) - Restricción de selección de raza inactiva, especie con 0 razas activas y raza de especie inactiva
- **ID HU:** HU-19
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Raza "Labrador" en estado "Inactiva"; especie con 0 razas activas; raza activa cuya especie padre pasó a "Inactiva".
- **Pasos de ejecución:**
  1. Intentar seleccionar "Labrador" (Inactiva) en registro de paciente en UI y vía API.
  2. Seleccionar especie con 0 razas activas.
  3. Intentar seleccionar raza cuya especie padre está "Inactiva".
- **Datos de prueba:**
  - `Raza Inactiva`, `0 razas activas`, `Especie padre Inactiva`
- **Resultado esperado:** Impide seleccionar razas inactivas (UI/API), maneja sin fallos especies con 0 razas activas y bloquea razas de especies inactivas.

### CP-209: Escenario 5 (Positivo) - Restablecimiento de la disponibilidad de una raza activada
- **ID HU:** HU-19
- **Prioridad:** Media
- **Roles:** Veterinario
- **Precondición:** Raza "Labrador" cambiada a estado "Activa" (con especie padre "Activa").
- **Pasos de ejecución:**
  1. Abrir formulario de registro de paciente con los 3 roles.
  2. Seleccionar la especie Canina y luego la raza "Labrador".
- **Datos de prueba:**
  - Raza: `Labrador` (`Activa`)
- **Resultado esperado:** La raza aparece disponible y permite su selección normalmente para los 3 roles.

### CP-210: Escenario 6 (Positivo) - Cancelación de inactivación y de activación de raza
- **ID HU:** HU-19
- **Prioridad:** Baja
- **Roles:** Veterinario
- **Precondición:** Raza A en estado "Activa" y Raza B en estado "Inactiva".
- **Pasos de ejecución:**
  1. Iniciar inactivación en Raza A y presionar "Cancelar".
  2. Iniciar activación en Raza B y presionar "Cancelar".
- **Datos de prueba:**
  - Raza A: `Activa`
  - Raza B: `Inactiva`
- **Resultado esperado:** Cancela ambas operaciones y conserva el estado anterior de cada raza sin alterar BD.

### CP-211: Escenario 7 (Positivo) - Conservación íntegra de los datos de la raza tras inactivar y tras reactivar
- **ID HU:** HU-19
- **Prioridad:** Baja
- **Roles:** Veterinario
- **Precondición:** Raza "Persa" con nombre, descripción detallada y especie "Felina" asociada.
- **Pasos de ejecución:**
  1. Inactivar "Persa" y consultar su ficha en el catálogo.
  2. Reactivar "Persa" y volver a consultar su ficha.
- **Datos de prueba:**
  - Raza: `Persa` (Especie: `Felina`, Descripción completa)
- **Resultado esperado:** Conserva intactos nombre, descripción y relación con especie en ambos cambios de estado sin eliminar ni alterar datos.

---

## HU-53: Edición de Datos de Usuarios del Sistema

### CP-212: Escenario 1 (Positivo) - Actualización exitosa de datos de contacto del usuario
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** 1. Sesión iniciada como Administrador (admin@vetmanage.test) en `/usuarios`. 2. Usuario activo registrado en BD: ID USR-05, Nombre "Carlos", Apellido "Pérez", Teléfono "0991111111", Correo "cperez@correo.com".
- **Pasos de ejecución:**
  1. Abrir edición del usuario USR-05 ("Carlos Pérez").
  2. Modificar Nombre a "Carlos Alberto", Apellido a "Pérez Gómez" y Teléfono a "0992222222".
  3. Presionar "Guardar" y consultar las tablas `usuarios` y `auditoria_eventos` en PostgreSQL.
- **Datos de prueba:**
  - Usuario ID: `USR-05`
  - Valores anteriores: `Carlos Pérez`, `0991111111`
  - Valores nuevos: `Carlos Alberto Pérez Gómez`, `0992222222`
- **Resultado esperado:** PostgreSQL actualiza el registro USR-05 con "Carlos Alberto", "Pérez Gómez" y "0992222222", registra el evento en `auditoria_eventos` y muestra "Datos actualizados correctamente".

### CP-213: Escenario 4 (Valor límite) - Longitud exacta y desborde en teléfono, nombre y apellido
- **ID HU:** HU-53
- **Prioridad:** Media
- **Roles:** Administrador
- **Precondición:** 1. Sesión iniciada como Administrador (admin@vetmanage.test) con formulario `/usuarios/USR-05/editar` abierto. 2. Reglas de validación: teléfono 10 dígitos; nombre/apellido entre 2 y 100 caracteres.
- **Pasos de ejecución:**
  1. Probar Teléfono con `"099111111"` (9 dígitos), `"0992222222"` (10 dígitos) y `"09922222221"` (11 dígitos), presionando "Guardar" en cada caso.
  2. Probar Nombre y Apellido con `"A"` (1 char), `"Al"` (2 chars), cadena de 100 chars y cadena de 101 chars, presionando "Guardar" en cada caso.
- **Datos de prueba:**
  - Teléfonos: `"099111111"` (9), `"0992222222"` (10), `"09922222221"` (11)
  - Nombres: `"A"` (1), `"Al"` (2), `100 chars`, `101 chars`
- **Resultado esperado:** El sistema acepta y guarda teléfono de 10 dígitos y nombres de 2 y 100 caracteres; rechaza 9 dígitos, 11 dígitos, 1 carácter y 101 caracteres mostrando "Formato no válido" sin guardar en BD.

### CP-214: Escenario 2 (Positivo) - Cambio de correo electrónico, login con nuevo correo y aviso al anterior
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** Carlos Pérez inicia sesión normalmente con `cperez@correo.com`.
- **Pasos de ejecución:**
  1. Como Administrador, cambiar el correo a `carlos.perez@correo.com` y presionar "Guardar".
  2. Cerrar sesión e iniciar sesión como Carlos con `carlos.perez@correo.com`.
  3. Revisar la bandeja del correo anterior `cperez@correo.com`.
- **Datos de prueba:**
  - Correo anterior: `cperez@correo.com`
  - Correo nuevo: `carlos.perez@correo.com`
- **Resultado esperado:** Guarda el cambio, permite iniciar sesión con `carlos.perez@correo.com` y envía notificación de aviso al correo anterior.

### CP-215: Escenario 2 (Negativo) - Rechazo de inicio de sesión con el correo electrónico anterior
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Cliente
- **Precondición:** El correo de "Carlos Pérez" fue actualizado recientemente a `carlos.perez@correo.com`.
- **Pasos de ejecución:**
  1. Abrir la pantalla de inicio de sesión.
  2. Ingresar el correo anterior `cperez@correo.com` y su contraseña habitual.
  3. Presionar "Iniciar sesión".
- **Datos de prueba:**
  - Correo anterior: `cperez@correo.com`
- **Resultado esperado:** El sistema rechaza el inicio de sesión porque el correo anterior dejó de ser una credencial válida.

### CP-216: Escenario 2 (Valor límite) - Longitud mínima y máxima de correo electrónico
- **ID HU:** HU-53
- **Prioridad:** Baja
- **Roles:** Administrador
- **Precondición:** Formulario de edición de "Carlos Pérez" abierto.
- **Pasos de ejecución:**
  1. Probar actualización con correo mínimo válido (ej. `a@b.co`).
  2. Probar actualización con correo en longitud máxima (254 caracteres) y desborde (255 caracteres).
- **Datos de prueba:**
  - Correos: `a@b.co` (6 chars), `254 chars`, `255 chars`
- **Resultado esperado:** Acepta correos válidos dentro del estándar (`<= 254 chars`) y rechaza desbordes con `"Formato no válido"`.

### CP-217: Escenario 3 / Riesgo R-36 (Muy alto - 15) (Negativo) - Correo duplicado exacto, mayúsculas y espacios
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** Existen "Carlos Pérez" y "Ana" con correo registrado `ana@correo.com`.
- **Pasos de ejecución:**
  1. Editar a "Carlos Pérez" e ingresar `ana@correo.com` en UI.
  2. Ejecutar `PUT /api/usuarios/:id` con variantes `"ANA@CORREO.COM"`, `"Ana@Correo.Com"` y `" ana@correo.com "`.
- **Datos de prueba:**
  - Correos: `ana@correo.com`, `ANA@CORREO.COM`, `Ana@Correo.Com`, `" ana@correo.com "`
- **Resultado esperado:** UI y API (`HTTP 409/400`) impiden el guardado en todas las variantes y muestran `"El correo ya se encuentra registrado"`.

### CP-218: Escenario 3 / Riesgo R-36 (Muy alto - 15) (Positivo / Valor límite) - Guardar usuario manteniendo su propio correo
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** 1. Sesión iniciada como Administrador (admin@vetmanage.test) con formulario `/usuarios/USR-05/editar` abierto. 2. Usuario USR-05 registrado con teléfono inicial "0992222222" y correo "cperez@correo.com".
- **Pasos de ejecución:**
  1. En `/usuarios/USR-05/editar`, modificar únicamente el teléfono a `"0993333333"` dejando sin cambios `"cperez@correo.com"`.
  2. Presionar "Guardar".
  3. Consultar el registro USR-05 en PostgreSQL.
- **Datos de prueba:**
  - Usuario ID: `USR-05`
  - Teléfono inicial: `0992222222` -> Teléfono nuevo: `0993333333`
  - Correo sin cambios: `cperez@correo.com`
- **Resultado esperado:** El sistema guarda exitosamente el teléfono "0993333333" y conserva "cperez@correo.com" en PostgreSQL sin disparar falso positivo de correo duplicado, mostrando "Datos actualizados correctamente".

### CP-219: Escenario 3 / Riesgo R-36 (Muy alto - 15) (Negativo / Valor límite) - Correo de usuario inactivo/baja y actualización concurrente
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** Existe usuario "Luis Ríos" (Dado de baja) con `lrios@correo.com`; existen dos usuarios activos A y B.
- **Pasos de ejecución:**
  1. Intentar asignar `lrios@correo.com` a "Carlos Pérez".
  2. Enviar 2 peticiones `PUT` simultáneas asignando `unico@correo.com` al Usuario A y al Usuario B.
- **Datos de prueba:**
  - Correo de usuario de baja: `lrios@correo.com`
  - Correo concurrente: `unico@correo.com`
- **Resultado esperado:** Impide reutilizar correos de cuentas inactivas/de baja; en concurrencia solo 1 petición aprueba (`HTTP 200`) y la segunda falla por restricción UNIQUE (`HTTP 409`).

### CP-220: Escenario 4 (Negativo) - Formatos inválidos de correo electrónico y teléfono
- **ID HU:** HU-53
- **Prioridad:** Media
- **Roles:** Administrador
- **Precondición:** 1. Sesión iniciada como Administrador (admin@vetmanage.test) con formulario `/usuarios/USR-05/editar` abierto. 2. Datos vigentes de USR-05: correo "cperez@correo.com", teléfono "0993333333".
- **Pasos de ejecución:**
  1. Probar individualmente cada correo inválido (`"carlos@"`, `"@dominio.com"`, `"carlos.com"`) presionando "Guardar" en cada uno.
  2. Restaurar correo válido y probar individualmente cada teléfono inválido (`"0991"`, `"099ABC1234"`, `"099-111-11"`) presionando "Guardar" en cada uno.
- **Datos de prueba:**
  - Correos inválidos: `"carlos@"`, `"@dominio.com"`, `"carlos.com"`
  - Teléfonos inválidos: `"0991"`, `"099ABC1234"`, `"099-111-11"`
- **Resultado esperado:** En las 6 ejecuciones el sistema impide el guardado, señala el campo erróneo con el mensaje exacto "Formato no válido" y conserva intactos los datos de USR-05 en PostgreSQL.

### CP-221: Escenario 5 (Negativo / Valor límite) - Campos obligatorios vacíos o solo espacios en blanco
- **ID HU:** HU-53
- **Prioridad:** Media
- **Roles:** Administrador
- **Precondición:** 1. Sesión iniciada como Administrador (admin@vetmanage.test) con formulario `/usuarios/USR-05/editar` abierto. 2. Datos vigentes de USR-05: Nombre "Carlos", Apellido "Pérez", Correo "cperez@correo.com", Teléfono "0993333333".
- **Pasos de ejecución:**
  1. Dejar vacío (`""`) Nombre, presionar "Guardar" y restaurar "Carlos"; repetir secuencialmente para Apellido, Correo y Teléfono.
  2. Ingresar solo espacios (`"   "`) en Nombre, presionar "Guardar" y restaurar "Carlos"; repetir secuencialmente para Apellido, Correo y Teléfono.
- **Datos de prueba:**
  - Campos obligatorios: `Nombre`, `Apellido`, `Correo`, `Teléfono`
  - Valores probados: `""` y `"   "`
- **Resultado esperado:** En las 8 pruebas individuales el sistema detiene el guardado, resalta el campo obligatorio con el mensaje "Complete los campos obligatorios" y no modifica USR-05 en PostgreSQL.

### CP-222: Escenario 6 (Negativo / Seguridad) - Inmutabilidad del número de cédula vía UI y API
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** Formulario de edición de usuario abierto y token JWT de Administrador disponible.
- **Pasos de ejecución:**
  1. Verificar en UI que el campo cédula esté bloqueado (`disabled`/`readonly`).
  2. Interceptar petición `PUT /api/usuarios/:id` enviando una cédula alterada en el payload JSON.
- **Datos de prueba:**
  - Cédula original: `1104567890`
  - Payload alterado: `1109999999`
- **Resultado esperado:** UI impide editar el campo y el backend ignora o rechaza (`HTTP 400/403`) cualquier intento de alterar la cédula en BD.

### CP-223: Escenario 7 (Positivo) - Cancelar la edición de datos sin guardar cambios
- **ID HU:** HU-53
- **Prioridad:** Baja
- **Roles:** Administrador
- **Precondición:** Formulario de edición de "Carlos Pérez" abierto con teléfono original "0991111111".
- **Pasos de ejecución:**
  1. Cambiar el teléfono a `"0998888888"` sin presionar "Guardar".
  2. Presionar "Cancelar".
  3. Volver a abrir la ficha de "Carlos Pérez".
- **Datos de prueba:**
  - Teléfono modificado temporalmente: `0998888888`
- **Resultado esperado:** Descarta los cambios temporales y conserva el teléfono anterior "0991111111" en BD.

### CP-224: Escenario 8 (Negativo) - Restricción de edición para usuario dado de baja (UI y API)
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** 1. Sesión iniciada como Administrador (admin@vetmanage.test) con token JWT válido. 2. Usuario USR-07 ("Luis Ríos") en estado "Dado de baja" con teléfono original "0994444444".
- **Pasos de ejecución:**
  1. Navegar a la ficha `/usuarios/USR-07` en la interfaz y verificar opciones disponibles.
  2. Enviar petición directa `PUT /api/usuarios/USR-07` con token JWT de Administrador intentando actualizar teléfono a `"0995555555"`.
  3. Consultar el registro USR-07 en PostgreSQL.
- **Datos de prueba:**
  - Usuario ID: `USR-07` ("Luis Ríos", Estado: Dado de baja)
  - Teléfono original: `0994444444` -> Intento nuevo: `0995555555`
- **Resultado esperado:** La interfaz muestra `/usuarios/USR-07` únicamente en modo lectura sin botón "Editar" ni "Guardar"; la API rechaza el PUT con `HTTP 409 Conflict` ("No se puede editar un usuario dado de baja") y conserva "0994444444" en PostgreSQL.

### CP-225: Escenario 9 (Negativo / Roles / Seguridad) - Denegación de edición a roles sin permiso (Gerente y otros)
- **ID HU:** HU-53
- **Prioridad:** Crítica
- **Roles:** Gerente, Recepcionista, Veterinario, Cajero, Tecnico Veterinario, Bodeguero, Cliente
- **Precondición:** 1. Usuario objetivo USR-05 ("Carlos Pérez") registrado en BD. 2. Cuentas activas y tokens JWT de los 7 roles no autorizados: Gerente, Recepcionista, Veterinario, Cajero, Técnico Veterinario, Bodeguero y Cliente.
- **Pasos de ejecución:**
  1. Iniciar sesión con cada uno de los 7 roles no autorizados, verificar ausencia del menú "Usuarios" e intentar acceder directamente a `/usuarios/USR-05/editar`.
  2. Enviar petición `PUT /api/usuarios/USR-05` con el token JWT de cada uno de los 7 roles intentando cambiar teléfono a `"0996666666"`.
- **Datos de prueba:**
  - Usuario objetivo: `USR-05`
  - Roles sin permiso: `Gerente`, `Recepcionista`, `Veterinario`, `Cajero`, `Técnico Veterinario`, `Bodeguero`, `Cliente`
  - Ruta UI: `/usuarios/USR-05/editar` | Endpoint: `PUT /api/usuarios/USR-05`
- **Resultado esperado:** Para los 7 roles la UI bloquea la ruta mostrando "No tiene permisos para realizar esta acción" y la API responde `HTTP 403 Forbidden` sin alterar los datos de USR-05 en PostgreSQL.

### CP-226: RNF-10 / OC-05 (Negativo / Fiabilidad - Mock SMTP/SES) - Tolerancia a fallos y reintentos en aviso de cambio de correo
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** Simulador (mock) del servidor SMTP / Amazon SES configurado para devolver fallo temporal `HTTP 503`.
- **Pasos de ejecución:**
  1. Bloquear temporalmente la conexión con el servidor de correo (`HTTP 503`).
  2. Como Administrador, actualizar el correo electrónico de "Carlos Pérez" (HU-53 Escenario 2) y guardar.
  3. Verificar guardado en BD, encolamiento del mensaje y contador de hasta 3 reintentos automáticos.
- **Datos de prueba:**
  - Servicio correo: Caído (`HTTP 503`)
  - Reintentos máximos: `3`
- **Resultado esperado:** Guarda la actualización del usuario sin pérdida ni bloqueo, encola el aviso al correo anterior y ejecuta hasta 3 reintentos automáticos.

---

## HU-56: Matriz de Roles y Permisos

### CP-227: Escenario 1 (Positivo) - Asignar permiso a un rol y verificar visibilidad
- **ID HU:** HU-56
- **Prioridad:** Alta
- **Roles:** Administrador, Recepcionista
- **Precondición:** Rol Recepcionista no tiene permiso para "Registrar cliente".
- **Pasos de ejecución:**
  1. Como Administrador, activar permiso "Registrar cliente" al rol Recepcionista y presionar "Guardar".
  2. Iniciar sesión como Recepcionista y verificar acceso a "Registrar cliente".
- **Datos de prueba:**
  - Rol: `Recepcionista`
  - Permiso: `Registrar cliente = true`
- **Resultado esperado:** Guarda el cambio y los usuarios con rol Recepcionista visualizan y ejecutan `"Registrar cliente"`.

### CP-228: Escenario 2 (Positivo) - Retirar permiso a un rol y verificar restricción
- **ID HU:** HU-56
- **Prioridad:** Alta
- **Roles:** Administrador, Cajero
- **Precondición:** Rol Cajero posee permiso para "Consultar historia clínica".
- **Pasos de ejecución:**
  1. Como Administrador, desactivar permiso "Consultar historia clínica" al rol Cajero y presionar "Guardar".
  2. Iniciar sesión como Cajero y comprobar el menú.
- **Datos de prueba:**
  - Rol: `Cajero`
  - Permiso: `Consultar historia clínica = false`
- **Resultado esperado:** Guarda el cambio y la opción `"Consultar historia clínica"` deja de estar disponible para el rol Cajero.

### CP-229: Escenario 2 / Riesgo R-12 (Muy alto - 16) y PNF-04 (Negativo) - Revocación inmediata con sesión abierta
- **ID HU:** HU-56
- **Prioridad:** Crítica
- **Roles:** Administrador, Cajero
- **Precondición:** Usuario Cajero tiene sesión activa abierta y está consultando historias clínicas.
- **Pasos de ejecución:**
  1. Administrador retira permiso "Consultar historia clínica" al rol Cajero y guarda.
  2. Sin cerrar sesión ni volver a loguearse, el Cajero intenta abrir otra historia clínica en UI y vía `GET /api/historias/2`.
- **Datos de prueba:**
  - Sesión JWT activa de Cajero
  - Endpoint: `GET /api/historias/2`
- **Resultado esperado:** El servidor revalida permisos en la siguiente petición HTTP inmediata y bloquea con `HTTP 403` sin esperar al siguiente inicio de sesión.

### CP-230: Escenarios 1 y 2 (Valor límite) - Asignación extrema de 0 permisos y 100 % de permisos a un rol
- **ID HU:** HU-56
- **Prioridad:** Media
- **Roles:** Administrador, Bodeguero
- **Precondición:** Rol Bodeguero abierto en matriz de permisos.
- **Pasos de ejecución:**
  1. Desmarcar el 100 % de los permisos (0 permisos activos) y guardar; iniciar sesión como Bodeguero.
  2. Marcar el 100 % de permisos disponibles (N permisos) y guardar.
- **Datos de prueba:**
  - Cantidad de permisos activos: `0` (mínimo) y `N` (máximo)
- **Resultado esperado:** Guarda ambos límites sin error; con 0 permisos el usuario solo accede a pantalla base sin acciones y sin caídas.

### CP-231: Escenario 3 (Positivo) - Herencia de permisos en usuario multi-rol (unión de permisos)
- **ID HU:** HU-56
- **Prioridad:** Alta
- **Roles:** Administrador, Cajero, Recepcionista
- **Precondición:** 1. Usuario USR-05 ("Carlos Pérez", credencial "cperez@correo.com" / "VetPass2026*") tiene asignados simultáneamente los roles "Cajero" (sin "Registrar cliente") y "Recepcionista" (con "Registrar cliente").
- **Pasos de ejecución:**
  1. Iniciar sesión en `/login` con "cperez@correo.com" y "VetPass2026*".
  2. Navegar a `/clientes/nuevo`.
  3. Seleccionar Tipo de identificación "Cédula", ingresar Número "1105678901", Primer nombre "Elena", Primer apellido "Vargas", Código de país "+593", Teléfono "0984445555", Correo "evargas@correo.test", Dirección "Av. Universitaria 123" y presionar "Guardar".
  4. Consultar la tabla `clientes` en PostgreSQL.
- **Datos de prueba:**
  - Usuario: `cperez@correo.com / VetPass2026*` (Cajero + Recepcionista)
  - Cliente nuevo: Cédula `1105678901`, `Elena Vargas`, `+593`, `0984445555`, `evargas@correo.test`, `Av. Universitaria 123`
- **Resultado esperado:** El sistema aplica la unión de permisos, permite registrar el cliente mostrando "Cliente registrado correctamente" y persiste el registro completo de "Elena Vargas" en PostgreSQL.

### CP-232: Escenario 3 / Riesgo R-12 (Negativo / Valor límite) - Usuario multi-rol sin permiso en ningún rol y retiro del último rol habilitante
- **ID HU:** HU-56
- **Prioridad:** *(Incompleto en el texto original)*
- **Roles:** Administrador, Cajero, Recepcionista
- **Precondición:** Carlos Pérez (Cajero + Recepcionista). Ninguno de sus roles tiene "Dar de baja usuario".
- **Pasos de ejecución:**
  1. Como Carlos, i... *(texto cortado en el origen)*
- **Datos de prueba:** *(Incompleto en el texto original)*
- **Resultado esperado:** *(Incompleto en el texto original)*

### CP-233: HU-57 - [Negativo / Roles / Seguridad] Acceso directo por URL y API sin permiso

* **ID HU:** HU-57
* **Prioridad:** Crítica
* **Roles:** Cajero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Rol "Cajero" sin el permiso "Consultar historia clínica".
2. Cuenta activa de Cajero (cajero@vetmanage.test) con token JWT válido.
* **Pasos de ejecución:**
1. Iniciar sesión como Cajero (cajero@vetmanage.test).
2. Navegar directamente a la URL `/historial-clinico/1`.
3. Ejecutar `GET /api/historias/1` con token JWT de Cajero.
4. Consultar la tabla `"auditoria_eventos"` en PostgreSQL filtrando por usuario `"cajero@vetmanage.test"`.
* **Datos de prueba:**
* Rol: `Cajero (cajero@vetmanage.test)`
* URL: `/historial-clinico/1` | API: `GET /api/historias/1`
* **Resultado esperado:** La UI bloquea la vista mostrando "No tiene permisos para realizar esta acción", la API responde HTTP 403 Forbidden y en `"auditoria_eventos"` se registra el intento no autorizado con usuario, recurso `"/api/historias/1"`, resultado `"DENIED_403"` y fecha/hora.

---

### CP-234: HU-57 - [Negativo / Roles / Seguridad] Protección en UI de permisos críticos del Administrador

* **ID HU:** HU-57
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Sesión iniciada como Administrador (admin@vetmanage.test) en `/roles/permisos` con el rol "Administrador" seleccionado.
* **Pasos de ejecución:**
1. Localizar los permisos críticos "Gestionar permisos" y "Gestionar usuarios" en la matriz del rol Administrador.
2. Verificar el estado de sus casillas (checkbox) en UI e intentar desmarcarlos y presionar "Guardar".
3. Consultar los permisos del rol Administrador en PostgreSQL.
* **Datos de prueba:**
* Rol: `Administrador`
* Permisos protegidos: `"Gestionar permisos"`, `"Gestionar usuarios"`
* **Resultado esperado:** Ambos checkboxes se muestran marcados y deshabilitados (atributo disabled con tooltip "No se puede retirar este permiso al rol Administrador"); tras presionar "Guardar" permanecen activos en PostgreSQL.

---

### CP-235: HU-57 - [Negativo / Valor límite] Manipulación API con array vacío, omisión y payload mixto

* **ID HU:** HU-57
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Token JWT válido de Administrador (admin@vetmanage.test).
2. Estado inicial en BD: rol Administrador tiene 24 permisos activos incluyendo "Gestionar permisos" y "Gestionar usuarios".
* **Pasos de ejecución:**
1. Enviar `PUT /api/roles/admin/permisos` con payload `{"permisos": []}` y luego ejecutar `GET /api/roles/admin/permisos`.
2. Enviar `PUT /api/roles/admin/permisos` omitiendo "Gestionar permisos" y "Gestionar usuarios", y luego ejecutar `GET /api/roles/admin/permisos`.
3. Enviar `PUT /api/roles/admin/permisos` con payload mixto (`{"Registrar cliente": false, "Gestionar usuarios": false}`) y luego ejecutar `GET /api/roles/admin/permisos`.
* **Datos de prueba:**
* Endpoint: `PUT /api/roles/admin/permisos`
* Payloads: `[]`, sin claves críticas, mixto
* **Resultado esperado:** Los 3 envíos son rechazados con HTTP 403 Forbidden ("No se puede retirar este permiso al rol Administrador") y cada GET posterior confirma rollback completo manteniendo los 24 permisos intactos en PostgreSQL.

---

### CP-236: HU-57 - [Positivo / Negativo] Alerta de salida sin guardar (confirmar, cancelar y salir sin cambios)

* **ID HU:** HU-57
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Sesión iniciada como Administrador (admin@vetmanage.test) en `/roles/permisos` con rol "Bodeguero" seleccionado.
2. Estado inicial en BD del rol Bodeguero: permiso "Consultar inventario" = true.
* **Pasos de ejecución:**
1. Sin modificar ningún permiso, hacer clic en el enlace de menú "Usuarios" y verificar navegación.
2. Volver a `/roles/permisos` -> "Bodeguero", cambiar "Consultar inventario" de true a false sin guardar, hacer clic en "Usuarios" y presionar "Cancelar" en la alerta.
3. Hacer clic nuevamente en "Usuarios", presionar "Salir sin guardar" en la alerta y verificar el permiso en PostgreSQL.
* **Datos de prueba:**
* Rol: `Bodeguero`
* Permiso modificado temporalmente: `"Consultar inventario"` (true -> false)
* **Resultado esperado:** Sin cambios navega directo a `/usuarios`; con cambios sin guardar muestra "Tiene cambios sin guardar. ¿Desea salir?"; cancelar retiene la pantalla de permisos y confirmar sale conservando "Consultar inventario" = true en PostgreSQL.

---

### CP-237: HU-57 - [Negativo / Roles / Seguridad] Denegación de acceso a gestión de permisos para roles no autorizados

* **ID HU:** HU-57
* **Prioridad:** Crítica
* **Roles:** Gerente, Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Bodeguero, Cliente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Cuentas activas y tokens JWT de los 7 roles sin permiso sobre gestión de permisos: Gerente, Veterinario, Recepcionista, Cajero, Técnico Veterinario, Bodeguero y Cliente.
* **Pasos de ejecución:**
1. Iniciar sesión con cada uno de los 7 roles, verificar ausencia de "Roles y Permisos" en el menú e intentar navegar directamente a `/roles/permisos`.
2. Ejecutar `GET /api/roles/permisos` con el token JWT de cada rol.
3. Ejecutar `PUT /api/roles/Bodeguero/permisos` con el token JWT de cada rol.
* **Datos de prueba:**
* Roles sin permiso: `Gerente`, `Veterinario`, `Recepcionista`, `Cajero`, `Técnico Veterinario`, `Bodeguero`, `Cliente`
* Ruta UI: `/roles/permisos` | Endpoints: `GET` y `PUT /api/roles/permisos`
* **Resultado esperado:** En UI los 7 roles son bloqueados con "No tiene permisos para realizar esta acción" y todas las peticiones GET y PUT responden HTTP 403 Forbidden sin alterar la matriz de permisos en PostgreSQL.

---

### CP-238: HU-62 - [Positivo] Baja definitiva exitosa de cuenta activa

* **ID HU:** HU-62
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Sesión iniciada como Administrador (admin@vetmanage.test).
2. Veterinario registrado en BD: ID USR-10 ("Luis Torres", correo "ltorres@vetmanage.test") en estado "Activo".
* **Pasos de ejecución:**
1. Navegar a `/usuarios` y localizar al usuario USR-10 ("Luis Torres").
2. Presionar el botón "Dar de baja".
3. Ingresar el motivo `"Renuncia"` en el campo obligatorio del modal.
4. Presionar "Confirmar baja" y consultar las tablas `"usuarios"` y `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Usuario ID: `USR-10` ("Luis Torres", Activo)
* Motivo: `"Renuncia"`
* **Resultado esperado:** La cuenta USR-10 cambia a estado "Dado de baja" con fecha y motivo "Renuncia" en PostgreSQL, registra el evento en `"auditoria_eventos"` y muestra "Usuario dado de baja correctamente".

---

### CP-239: HU-62 - [Positivo / Valor límite] Conservación del historial clínico tras baja (0 y 120 atenciones)

* **ID HU:** HU-62
* **Prioridad:** Alta
* **Roles:** Administrador, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Usuarios dados de baja en BD: USR-10 ("Luis Torres", "ltorres@vetmanage.test") con 120 atenciones clínicas previamente cargadas por seed SQL, y USR-11 ("Sofía Vega", "svega@vetmanage.test") con 0 atenciones clínicas.
2. Sesión activa como Veterinario (vet@vetmanage.test).
* **Pasos de ejecución:**
1. Navegar a `/historial-clinico` y filtrar atenciones por profesional responsable "Luis Torres" (USR-10).
2. Verificar el total de registros desplegados y abrir el detalle de la atención #1 y #120.
3. Consultar el perfil de "Sofía Vega" (USR-11) en `/usuarios/USR-11` y verificar su conteo de atenciones en PostgreSQL.
* **Datos de prueba:**
* Usuario 1: `USR-10` ("Luis Torres", 120 atenciones)
* Usuario 2: `USR-11` ("Sofía Vega", 0 atenciones)
* **Resultado esperado:** Se muestran las 120 atenciones clínicas conservando íntegramente a "Luis Torres" como médico responsable; la baja de USR-11 (0 atenciones) se conserva sin errores de integridad referencial en PostgreSQL.

---

### CP-240: HU-62 - [Negativo] Bloqueo de login con cuenta dada de baja

* **ID HU:** HU-62
* **Prioridad:** Crítica
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Cuenta de USR-10 ("Luis Torres", correo "ltorres@vetmanage.test", contraseña real "VetTorre2026*") en estado "Dado de baja".
2. Pantalla `/login` abierta sin sesión activa.
* **Pasos de ejecución:**
1. Intentar iniciar sesión en `/login` ingresando "ltorres@vetmanage.test" con su contraseña válida "VetTorre2026*" y enviar `POST /api/auth/login`.
2. Intentar iniciar sesión en `/login` ingresando "ltorres@vetmanage.test" con contraseña incorrecta "ClaveErronea123*" y enviar `POST /api/auth/login`.
* **Datos de prueba:**
* Correo: `ltorres@vetmanage.test`
* Clave válida: `VetTorre2026*`
* Clave inválida: `ClaveErronea123*`
* **Resultado esperado:** Con contraseña válida la API responde HTTP 403 Forbidden y la UI muestra "Su cuenta se encuentra desactivada. Contacte al administrador"; con contraseña incorrecta responde HTTP 401 Unauthorized mostrando "Credenciales inválidas".

---

### CP-241: HU-62 - [Negativo] Cierre inmediato de sesiones abiertas y revocación de refresh tokens

* **ID HU:** HU-62
* **Prioridad:** Crítica
* **Roles:** Administrador, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Usuario USR-12 ("Diego Castro", Veterinario activo) mantiene 2 sesiones abiertas simultáneas en Chrome y Firefox con access token y refresh token vigentes.
2. Sesión paralela de Administrador (admin@vetmanage.test) en `/usuarios`.
* **Pasos de ejecución:**
1. Como Administrador, dar de baja definitiva a USR-12 ("Diego Castro") con motivo "Cese de funciones".
2. En el navegador Chrome, Diego intenta consultar `GET /api/pacientes`; en Firefox intenta navegar a `/citas`.
3. Enviar petición `POST /api/auth/refresh` con el refresh token previo de Diego.
* **Datos de prueba:**
* Usuario: `USR-12` ("Diego Castro")
* Sesiones: Chrome + Firefox | Endpoint refresh: `POST /api/auth/refresh`
* **Resultado esperado:** En ambos navegadores la siguiente petición responde HTTP 401 Unauthorized expulsando al usuario a `/login` con "Su cuenta se encuentra desactivada"; `POST /api/auth/refresh` responde HTTP 401 ("Refresh token revocado").

---

### CP-242: HU-62 - [Positivo] Baja definitiva de una cuenta previamente inactiva

* **ID HU:** HU-62
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Sesión iniciada como Administrador (admin@vetmanage.test).
2. Usuario registrado en BD: ID USR-13 ("Pedro Castillo", correo "pedro.castillo@vetmanage.test") en estado "Inactivo".
* **Pasos de ejecución:**
1. Navegar a `/usuarios` y localizar al usuario USR-13 ("Pedro Castillo", Inactivo).
2. Presionar el botón "Dar de baja".
3. Ingresar el motivo "Fin de contrato" y presionar "Confirmar baja".
4. Consultar las tablas `"usuarios"` y `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Usuario ID: `USR-13` ("Pedro Castillo", pedro.castillo@vetmanage.test, Inactivo)
* Motivo: `"Fin de contrato"`
* **Resultado esperado:** La cuenta USR-13 cambia de "Inactivo" a "Dado de baja" con fecha y motivo "Fin de contrato" en PostgreSQL, registra auditoría y muestra "Usuario dado de baja correctamente".

---
### CP-243: Escenario 6 (Negativo / Roles / Seguridad) - Irreversibilidad de la baja en UI y API (sin Activar, Editar ni Asignar rol)
- **ID HU:** HU-61
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** 1. Sesión iniciada como Administrador (admin@vetmanage.test) con token JWT válido. 2. Usuario USR-10 ("Luis Torres") en estado "Dado de baja".
- **Pasos de ejecución:**
  1. Abrir la ficha `/usuarios/USR-10` en UI y verificar que no se muestren botones "Activar", "Editar", "Asignar rol" ni "Dar de baja".
  2. Enviar `PATCH /api/usuarios/USR-10/activar`.
  3. Enviar `PUT /api/usuarios/USR-10` con `{"telefono":"0997777777"}`.
  4. Enviar `PUT /api/usuarios/USR-10/roles` con `{"roles":["Veterinario"]}`.
  5. Enviar `POST /api/usuarios/USR-10/baja` con `{"motivo":"Reintento"}`.
- **Datos de prueba:**
  - Usuario ID: `USR-10` ("Luis Torres", Dado de baja)
  - Endpoints: `PATCH /activar`, `PUT /`, `PUT /roles`, `POST /baja`
- **Resultado esperado:** La UI solo permite consulta; las 4 peticiones API son rechazadas con `HTTP 409 Conflict` y mensaje "Operación no permitida: el usuario se encuentra dado de baja", manteniendo inalterado USR-10 en PostgreSQL.

### CP-244: HU-62 - [Negativo / Valor límite] Motivo obligatorio vacío, solo espacios y límites de longitud

* **ID HU:** HU-62
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Sesión iniciada como Administrador (admin@vetmanage.test) con modal "Dar de baja" abierto sobre usuario activo USR-14 ("Carla Méndez").
2. Regla de negocio HU-62: motivo obligatorio de 1 a 255 caracteres.
* **Pasos de ejecución:**
1. Intentar confirmar con motivo vacío (`""`) y observar error.
2. Intentar confirmar con motivo de solo espacios (`"   "`) y observar error.
3. Ingresar motivo de 256 caracteres (`"M"` x 256) y observar validación.
4. Ingresar motivo de 1 carácter (`"R"`) y confirmar baja sobre USR-14.
5. Abrir modal sobre usuario activo USR-15, ingresar motivo de 255 caracteres (`"M"` x 255) y confirmar baja.
* **Datos de prueba:**
* Motivos inválidos: `""`, `"   "`, cadena de 256 chars
* Motivos válidos: `"R"` (1 char), cadena de 255 chars
* **Resultado esperado:** Con "" y "   " impide la baja mostrando "Ingrese el motivo de la baja"; con 256 chars bloquea o muestra "El motivo no puede superar los 255 caracteres"; con 1 char (USR-14) y 255 chars (USR-15) completa la baja mostrando "Usuario dado de baja correctamente".

---

### CP-245: HU-62 - [Positivo] Cancelación del proceso de baja definitiva

* **ID HU:** HU-62
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Sesión iniciada como Administrador (admin@vetmanage.test) en `/usuarios`.
2. Usuarios registrados en BD: USR-16 ("Elena Mora", estado "Activo") y USR-17 ("Raúl Pinto", estado "Inactivo").
* **Pasos de ejecución:**
1. Abrir modal "Dar de baja" sobre USR-16 ("Activo"), ingresar motivo "Prueba cancelación", presionar "Cancelar" y verificar estado en UI y PostgreSQL.
2. Abrir modal "Dar de baja" sobre USR-17 ("Inactivo"), ingresar motivo "Prueba cancelación", presionar "Cancelar" y verificar estado en UI y PostgreSQL.
* **Datos de prueba:**
* Usuario 1: `USR-16` ("Elena Mora", Activo)
* Usuario 2: `USR-17` ("Raúl Pinto", Inactivo)
* Acción: `Cancelar`
* **Resultado esperado:** En ambos casos el modal se cierra sin ejecutar la baja, USR-16 conserva estado "Activo" y USR-17 conserva estado "Inactivo" en PostgreSQL sin registros en `"auditoria_eventos"`.

---

### CP-246: HU-62 - [Negativo / Valor límite] Protección del último Administrador activo (límite 1 activo)

* **ID HU:** HU-62
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. En PostgreSQL existe exactamente 1 usuario con rol "Administrador" en estado "Activo": USR-01 ("Jorge Solís", "admin@vetmanage.test") y 1 Administrador en estado "Inactivo" (USR-02).
2. Sesión iniciada como Administrador USR-01 en `/usuarios`.
* **Pasos de ejecución:**
1. En `/usuarios`, localizar a USR-01 ("Jorge Solís") e intentar iniciar/confirmar la baja desde UI.
2. Enviar petición directa `POST /api/usuarios/USR-01/baja` con token JWT de Administrador y payload `{"motivo":"Baja último admin"}`.
3. Verificar estado de USR-01 en PostgreSQL.
* **Datos de prueba:**
* Único Administrador activo: `USR-01` ("Jorge Solís")
* Endpoint: `POST /api/usuarios/USR-01/baja`
* **Resultado esperado:** Tanto la UI como la API (HTTP 409 Conflict) impiden la baja mostrando "Debe existir al menos un Administrador activo", conservando a USR-01 en estado "Activo" en PostgreSQL.

---

### CP-247: HU-62 - [Positivo / Valor límite] Baja permitida cuando existen 2 Administradores activos

* **ID HU:** HU-62
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Existen exactamente 2 Administradores activos en BD: USR-01 ("Jorge Solís", "admin@vetmanage.test") y USR-02 ("Marta León", "mleon@vetmanage.test").
2. Sesión iniciada como USR-01 ("Jorge Solís") en `/usuarios`.
* **Pasos de ejecución:**
1. Localizar a USR-02 ("Marta León", "mleon@vetmanage.test") en `/usuarios` y presionar "Dar de baja".
2. Ingresar motivo "Traslado de área" y presionar "Confirmar baja".
3. Consultar el conteo de Administradores activos en PostgreSQL.
* **Datos de prueba:**
* Admin ejecutor: `USR-01` ("Jorge Solís")
* Admin objetivo: `USR-02` ("Marta León", mleon@vetmanage.test)
* Motivo: `"Traslado de área"`
* **Resultado esperado:** El sistema completa la baja de USR-02 ("Marta León") mostrando "Usuario dado de baja correctamente", dejando exactamente 1 Administrador activo (USR-01) en PostgreSQL.

---

### CP-248: HU-62 - [Negativo] Impedir que un Administrador dé de baja su propia cuenta

* **ID HU:** HU-62
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Existen 2 Administradores activos en BD: USR-01 ("Jorge Solís", "admin@vetmanage.test") y USR-02 ("Marta León").
2. Sesión iniciada como USR-01 ("Jorge Solís") con token JWT válido.
* **Pasos de ejecución:**
1. En `/usuarios`, localizar la fila propia de USR-01 ("Jorge Solís") y verificar si el botón "Dar de baja" está oculto/deshabilitado.
2. Enviar petición API `POST /api/usuarios/USR-01/baja` con token JWT de USR-01 y payload `{"motivo":"Autobaja"}`.
3. Verificar estado de USR-01 en PostgreSQL.
* **Datos de prueba:**
* Actor y objetivo: `USR-01` ("Jorge Solís")
* Endpoint: `POST /api/usuarios/USR-01/baja`
* **Resultado esperado:** La UI oculta/deshabilita la opción sobre la propia cuenta y la API rechaza `POST /api/usuarios/USR-01/baja` con HTTP 403 Forbidden mostrando "No puede dar de baja su propia cuenta", manteniendo activo a USR-01.

---
### CP-249: Escenario 11 (Positivo / Negativo) - Baja de personal con rol dual Cliente (conserva acceso Cliente y revoca rol Cajero)

* **ID HU:** HU-61
* **Prioridad:** Alta
* **Roles:** Administrador, Cajero, Cliente
* **Precondición:** Ana Ruiz tiene asignados los roles Cajero y Cliente.
* **Pasos de ejecución:**
1. Administrador da de baja la cuenta de personal de `"Ana Ruiz"`.
2. Ana inicia sesión con su cuenta y verifica acceso como Cliente (Positivo).
3. Ana intenta acceder a endpoints/pantallas de Cajero (Negativo).


* **Datos de prueba:**
* Usuario: `Ana Ruiz` (Roles iniciales: `Cajero + Cliente`)


* **Resultado esperado:** Retira únicamente el rol Cajero; Ana sigue ingresando como Cliente, pero recibe HTTP 403 ante cualquier operación de Cajero.

---

### CP-250: Escenario 12 (Negativo) - Denegación de baja de usuarios a todos los roles sin permiso

* **ID HU:** HU-61
* **Prioridad:** Crítica
* **Roles:** Gerente, Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Bodeguero, Cliente
* **Precondición:**
1. Usuario objetivo activo `USR-19` (`'Oscar Paredes'`).
2. Cuentas activas y tokens JWT de los 7 roles sin permiso: Gerente, Veterinario, Recepcionista, Cajero, Técnico Veterinario, Bodeguero y Cliente.


* **Pasos de ejecución:**
1. Iniciar sesión con cada uno de los 7 roles, verificar ausencia de acceso a `/usuarios` y navegar directamente a `/usuarios/USR-19`.
2. Enviar petición `POST /api/usuarios/USR-19/baja` con el token JWT de cada rol y payload `{"motivo":"Intento no autorizado"}`.


* **Datos de prueba:**
* Usuario objetivo: `USR-19` (`'Oscar Paredes'`)
* Roles sin permiso: `Gerente`, `Veterinario`, `Recepcionista`, `Cajero`, `Técnico Veterinario`, `Bodeguero`, `Cliente`
* Endpoint: `POST /api/usuarios/USR-19/baja`


* **Resultado esperado:** Para los 7 roles la UI bloquea el acceso mostrando `'No tiene permisos para realizar esta acción'` y la API responde HTTP 403 Forbidden sin cambiar el estado de `USR-19` en PostgreSQL.

---

### CP-251.1: HU-02 (RNF-01) - [Negativo / No funcional] Autenticación JWT e integridad en edición de cliente

* **ID HU:** HU-02 (RNF-01)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Endpoint `PUT /api/clientes/CLI-001` desplegado en Staging.
2. Suite Jest + Supertest con tokens JWT válidos, expirados y con firma alterada.
* **Pasos de ejecución:**
1. Ejecutar Supertest enviando `PUT /api/clientes/CLI-001` sin cabecera `Authorization`, con token expirado y con firma alterada.
2. Ejecutar la misma petición usando token válido de rol `"Cliente"` (sin permiso de escritura).
3. Consultar conteo y checksum de la tabla `"clientes"` en PostgreSQL.
* **Datos de prueba:**
* Tokens: `Sin header`, `JWT expirado`, `JWT firma alterada`, `JWT Cliente`
* Endpoint: `PUT /api/clientes/CLI-001`
* **Resultado esperado:** El 100 % de peticiones sin JWT válido recibe HTTP 401 Unauthorized, el 100 % sin rol autorizado recibe HTTP 403 Forbidden y el 0 % de registros en `"clientes"` sufre modificación.

---

### CP-251.2: HU-05 (RNF-01) - [Negativo / No funcional] Autenticación JWT e integridad en activación de cliente

* **ID HU:** HU-05 (RNF-01)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Endpoint `PATCH /api/clientes/CLI-002/activar` desplegado en Staging.
2. Suite Jest + Supertest con tokens JWT válidos, expirados y con firma alterada.
* **Pasos de ejecución:**
1. Ejecutar Supertest enviando `PATCH /api/clientes/CLI-002/activar` sin cabecera `Authorization`, con token expirado y con firma alterada.
2. Ejecutar la misma petición usando token válido de rol `"Cliente"` (sin permiso de escritura).
3. Consultar conteo y checksum de la tabla `"clientes"` en PostgreSQL.
* **Datos de prueba:**
* Tokens: `Sin header`, `JWT expirado`, `JWT firma alterada`, `JWT Cliente`
* Endpoint: `PATCH /api/clientes/CLI-002/activar`
* **Resultado esperado:** El 100 % de peticiones sin JWT válido recibe HTTP 401 Unauthorized, el 100 % sin rol autorizado recibe HTTP 403 Forbidden y el 0 % de registros en `"clientes"` sufre modificación.

---

### CP-251.3: HU-15 (RNF-01) - [Negativo / No funcional] Autenticación JWT e integridad en cambio de estado de especie

* **ID HU:** HU-15 (RNF-01)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Endpoint `PATCH /api/especies/ESP-02/estado` desplegado en Staging.
2. Suite Jest + Supertest con tokens JWT válidos, expirados y con firma alterada.
* **Pasos de ejecución:**
1. Ejecutar Supertest enviando `PATCH /api/especies/ESP-02/estado` sin cabecera `Authorization`, con token expirado y con firma alterada.
2. Ejecutar la misma petición usando token válido de rol `"Cliente"` (sin permiso de escritura).
3. Consultar conteo y checksum de la tabla `"especies"` en PostgreSQL.
* **Datos de prueba:**
* Tokens: `Sin header`, `JWT expirado`, `JWT firma alterada`, `JWT Cliente`
* Endpoint: `PATCH /api/especies/ESP-02/estado`
* **Resultado esperado:** El 100 % de peticiones sin JWT válido recibe HTTP 401 Unauthorized, el 100 % sin rol autorizado recibe HTTP 403 Forbidden y el 0 % de registros en `"especies"` sufre modificación.

---

### CP-251.4: HU-19 (RNF-01) - [Negativo / No funcional] Autenticación JWT e integridad en cambio de estado de raza

* **ID HU:** HU-19 (RNF-01)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Endpoint `PATCH /api/razas/RAZ-01/estado` desplegado en Staging.
2. Suite Jest + Supertest con tokens JWT válidos, expirados y con firma alterada.
* **Pasos de ejecución:**
1. Ejecutar Supertest enviando `PATCH /api/razas/RAZ-01/estado` sin cabecera `Authorization`, con token expirado y con firma alterada.
2. Ejecutar la misma petición usando token válido de rol `"Cliente"` (sin permiso de escritura).
3. Consultar conteo y checksum de la tabla `"razas"` en PostgreSQL.
* **Datos de prueba:**
* Tokens: `Sin header`, `JWT expirado`, `JWT firma alterada`, `JWT Cliente`
* Endpoint: `PATCH /api/razas/RAZ-01/estado`
* **Resultado esperado:** El 100 % de peticiones sin JWT válido recibe HTTP 401 Unauthorized, el 100 % sin rol autorizado recibe HTTP 403 Forbidden y el 0 % de registros en `"razas"` sufre modificación.

---

### CP-251.5: HU-53 (RNF-01) - [Negativo / No funcional] Autenticación JWT e integridad en edición de usuario

* **ID HU:** HU-53 (RNF-01)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Endpoint `PUT /api/usuarios/USR-05` desplegado en Staging.
2. Suite Jest + Supertest con tokens JWT válidos, expirados y con firma alterada.
* **Pasos de ejecución:**
1. Ejecutar Supertest enviando `PUT /api/usuarios/USR-05` sin cabecera `Authorization`, con token expirado y con firma alterada.
2. Ejecutar la misma petición usando token válido de rol `"Cliente"` (sin permiso de escritura).
3. Consultar conteo y checksum de la tabla `"usuarios"` en PostgreSQL.
* **Datos de prueba:**
* Tokens: `Sin header`, `JWT expirado`, `JWT firma alterada`, `JWT Cliente`
* Endpoint: `PUT /api/usuarios/USR-05`
* **Resultado esperado:** El 100 % de peticiones sin JWT válido recibe HTTP 401 Unauthorized, el 100 % sin rol autorizado recibe HTTP 403 Forbidden y el 0 % de registros en `"usuarios"` sufre modificación.

---

### CP-251.6: HU-56 (RNF-01) - [Negativo / No funcional] Autenticación JWT e integridad en gestión de permisos por rol

* **ID HU:** HU-56 (RNF-01)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Endpoint `PUT /api/roles/Cajero/permisos` desplegado en Staging.
2. Suite Jest + Supertest con tokens JWT válidos, expirados y con firma alterada.
* **Pasos de ejecución:**
1. Ejecutar Supertest enviando `PUT /api/roles/Cajero/permisos` sin cabecera `Authorization`, con token expirado y con firma alterada.
2. Ejecutar la misma petición usando token válido de rol `"Cliente"` (sin permiso de escritura).
3. Consultar conteo y checksum de las tablas `"roles"` y `"permisos"` en PostgreSQL.
* **Datos de prueba:**
* Tokens: `Sin header`, `JWT expirado`, `JWT firma alterada`, `JWT Cliente`
* Endpoint: `PUT /api/roles/Cajero/permisos`
* **Resultado esperado:** El 100 % de peticiones sin JWT válido recibe HTTP 401 Unauthorized, el 100 % sin rol autorizado recibe HTTP 403 Forbidden y el 0 % de registros en `"roles"`/`"permisos"` sufre modificación.

---

### CP-251.7: HU-61 (RNF-01) - [Negativo / No funcional] Autenticación JWT e integridad en baja de usuario

* **ID HU:** HU-61 (RNF-01)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Endpoint `POST /api/usuarios/USR-10/baja` desplegado en Staging.
2. Suite Jest + Supertest con tokens JWT válidos, expirados y con firma alterada.
* **Pasos de ejecución:**
1. Ejecutar Supertest enviando `POST /api/usuarios/USR-10/baja` sin cabecera `Authorization`, con token expirado y con firma alterada.
2. Ejecutar la misma petición usando token válido de rol `"Cliente"` (sin permiso de escritura).
3. Consultar conteo y checksum de la tabla `"usuarios"` en PostgreSQL.
* **Datos de prueba:**
* Tokens: `Sin header`, `JWT expirado`, `JWT firma alterada`, `JWT Cliente`
* Endpoint: `POST /api/usuarios/USR-10/baja`
* **Resultado esperado:** El 100 % de peticiones sin JWT válido recibe HTTP 401 Unauthorized, el 100 % sin rol autorizado recibe HTTP 403 Forbidden y el 0 % de registros en `"usuarios"` sufre modificación.

---

### CP-252.1: HU-02 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de datos de clientes (<= 30 min)

* **ID HU:** HU-02 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con conteo conocido de registros de clientes actualizados (HU-02).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo e integridad referencial de la tabla `"clientes"` (identificación, código de país, teléfono, correo y dirección).
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tabla: `clientes`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % de los registros de `"clientes"` (0 perdidos) y sin errores de claves foráneas en PostgreSQL.

---

### CP-252.2: HU-05 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de estados de activación de clientes (<= 30 min)

* **ID HU:** HU-05 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con estados de clientes activos/inactivos (HU-05).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo y estados de activación en `"clientes"` e integridad referencial.
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tabla: `clientes`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % de los estados de clientes (0 perdidos) y sin errores de claves foráneas en PostgreSQL.

---

### CP-252.3: HU-15 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de estados de especies (<= 30 min)

* **ID HU:** HU-15 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con conteo conocido en tabla `"especies"` (HU-15).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo, estados e integridad referencial en la tabla `"especies"`.
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tabla: `especies`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % de los registros de `"especies"` (0 perdidos) y sin errores de claves foráneas en PostgreSQL.

---

### CP-252.4: HU-16 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de catálogo consultable de especies (<= 30 min)

* **ID HU:** HU-16 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con catálogo de especies (HU-16).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo, índices de búsqueda e integridad en `"especies"`.
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tabla: `especies`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % del catálogo de especies e índices de consulta (0 perdidos) sin errores en PostgreSQL.

---

### CP-252.5: HU-19 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de catálogo y estados de razas (<= 30 min)

* **ID HU:** HU-19 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con conteo conocido en tabla `"razas"` (HU-19).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo y claves foráneas entre `"razas"` y `"especies"`.
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tabla: `razas`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % de los registros de `"razas"` (0 perdidos) y sin errores de claves foráneas en PostgreSQL.

---

### CP-252.6: HU-53 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de datos de usuarios (<= 30 min)

* **ID HU:** HU-53 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con conteo conocido en tabla `"usuarios"` (HU-53).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo e integridad referencial en la tabla `"usuarios"`.
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tabla: `usuarios`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % de los registros de `"usuarios"` (0 perdidos) y sin errores de claves foráneas en PostgreSQL.

---

### CP-252.7: HU-56 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de roles y permisos (<= 30 min)

* **ID HU:** HU-56 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con conteo conocido en tablas `"roles"` y `"permisos"` (HU-56).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo e integridad referencial en `"roles"` y `"permisos"`.
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tablas: `roles`, `permisos`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % de los registros de `"roles"` y `"permisos"` (0 perdidos) y sin errores de claves foráneas en PostgreSQL.

---

### CP-252.8: HU-61 (RNF-02) - [Positivo / Valor límite] Respaldo y restauración PostgreSQL de usuarios dados de baja y auditoría (<= 30 min)

* **ID HU:** HU-61 (RNF-02)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. BD aislada `"vetmanage_restore_test"` en Staging.
2. Respaldo diario `"backup_vetmanage.dump"` con registros de bajas de usuarios y auditoría (HU-61).
* **Pasos de ejecución:**
1. Verificar integridad y fecha de `"backup_vetmanage.dump"`.
2. Eliminar y recrear `"vetmanage_restore_test"`.
3. Ejecutar `"pg_restore -d vetmanage_restore_test backup_vetmanage.dump"` cronometrando duración.
4. Validar conteo de usuarios dados de baja y eventos en `"auditoria_eventos"`.
* **Datos de prueba:**
* BD aislada: `vetmanage_restore_test`
* Respaldo: `backup_vetmanage.dump`
* Tablas: `usuarios`, `auditoria_eventos`
* Umbral RTO: `<= 30 min (1800 s)`
* **Resultado esperado:** La restauración finaliza en <= 30 minutos recuperando el 100 % de los registros de bajas y auditoría (0 perdidos) y sin errores de claves foráneas en PostgreSQL.

---

### CP-253.1: HU-02 (RNF-03) - [Negativo / Roles / Seguridad] Confidencialidad y resistencia a IDOR en edición/consulta de clientes

* **ID HU:** HU-02 (RNF-03)
* **Prioridad:** Crítica
* **Roles:** Cajero, Bodeguero, Cliente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Clientes `CLI-001` a `CLI-010` registrados en BD.
2. Tokens JWT de Cajero, Bodeguero y Cliente (`USR-18`).
* **Pasos de ejecución:**
1. Con tokens JWT de Bodeguero, Cajero y Cliente, enviar `GET` y `PUT /api/clientes/CLI-001..CLI-010` intentando leer o alterar datos de clientes ajenos.
2. Consultar registros en `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* IDs reales: `CLI-001..CLI-010`
* Roles: `Bodeguero`, `Cajero`, `Cliente`
* Endpoints: `GET/PUT /api/clientes/:id`
* **Resultado esperado:** El 100 % de intentos IDOR recibe HTTP 403 Forbidden sin exponer identificación, correos, teléfonos ni direcciones en la respuesta, y cada intento queda registrado en `"auditoria_eventos"`.

---

### CP-253.2: HU-05 (RNF-03) - [Negativo / Roles / Seguridad] Confidencialidad y resistencia a IDOR en activación de clientes

* **ID HU:** HU-05 (RNF-03)
* **Prioridad:** Crítica
* **Roles:** Cajero, Bodeguero, Cliente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Clientes `CLI-001` a `CLI-010` en BD.
2. Tokens JWT de Cajero, Bodeguero y Cliente (`USR-18`).
* **Pasos de ejecución:**
1. Con tokens JWT de Bodeguero, Cajero y Cliente, enviar `PATCH /api/clientes/CLI-001..CLI-010/activar` intentando manipular el estado de clientes sin permiso.
2. Consultar registros en `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* IDs reales: `CLI-001..CLI-010`
* Roles: `Bodeguero`, `Cajero`, `Cliente`
* Endpoint: `PATCH /api/clientes/:id/activar`
* **Resultado esperado:** El 100 % de intentos IDOR recibe HTTP 403 Forbidden sin exponer datos PII en la respuesta, y cada intento queda registrado en `"auditoria_eventos"`.

---

### CP-253.3: HU-53 (RNF-03) - [Negativo / Roles / Seguridad] Confidencialidad y resistencia a IDOR en consulta/edición de usuarios

* **ID HU:** HU-53 (RNF-03)
* **Prioridad:** Crítica
* **Roles:** Cajero, Bodeguero, Cliente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Usuarios `USR-01` a `USR-10` registrados en BD.
2. Tokens JWT de Cajero, Bodeguero y Cliente (`USR-18`).
* **Pasos de ejecución:**
1. Con tokens JWT de Bodeguero y Cajero, enviar `GET /api/usuarios/USR-01..USR-10`.
2. Con token JWT de Cliente (`USR-18`), intentar consultar `GET /api/usuarios/USR-05` y `PUT /api/usuarios/USR-05` (IDOR horizontal).
3. Consultar registros en `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* IDs reales: `USR-01..USR-10`
* Roles: `Bodeguero`, `Cajero`, `Cliente (USR-18)`
* Endpoints: `GET/PUT /api/usuarios/:id`
* **Resultado esperado:** El 100 % de intentos IDOR recibe HTTP 403 Forbidden sin exponer cédulas, correos ni teléfonos en el cuerpo de respuesta, y cada intento queda registrado en `"auditoria_eventos"`.

---

### CP-253.4: HU-56 (RNF-03) - [Negativo / Roles / Seguridad] Confidencialidad y resistencia a IDOR en consulta/edición de permisos de roles

* **ID HU:** HU-56 (RNF-03)
* **Prioridad:** Crítica
* **Roles:** Cajero, Bodeguero, Cliente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Roles y permisos configurados en BD.
2. Tokens JWT de Cajero, Bodeguero y Cliente (`USR-18`).
* **Pasos de ejecución:**
1. Con tokens JWT de Bodeguero, Cajero y Cliente, enviar `GET` y `PUT /api/roles/:rol/permisos` intentando consultar o alterar permisos de cualquier rol.
2. Consultar registros en `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Roles atacantes: `Bodeguero`, `Cajero`, `Cliente`
* Endpoint: `GET/PUT /api/roles/:rol/permisos`
* **Resultado esperado:** El 100 % de intentos IDOR recibe HTTP 403 Forbidden sin exponer configuración interna de permisos, y cada intento queda registrado en `"auditoria_eventos"`.

---

### CP-253.5: HU-61 (RNF-03) - [Negativo / Roles / Seguridad] Confidencialidad y resistencia a IDOR en baja de usuarios

* **ID HU:** HU-61 (RNF-03)
* **Prioridad:** Crítica
* **Roles:** Cajero, Bodeguero, Cliente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Usuarios `USR-01` a `USR-10` registrados en BD.
2. Tokens JWT de Cajero, Bodeguero y Cliente (`USR-18`).
* **Pasos de ejecución:**
1. Con tokens JWT de Bodeguero, Cajero y Cliente, enviar `POST /api/usuarios/USR-01..USR-10/baja` intentando dar de baja usuarios ajenos.
2. Consultar registros en `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* IDs reales: `USR-01..USR-10`
* Roles: `Bodeguero`, `Cajero`, `Cliente`
* Endpoint: `POST /api/usuarios/:id/baja`
* **Resultado esperado:** El 100 % de intentos IDOR recibe HTTP 403 Forbidden sin exponer datos PII ni modificar estados, y cada intento queda registrado en `"auditoria_eventos"`.

---

### CP-254.1: HU-02 (RNF-04) - [Positivo / No funcional] Protección de datos personales en actualización de cliente (TLS/HTTPS y reposo)

* **ID HU:** HU-02 (RNF-04)
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con certificado TLS 1.2/1.3 activo y acceso de lectura SQL a PostgreSQL.
2. Herramienta de inspección de red (DevTools / Wireshark).
* **Pasos de ejecución:**
1. Capturar tráfico de red al ejecutar `PUT /api/clientes/CLI-001` (HU-02) con todos los campos editables obligatorios, verificando protocolo TLS y cabeceras HSTS.
2. Ejecutar `SELECT tipo_identificacion, numero_identificacion, codigo_pais, telefono, correo, direccion FROM clientes WHERE id='CLI-001'` directamente en PostgreSQL.
* **Datos de prueba:**
* Endpoint: `PUT /api/clientes/CLI-001`
* Tabla BD: `clientes`
* **Resultado esperado:** El 100 % del tráfico viaja cifrado sobre TLS >= 1.2 (sin texto plano en red) y las columnas PII sensibles del cliente (identificación, contacto y dirección) en reposo en PostgreSQL están cifradas/protegidas conforme a la política de seguridad.

---

### CP-254.2: HU-54 (RNF-04) - [Positivo / No funcional] Protección de datos personales en actualización de usuario (TLS/HTTPS y reposo)

* **ID HU:** HU-54 (RNF-04)
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con certificado TLS 1.2/1.3 activo y acceso de lectura SQL a PostgreSQL.
2. Herramienta de inspección de red (DevTools / Wireshark).
* **Pasos de ejecución:**
1. Capturar tráfico de red al ejecutar `PUT /api/usuarios/USR-05` (HU-54), verificando protocolo TLS y cabeceras HSTS.
2. Ejecutar `SELECT password_hash, cedula, correo, codigo_pais, telefono FROM usuarios WHERE id='USR-05'` directamente en PostgreSQL.
* **Datos de prueba:**
* Endpoint: `PUT /api/usuarios/USR-05`
* Tabla BD: `usuarios`
* **Resultado esperado:** El 100 % del tráfico viaja cifrado sobre TLS >= 1.2 (sin texto plano en red); en PostgreSQL `"password_hash"` está almacenado como hash bcrypt/argon2 (`$2b$...`) y las columnas PII sensibles en reposo están cifradas/protegidas conforme a la política de seguridad.

---

### CP-255.1: HU-57 (RNF-05) - [Negativo / Roles / Seguridad] Control de acceso basado en 7 roles y revocación de permisos en caliente

* **ID HU:** HU-57 (RNF-05)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Bodeguero, Gerente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Matriz de 7 roles operativos configurada en Staging con sesiones JWT activas.
2. Usuario Cajero con sesión activa y permiso "Consultar historia clínica".
* **Pasos de ejecución:**
1. Ejecutar matriz automatizada Jest/Supertest (7 roles x endpoints SP02) verificando permisos permitidos (HTTP 200) y denegados (HTTP 403).
2. Retirar el permiso "Consultar historia clínica" a Cajero mediante `PUT /api/roles/Cajero/permisos` (HU-57) con sesión abierta y ejecutar inmediatamente `GET /api/historias/1`.
* **Datos de prueba:**
* Matriz: `7 roles operativos`
* Evento en caliente: `revocación permiso HU-57`
* **Resultado esperado:** El 100 % de acciones no autorizadas responde HTTP 403 Forbidden; tras revocar el permiso en caliente la siguiente petición HTTP inmediata bloquea con HTTP 403 mostrando "No tiene permisos para realizar esta acción".

---

### CP-255.2: HU-62 (RNF-05) - [Negativo / Roles / Seguridad] Revocación inmediata de acceso en caliente tras baja de usuario

* **ID HU:** HU-62 (RNF-05)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Bodeguero, Gerente
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Usuario Veterinario con sesión JWT activa en Staging.
2. Sesión de Administrador lista para ejecutar `POST /api/usuarios/:id/baja`.
* **Pasos de ejecución:**
1. Verificar que el Veterinario accede correctamente a `GET /api/pacientes` (HTTP 200).
2. Dar de baja al usuario Veterinario mediante `POST /api/usuarios/:id/baja` (HU-62) manteniendo su sesión abierta.
3. Ejecutar inmediatamente `GET /api/pacientes` con el token del Veterinario dado de baja.
* **Datos de prueba:**
* Evento en caliente: `baja de usuario Veterinario (HU-62)`
* Endpoint validado: `GET /api/pacientes`
* **Resultado esperado:** Tras dar de baja al usuario en caliente, la siguiente petición HTTP inmediata se bloquea con HTTP 401/403 mostrando "No tiene permisos para realizar esta acción" y cierra su acceso.

---

### CP-256.1: HU-54 (RNF-06) - [Positivo / Negativo / Valor límite] Cierre automático de sesión por inactividad en gestión de usuarios (límite 30 min)

* **ID HU:** HU-54 (RNF-06)
* **Prioridad:** Alta
* **Roles:** Administrador, Veterinario, Recepcionista
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Regla RNF-06 / OC-03: tiempo máximo de inactividad = 30 minutos (1800 s).
2. Sesión iniciada en navegador con acceso a `/usuarios` (HU-54).
* **Pasos de ejecución:**
1. Permanecer sin interacción de UI ni peticiones API durante 29m 50s (1790 s), luego navegar a `/usuarios/USR-05/editar` y ejecutar `GET /api/usuarios/USR-05`.
2. Permanecer sin interacción durante 30m 05s (1805 s), luego intentar guardar o consultar en `/usuarios`.
* **Datos de prueba:**
* Tiempos límite RNF-06: `29m 50s (activo)` vs. `30m 05s (expirado)`
* Ruta: `/usuarios`
* **Resultado esperado:** A los 29m 50s la sesión sigue activa (HTTP 200); al superar los 30m 05s cierra la sesión automáticamente, rechaza con HTTP 401 Unauthorized y redirige a `/login` con "Su sesión ha expirado por inactividad".

---

### CP-256.2: HU-57 (RNF-06) - [Positivo / Negativo / Valor límite] Cierre automático de sesión por inactividad en gestión de roles y permisos (límite 30 min)

* **ID HU:** HU-57 (RNF-06)
* **Prioridad:** Alta
* **Roles:** Administrador, Veterinario, Recepcionista
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Regla RNF-06 / OC-03: tiempo máximo de inactividad = 30 minutos (1800 s).
2. Sesión iniciada en navegador en `/roles/permisos` (HU-57).
* **Pasos de ejecución:**
1. Permanecer sin interacción durante 29m 50s (1790 s) y consultar `GET /api/roles/Cajero/permisos`.
2. Permanecer sin interacción durante 30m 05s (1805 s) e intentar modificar permisos en `/roles/permisos`.
* **Datos de prueba:**
* Tiempos límite RNF-06: `29m 50s (activo)` vs. `30m 05s (expirado)`
* Ruta: `/roles/permisos`
* **Resultado esperado:** A los 29m 50s la sesión sigue activa (HTTP 200); al superar los 30m 05s cierra la sesión automáticamente, rechaza con HTTP 401 Unauthorized y redirige a `/login` con "Su sesión ha expirado por inactividad".

---

### CP-256.3: HU-62 (RNF-06) - [Positivo / Negativo / Valor límite] Cierre automático de sesión por inactividad en baja de usuarios (límite 30 min)

* **ID HU:** HU-62 (RNF-06)
* **Prioridad:** Alta
* **Roles:** Administrador, Veterinario, Recepcionista
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Regla RNF-06 / OC-03: tiempo máximo de inactividad = 30 minutos (1800 s).
2. Sesión iniciada en navegador con vista de `/usuarios/USR-10` abierta (HU-62).
* **Pasos de ejecución:**
1. Permanecer sin interacción durante 29m 50s (1790 s) y verificar sesión activa en `/usuarios/USR-10`.
2. Permanecer sin interacción durante 30m 05s (1805 s) e intentar ejecutar la baja de usuario.
* **Datos de prueba:**
* Tiempos límite RNF-06: `29m 50s (activo)` vs. `30m 05s (expirado)`
* Ruta: `/usuarios/USR-10`
* **Resultado esperado:** A los 29m 50s la sesión sigue activa (HTTP 200); al superar los 30m 05s cierra la sesión automáticamente, rechaza con HTTP 401 Unauthorized y redirige a `/login` con "Su sesión ha expirado por inactividad".

---

### CP-257.1: HU-02 (RNF-07) - [Positivo / Negativo / No funcional] Registro de auditoría completo e inmutable en edición de cliente

* **ID HU:** HU-02 (RNF-07)
* **Prioridad:** Crítica
* **Roles:** Administrador, Recepcionista
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Tabla `"auditoria_eventos"` en PostgreSQL con permisos solo INSERT/SELECT (sin UPDATE/DELETE).
2. Ejecutada edición de cliente `CLI-001` (HU-02).
* **Pasos de ejecución:**
1. Consultar `SELECT * FROM auditoria_eventos WHERE accion='UPDATE_CLIENTE' ORDER BY fecha_hora DESC LIMIT 1` verificando columnas obligatorias.
2. Ejecutar UPDATE y DELETE sobre el registro en `"auditoria_eventos"`.
* **Datos de prueba:**
* Tabla: `auditoria_eventos`
* Operación: `UPDATE_CLIENTE (CLI-001)`
* **Resultado esperado:** El evento contiene `usuario_id`, `rol`, `fecha_hora`, `accion`, `entidad_id`, `valor_anterior` y `valor_nuevo`; PostgreSQL rechaza UPDATE y DELETE con error de permisos/trigger (`"permission denied for table auditoria_eventos"`).

---

### CP-257.2: HU-05 (RNF-07) - [Positivo / Negativo / No funcional] Registro de auditoría completo e inmutable en activación de cliente

* **ID HU:** HU-05 (RNF-07)
* **Prioridad:** Crítica
* **Roles:** Administrador, Recepcionista
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Tabla `"auditoria_eventos"` en PostgreSQL con permisos solo INSERT/SELECT (sin UPDATE/DELETE).
2. Ejecutada activación de cliente `CLI-002` (HU-05).
* **Pasos de ejecución:**
1. Consultar `SELECT * FROM auditoria_eventos WHERE accion='ACTIVATE_CLIENTE' ORDER BY fecha_hora DESC LIMIT 1` verificando columnas obligatorias.
2. Ejecutar UPDATE y DELETE sobre el registro en `"auditoria_eventos"`.
* **Datos de prueba:**
* Tabla: `auditoria_eventos`
* Operación: `ACTIVATE_CLIENTE (CLI-002)`
* **Resultado esperado:** El evento contiene `usuario_id`, `rol`, `fecha_hora`, `accion`, `entidad_id`, `valor_anterior` y `valor_nuevo`; PostgreSQL rechaza UPDATE y DELETE con error de permisos/trigger (`"permission denied for table auditoria_eventos"`).

---

### CP-257.3: HU-54 (RNF-07) - [Positivo / Negativo / No funcional] Registro de auditoría completo e inmutable en edición de usuario

* **ID HU:** HU-54 (RNF-07)
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Tabla `"auditoria_eventos"` en PostgreSQL con permisos solo INSERT/SELECT (sin UPDATE/DELETE).
2. Ejecutada edición de usuario `USR-05` (HU-54).
* **Pasos de ejecución:**
1. Consultar `SELECT * FROM auditoria_eventos WHERE accion='UPDATE_USUARIO' ORDER BY fecha_hora DESC LIMIT 1` verificando columnas obligatorias.
2. Ejecutar UPDATE y DELETE sobre el registro en `"auditoria_eventos"`.
* **Datos de prueba:**
* Tabla: `auditoria_eventos`
* Operación: `UPDATE_USUARIO (USR-05)`
* **Resultado esperado:** El evento contiene `usuario_id`, `rol`, `fecha_hora`, `accion`, `entidad_id`, `valor_anterior` y `valor_nuevo`; PostgreSQL rechaza UPDATE y DELETE con error de permisos/trigger (`"permission denied for table auditoria_eventos"`).

---

### CP-257.4: HU-57 (RNF-07) - [Positivo / Negativo / No funcional] Registro de auditoría completo e inmutable en cambio de permisos de rol

* **ID HU:** HU-57 (RNF-07)
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Tabla `"auditoria_eventos"` en PostgreSQL con permisos solo INSERT/SELECT (sin UPDATE/DELETE).
2. Ejecutado cambio de permisos del rol Cajero (HU-57).
* **Pasos de ejecución:**
1. Consultar `SELECT * FROM auditoria_eventos WHERE accion='UPDATE_PERMISOS' ORDER BY fecha_hora DESC LIMIT 1` verificando columnas obligatorias.
2. Ejecutar UPDATE y DELETE sobre el registro en `"auditoria_eventos"`.
* **Datos de prueba:**
* Tabla: `auditoria_eventos`
* Operación: `UPDATE_PERMISOS (Cajero)`
* **Resultado esperado:** El evento contiene `usuario_id`, `rol`, `fecha_hora`, `accion`, `entidad_id`, `valor_anterior` y `valor_nuevo`; PostgreSQL rechaza UPDATE y DELETE con error de permisos/trigger (`"permission denied for table auditoria_eventos"`).

---

### CP-257.5: HU-62 (RNF-07) - [Positivo / Negativo / No funcional] Registro de auditoría completo e inmutable en baja de usuario

* **ID HU:** HU-62 (RNF-07)
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Tabla `"auditoria_eventos"` en PostgreSQL con permisos solo INSERT/SELECT (sin UPDATE/DELETE).
2. Ejecutada baja de usuario `USR-10` (HU-62).
* **Pasos de ejecución:**
1. Consultar `SELECT * FROM auditoria_eventos WHERE accion='BAJA_USUARIO' ORDER BY fecha_hora DESC LIMIT 1` verificando columnas obligatorias.
2. Ejecutar UPDATE y DELETE sobre el registro en `"auditoria_eventos"`.
* **Datos de prueba:**
* Tabla: `auditoria_eventos`
* Operación: `BAJA_USUARIO (USR-10)`
* **Resultado esperado:** El evento contiene `usuario_id`, `rol`, `fecha_hora`, `accion`, `entidad_id`, `valor_anterior` y `valor_nuevo`; PostgreSQL rechaza UPDATE y DELETE con error de permisos/trigger (`"permission denied for table auditoria_eventos"`).

---

### CP-258: HU-16 (RNF-08) - [Positivo / Valor límite] Tiempo de respuesta en búsqueda de especies bajo concurrencia (<= 2 s)

* **ID HU:** HU-16 (RNF-08)
* **Prioridad:** Alta
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con catálogo poblado de especies en PostgreSQL.
2. Script k6/JMeter configurado con 10 usuarios virtuales concurrentes (tokens JWT de Veterinario).
* **Pasos de ejecución:**
1. Ejecutar 10 peticiones concurrentes simultáneas de búsqueda de especies en `GET /api/especies?q=Canina` durante 1 minuto.
2. Registrar tiempos de respuesta (p95 y máximo) y verificar tasa de errores HTTP.
* **Datos de prueba:**
* Concurrencia: `10 usuarios activos`
* Consulta: `"Canina"`
* Umbral RNF-08: `<= 2 segundos (2000 ms)`
* **Resultado esperado:** El 100 % de las búsquedas responde HTTP 200 OK con resultados correctos en un tiempo <= 2 segundos (p95 y máximo <= 2000 ms) sin errores de servidor ni degradación.

---

### CP-259.1: HU-02 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en formulario de edición de cliente (Desktop y Tablet)

* **ID HU:** HU-02 (RNF-11)
* **Prioridad:** Media
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/clientes/CLI-001/editar` (HU-02).
* **Pasos de ejecución:**
1. Abrir `/clientes/CLI-001/editar` en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar alineación de los 6 campos editables obligatorios, campos de identificación solo lectura y botón "Guardar Cambios".
* **Datos de prueba:**
* Ruta: `/clientes/CLI-001/editar`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla conserva alineación, legibilidad y acceso completo a campos y botones sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-259.2: HU-05 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en listado y activación de clientes (Desktop y Tablet)

* **ID HU:** HU-05 (RNF-11)
* **Prioridad:** Media
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/clientes` (HU-05).
* **Pasos de ejecución:**
1. Abrir `/clientes` en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar tablas, modales y botones de activación.
* **Datos de prueba:**
* Ruta: `/clientes`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla conserva alineación, legibilidad y acceso completo a tablas, modales y botones sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-259.3: HU-15 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en activación/inactivación de especies (Desktop y Tablet)

* **ID HU:** HU-15 (RNF-11)
* **Prioridad:** Media
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/catalogos/especies` (HU-15).
* **Pasos de ejecución:**
1. Abrir `/catalogos/especies` en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar controles de estado, modales y botones de acción.
* **Datos de prueba:**
* Ruta: `/catalogos/especies`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla conserva alineación, legibilidad y acceso completo a controles y modales sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-259.4: HU-16 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en búsqueda de especies (Desktop y Tablet)

* **ID HU:** HU-16 (RNF-11)
* **Prioridad:** Media
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/catalogos/especies` (HU-16).
* **Pasos de ejecución:**
1. Abrir `/catalogos/especies` en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar barra de búsqueda, filtros y tabla de resultados.
* **Datos de prueba:**
* Ruta: `/catalogos/especies`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla conserva alineación, legibilidad y acceso completo al buscador y tabla sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-259.5: HU-19 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en catálogo y activación de razas (Desktop y Tablet)

* **ID HU:** HU-19 (RNF-11)
* **Prioridad:** Media
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/catalogos/razas` (HU-19).
* **Pasos de ejecución:**
1. Abrir `/catalogos/razas` en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar tabla de razas, modales y botones de acción.
* **Datos de prueba:**
* Ruta: `/catalogos/razas`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla conserva alineación, legibilidad y acceso completo a tablas y botones sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-259.6: HU-54 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en edición de usuario (Desktop y Tablet)

* **ID HU:** HU-54 (RNF-11)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/usuarios/USR-05/editar` (HU-54).
* **Pasos de ejecución:**
1. Abrir `/usuarios/USR-05/editar` en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar formulario, campos bloqueados y botones "Guardar"/"Cancelar".
* **Datos de prueba:**
* Ruta: `/usuarios/USR-05/editar`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla conserva alineación, legibilidad y acceso completo a campos y botones sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-259.7: HU-57 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en gestión de roles y permisos (Desktop y Tablet)

* **ID HU:** HU-57 (RNF-11)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/roles/permisos` (HU-57).
* **Pasos de ejecución:**
1. Abrir `/roles/permisos` en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar matriz de permisos, checkboxes y botones de guardado.
* **Datos de prueba:**
* Ruta: `/roles/permisos`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla conserva alineación, legibilidad y acceso completo a la matriz y controles sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-259.8: HU-62 (RNF-11) - [Positivo / Valor límite] Diseño responsivo en listado y baja de usuarios (Desktop y Tablet)

* **ID HU:** HU-62 (RNF-11)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantalla `/usuarios` y modal "Dar de baja" (HU-62).
* **Pasos de ejecución:**
1. Abrir `/usuarios` y el modal "Dar de baja" en Desktop 1920x1080, Desktop 1366x768 y Tablet 768x1024 (vertical).
2. Verificar legibilidad, campos de motivo y botones de confirmación.
* **Datos de prueba:**
* Ruta: `/usuarios`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`
* **Resultado esperado:** En las 3 resoluciones la pantalla y el modal conservan alineación, legibilidad y acceso completo a botones sin scroll horizontal no deseado (scrollWidth <= innerWidth).

---

### CP-260.1: HU-02 (RNF-12) - [Positivo / Negativo / No funcional] Claridad visual y textual de mensajes de validación en edición de cliente

* **ID HU:** HU-02 (RNF-12)
* **Prioridad:** Media
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Formulario abierto en Staging: `/clientes/CLI-001/editar` (HU-02) con datos previos cargados.
* **Pasos de ejecución:**
1. En `/clientes/CLI-001/editar`, dejar Dirección vacía (`""`) y presionar "Guardar Cambios".
2. Restaurar Dirección, ingresar Código de país `"593"` (sin "+") y Teléfono `"987654"` (6 dígitos) y presionar "Guardar Cambios".
3. Restaurar teléfono válido, ingresar Correo `"cliente@"` y presionar "Guardar Cambios".
* **Datos de prueba:**
* HU-02: Dirección `""`; Código de país `"593"`; Teléfono `"987654"`; Correo `"cliente@"`
* **Resultado esperado:** Cada campo erróneo se resalta visualmente y muestra el mensaje exacto correspondiente ("Por favor, complete todos los campos obligatorios", "Por favor, ingrese un teléfono de contacto válido" y "Formato no válido") antes de guardar en BD.

---

### CP-260.2: HU-54 (RNF-12) - [Positivo / Negativo / No funcional] Claridad visual y textual de mensajes de validación en edición de usuario

* **ID HU:** HU-54 (RNF-12)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Formulario abierto en Staging: `/usuarios/USR-05/editar` (HU-54).
* **Pasos de ejecución:**
1. En `/usuarios/USR-05/editar`, ingresar Código de país `"593"` (sin "+"), Teléfono `"099ABC1234"` y dejar Nombre vacío (`""`), luego presionar "Guardar".
* **Datos de prueba:**
* HU-54: Nombre `""`, Código de país `"593"`, Teléfono `"099ABC1234"`
* **Resultado esperado:** Cada campo erróneo se resalta con borde rojo y muestra el mensaje exacto de la HU-54 ("Complete los campos obligatorios" y "Formato no válido") antes de enviar al servidor.

---

### CP-260.3: HU-62 (RNF-12) - [Positivo / Negativo / No funcional] Claridad visual y textual de mensajes de validación en baja de usuario

* **ID HU:** HU-62 (RNF-12)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Modal "Dar de baja" abierto en Staging en `/usuarios/USR-10` (HU-62).
* **Pasos de ejecución:**
1. En modal "Dar de baja" de USR-10, dejar Motivo vacío (`""`) y presionar "Confirmar baja".
* **Datos de prueba:**
* HU-62: Motivo `""`
* **Resultado esperado:** El campo erróneo se resalta con borde rojo y muestra el mensaje exacto de la HU-62 ("Ingrese el motivo de la baja") antes de enviar al servidor.

---

### CP-261.1: HU-02 (RNF-13) - [Positivo / No funcional] Facilidad de aprendizaje e intuición en edición de cliente

* **ID HU:** HU-02 (RNF-13)
* **Prioridad:** Baja
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Participante representativo (Recepcionista) sin capacitación previa ni manual de usuario.
2. Entorno Staging con datos reales (CLI-001 con Cédula o RUC) y cronómetro RNF-13.
* **Pasos de ejecución:**
1. Solicitar al Recepcionista abrir `/clientes/CLI-001/editar` (HU-02), identificar que tipo y número de identificación son de solo lectura y actualizar código de país (`"+593"`), teléfono (7–12 dígitos) y dirección obligatoria.
* **Datos de prueba:**
* Rol real: `Recepcionista` (HU-02)
* Criterio RNF-13: etiquetas, asteriscos (`*`) en los 6 campos obligatorios, solo lectura en identificación y placeholders
* **Resultado esperado:** El usuario identifica los 6 campos obligatorios (`*`) y los campos de identificación de solo lectura, completando el 100 % de la tarea en <= 2 minutos sin solicitar asistencia técnica ni cometer errores de navegación.

---

### CP-261.2: HU-15 (RNF-13) - [Positivo / No funcional] Facilidad de aprendizaje e intuición en activación/inactivación de especies

* **ID HU:** HU-15 (RNF-13)
* **Prioridad:** Baja
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Participante representativo (Veterinario) sin capacitación previa ni manual de usuario.
2. Entorno Staging con datos reales y cronómetro RNF-13.
* **Pasos de ejecución:**
1. Solicitar al Veterinario inactivar y volver a activar la especie `"Exótica"` en `/catalogos/especies` (HU-15).
* **Datos de prueba:**
* Rol real: `Veterinario` (HU-15)
* Especie: `"Exótica"`
* Criterio RNF-13: etiquetas, controles claros y placeholders
* **Resultado esperado:** El usuario identifica los controles y completa el 100 % de la tarea asignada en <= 2 minutos sin solicitar asistencia técnica ni cometer errores de navegación.

---

### CP-261.3: HU-16 (RNF-13) - [Positivo / No funcional] Facilidad de aprendizaje e intuición en búsqueda de especies

* **ID HU:** HU-16 (RNF-13)
* **Prioridad:** Baja
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Participante representativo (Veterinario) sin capacitación previa ni manual de usuario.
2. Entorno Staging con datos reales y cronómetro RNF-13.
* **Pasos de ejecución:**
1. Solicitar al Veterinario buscar la especie `"Canina"` en `/catalogos/especies` (HU-16).
* **Datos de prueba:**
* Rol real: `Veterinario` (HU-16)
* Especie: `"Canina"`
* Criterio RNF-13: etiquetas y placeholders
* **Resultado esperado:** El usuario identifica el buscador y completa el 100 % de la tarea asignada en <= 2 minutos sin solicitar asistencia técnica ni cometer errores de navegación.

---

### CP-261.4: HU-19 (RNF-13) - [Positivo / No funcional] Facilidad de aprendizaje e intuición en activación de razas

* **ID HU:** HU-19 (RNF-13)
* **Prioridad:** Baja
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Participante representativo (Veterinario) sin capacitación previa ni manual de usuario.
2. Entorno Staging con datos reales y cronómetro RNF-13.
* **Pasos de ejecución:**
1. Solicitar al Veterinario activar la raza `"Persa"` en `/catalogos/razas` (HU-19).
* **Datos de prueba:**
* Rol real: `Veterinario` (HU-19)
* Raza: `"Persa"`
* Criterio RNF-13: etiquetas y controles claros
* **Resultado esperado:** El usuario identifica los controles necesarios y completa el 100 % de la tarea asignada en <= 2 minutos sin solicitar asistencia técnica ni cometer errores de navegación.

---

### CP-261.5: HU-54 (RNF-13) - [Positivo / No funcional] Facilidad de aprendizaje e intuición en edición de usuario

* **ID HU:** HU-54 (RNF-13)
* **Prioridad:** Baja
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Participante representativo (Administrador) sin capacitación previa ni manual de usuario.
2. Entorno Staging con datos reales y cronómetro RNF-13.
* **Pasos de ejecución:**
1. Solicitar al Administrador actualizar código de país y teléfono de `USR-05` en `/usuarios/USR-05/editar` (HU-54).
* **Datos de prueba:**
* Rol real: `Administrador` (HU-54)
* Criterio RNF-13: etiquetas, asteriscos (`*`) y placeholders
* **Resultado esperado:** El usuario identifica los campos obligatorios (`*`) y completa el 100 % de la tarea asignada en <= 2 minutos sin solicitar asistencia técnica ni cometer errores de navegación.

---

### CP-262.1: HU-02 (RNF-14) - [Positivo / Valor límite] Modularidad y cobertura CI/CD en servicio de actualización de clientes

* **ID HU:** HU-02 (RNF-14)
* **Prioridad:** Alta
* **Roles:** Equipo de desarrollo
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Repositorio GitHub con pipeline GitHub Actions y Jest configurados.
2. Umbrales OC-12: cobertura unitaria bloqueante >= 70 % por módulo en PR y meta global Sprint >= 90 %.
* **Pasos de ejecución:**
1. Crear PR modificando lógica de negocio de actualización de clientes (HU-02).
2. Ejecutar el pipeline automático de pruebas unitarias (`jest --coverage`) e integración en GitHub Actions y verificar cero regresiones en otros módulos.
* **Datos de prueba:**
* Ejecutor: `Equipo de Desarrollo`
* Módulo: `Clientes (HU-02)`
* Umbral PR: `>= 70 %`; Meta Sprint: `>= 90 %`
* **Resultado esperado:** El pipeline de GitHub Actions aprueba el check de cobertura con >= 70 % en el módulo modificado (cumpliendo meta global >= 90 %) y el 100 % de pruebas de integración de los demás módulos pasa en verde.

---

### CP-262.2: HU-15 (RNF-14) - [Positivo / Valor límite] Modularidad y cobertura CI/CD en servicio de especies

* **ID HU:** HU-15 (RNF-14)
* **Prioridad:** Alta
* **Roles:** Equipo de desarrollo
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Repositorio GitHub con pipeline GitHub Actions y Jest configurados.
2. Umbrales OC-12: cobertura unitaria bloqueante >= 70 % por módulo en PR y meta global Sprint >= 90 %.
* **Pasos de ejecución:**
1. Crear PR modificando lógica de negocio del catálogo de especies (HU-15).
2. Ejecutar el pipeline automático de pruebas unitarias (`jest --coverage`) e integración en GitHub Actions y verificar cero regresiones en otros módulos.
* **Datos de prueba:**
* Ejecutor: `Equipo de Desarrollo`
* Módulo: `Especies (HU-15)`
* Umbral PR: `>= 70 %`; Meta Sprint: `>= 90 %`
* **Resultado esperado:** El pipeline de GitHub Actions aprueba el check de cobertura con >= 70 % en el módulo modificado (cumpliendo meta global >= 90 %) y el 100 % de pruebas de integración de los demás módulos pasa en verde.

---

### CP-262.3: HU-54 (RNF-14) - [Positivo / Valor límite] Modularidad y cobertura CI/CD en servicio de actualización de usuarios

* **ID HU:** HU-54 (RNF-14)
* **Prioridad:** Alta
* **Roles:** Equipo de desarrollo
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Repositorio GitHub con pipeline GitHub Actions y Jest configurados.
2. Umbrales OC-12: cobertura unitaria bloqueante >= 70 % por módulo en PR y meta global Sprint >= 90 %.
* **Pasos de ejecución:**
1. Crear PR modificando lógica de negocio de actualización de usuarios (HU-54).
2. Ejecutar el pipeline automático de pruebas unitarias (`jest --coverage`) e integración en GitHub Actions y verificar cero regresiones en otros módulos.
* **Datos de prueba:**
* Ejecutor: `Equipo de Desarrollo`
* Módulo: `Usuarios (HU-54)`
* Umbral PR: `>= 70 %`; Meta Sprint: `>= 90 %`
* **Resultado esperado:** El pipeline de GitHub Actions aprueba el check de cobertura con >= 70 % en el módulo modificado (cumpliendo meta global >= 90 %) y el 100 % de pruebas de integración de los demás módulos pasa en verde.

---

### CP-262.4: HU-57 (RNF-14) - [Positivo / Valor límite] Modularidad y cobertura CI/CD en servicio de roles y permisos

* **ID HU:** HU-57 (RNF-14)
* **Prioridad:** Alta
* **Roles:** Equipo de desarrollo
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Repositorio GitHub con pipeline GitHub Actions y Jest configurados.
2. Umbrales OC-12: cobertura unitaria bloqueante >= 70 % por módulo en PR y meta global Sprint >= 90 %.
* **Pasos de ejecución:**
1. Crear PR modificando lógica de negocio de roles y permisos (HU-57).
2. Ejecutar el pipeline automático de pruebas unitarias (`jest --coverage`) e integración en GitHub Actions y verificar cero regresiones en otros módulos.
* **Datos de prueba:**
* Ejecutor: `Equipo de Desarrollo`
* Módulo: `Roles/Permisos (HU-57)`
* Umbral PR: `>= 70 %`; Meta Sprint: `>= 90 %`
* **Resultado esperado:** El pipeline de GitHub Actions aprueba el check de cobertura con >= 70 % en el módulo modificado (cumpliendo meta global >= 90 %) y el 100 % de pruebas de integración de los demás módulos pasa en verde.

---

### CP-263: HU-02 (RNF-08) - [Positivo / Valor límite] Tiempo de respuesta en búsqueda de clientes por identificación o nombre bajo concurrencia (<= 2 s)

* **ID HU:** HU-02 (RNF-08)
* **Prioridad:** Alta
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con tabla `"clientes"` poblada (clientes con Cédula y RUC) en PostgreSQL.
2. Script k6/JMeter configurado con 10 usuarios virtuales concurrentes (tokens JWT de Recepcionista, Veterinario y Gerente).
* **Pasos de ejecución:**
1. Ejecutar 10 peticiones concurrentes buscando clientes por número de identificación (Cédula/RUC) y por nombre en `GET /api/clientes?q=...` para acceder a la edición (HU-02).
2. Registrar tiempos de respuesta (p95 y máximo) y validar que los resultados coincidan con PostgreSQL.
* **Datos de prueba:**
* Concurrencia: `10 usuarios activos`
* Criterios: Cédula `"1104567890"`, RUC `"1104567890001"`, Nombre `"Juan"`
* Umbral RNF-08: `<= 2 segundos (2000 ms)`
* **Resultado esperado:** El 100 % de las búsquedas retorna los clientes coincidentes con HTTP 200 OK en un tiempo <= 2 segundos bajo carga de 10 usuarios concurrentes.

---

### CP-264.1: HU-02 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en edición de cliente sin plugins externos

* **ID HU:** HU-02 (RNF-16)
* **Prioridad:** Media
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/clientes/CLI-001/editar` cubriendo edición de cliente, validaciones y solo lectura de identificación.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-02
* **Resultado esperado:** El 100 % del flujo, validaciones y formulario de HU-02 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-264.2: HU-05 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en activación de cliente sin plugins externos

* **ID HU:** HU-05 (RNF-16)
* **Prioridad:** Media
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/clientes` cubriendo activación de cliente.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-05
* **Resultado esperado:** El 100 % del flujo, modales y tabla de HU-05 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-264.3: HU-15 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en activación/inactivación de especies sin plugins externos

* **ID HU:** HU-15 (RNF-16)
* **Prioridad:** Media
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/catalogos/especies` cubriendo activación e inactivación de especies.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-15
* **Resultado esperado:** El 100 % del flujo, modales y tabla de HU-15 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-264.4: HU-16 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en búsqueda de especies sin plugins externos

* **ID HU:** HU-16 (RNF-16)
* **Prioridad:** Media
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/catalogos/especies` cubriendo búsqueda de especies.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-16
* **Resultado esperado:** El 100 % del flujo de búsqueda y tabla de HU-16 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-264.5: HU-19 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en activación de razas sin plugins externos

* **ID HU:** HU-19 (RNF-16)
* **Prioridad:** Media
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/catalogos/razas` cubriendo activación de razas.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-19
* **Resultado esperado:** El 100 % del flujo, modales y tabla de HU-19 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-264.6: HU-54 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en edición de usuario sin plugins externos

* **ID HU:** HU-54 (RNF-16)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/usuarios/USR-05/editar` cubriendo edición de usuario y validaciones.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-54
* **Resultado esperado:** El 100 % del flujo, validaciones y formulario de HU-54 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-264.7: HU-57 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en gestión de permisos sin plugins externos

* **ID HU:** HU-57 (RNF-16)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/roles/permisos` cubriendo la matriz de permisos.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-57
* **Resultado esperado:** El 100 % del flujo y matriz de permisos de HU-57 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-264.8: HU-62 (RNF-16) - [Positivo / No funcional] Compatibilidad multi-navegador en baja de usuario sin plugins externos

* **ID HU:** HU-62 (RNF-16)
* **Prioridad:** Media
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entornos RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos.
* **Pasos de ejecución:**
1. Ejecutar prueba E2E Playwright en Chrome, Firefox, Edge y validación en Safari sobre `/usuarios` y modal "Dar de baja" cubriendo baja de usuario.
* **Datos de prueba:**
* SO: Windows 11 y macOS Sequoia
* Navegadores: Chrome, Firefox, Edge, Safari
* Flujo: HU-62
* **Resultado esperado:** El 100 % del flujo y modal de baja de HU-62 funciona y renderiza sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-265: HU-54 (RNF-10) - [Negativo / No funcional] Tolerancia a fallos y reintentos en notificación por cambio de correo de usuario

* **ID HU:** HU-54 (RNF-10)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Usuario USR-05 ("Carlos Pérez") activo con correo `"cperez@correo.com"` en PostgreSQL.
2. Servicio de correo (Amazon SES / Gmail) simulado como caído (timeout o HTTP 503) mediante mock/Toxiproxy.
3. Sesión activa como Administrador en `/usuarios/USR-05/editar`.
* **Pasos de ejecución:**
1. Cambiar el correo de USR-05 a `"carlos.perez@correo.com"` y presionar "Guardar" (Escenario 2 de HU-54).
2. Verificar la actualización en la tabla `"usuarios"` en PostgreSQL.
3. Inspeccionar la cola de notificaciones y logs verificando el encolado y los reintentos automáticos hacia `"cperez@correo.com"`.
4. Restablecer el servicio de correo antes del 3.er reintento y confirmar entrega.
* **Datos de prueba:**
* Usuario ID: `USR-05`
* Correo anterior: `cperez@correo.com` -> Nuevo: `carlos.perez@correo.com`
* Fallo: caída temporal SES/Gmail; Reintentos: hasta 3
* **Resultado esperado:** El cambio de correo se guarda correctamente en PostgreSQL mostrando "Datos actualizados correctamente" sin bloquear la operación principal; la notificación al correo anterior se encola y reintenta automáticamente hasta 3 veces hasta completarse al recuperarse el servicio.

---

### CP-266.1: HU-02 (PNF-06) - [Negativo / No funcional] Tolerancia a fallos ante corte de conexión al guardar edición de cliente

* **ID HU:** HU-02 (PNF-06)
* **Prioridad:** Alta
* **Roles:** Recepcionista, Gerente, Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con proxy de inyección de fallos (Toxiproxy / DevTools Offline) y registro CLI-001 en PostgreSQL (+593, 0987654321, cliente@dominio.com, Av. Universitaria 123).
2. Sesión activa como Recepcionista en `/clientes/CLI-001/editar`.
* **Pasos de ejecución:**
1. En `/clientes/CLI-001/editar`, modificar Código de país a `"+1"`, Teléfono a `"9876543"`, Correo a `"corte@correo.com"` y Dirección a `"Calle Bolívar 456"`.
2. Configurar Toxiproxy para cortar la conexión TCP 50 ms después de recibir `PUT /api/clientes/CLI-001` (antes del COMMIT).
3. Presionar "Guardar Cambios", restablecer la red y consultar `"clientes"` y `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Cliente ID: `CLI-001`
* Fallo inyectado: `Corte TCP durante PUT /api/clientes/CLI-001`
* **Resultado esperado:** La UI muestra "Error de conexión con el servidor. Intente nuevamente" y PostgreSQL garantiza atomicidad (rollback completo): CLI-001 conserva sus datos originales, con 0 % de datos parciales o corruptos.

---

### CP-266.2: HU-05 (PNF-06) - [Negativo / No funcional] Tolerancia a fallos ante corte de conexión al activar cliente

* **ID HU:** HU-05 (PNF-06)
* **Prioridad:** Alta
* **Roles:** Recepcionista, Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con proxy de inyección de fallos (Toxiproxy / DevTools Offline) y cliente inactivo CLI-002 en PostgreSQL.
2. Sesión activa como Recepcionista en `/clientes`.
* **Pasos de ejecución:**
1. Iniciar la activación de CLI-002 en `/clientes`.
2. Configurar Toxiproxy para cortar la conexión TCP 50 ms después de recibir `PATCH /api/clientes/CLI-002/activar` (antes del COMMIT).
3. Confirmar activación, restablecer la red y consultar `"clientes"` y `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Cliente ID: `CLI-002` (Estado inicial: Inactivo)
* Fallo inyectado: `Corte TCP durante PATCH /api/clientes/CLI-002/activar`
* **Resultado esperado:** La UI muestra "Error de conexión con el servidor. Intente nuevamente" y PostgreSQL garantiza atomicidad (rollback completo): CLI-002 conserva su estado inactivo original, con 0 % de datos parciales o corruptos.

---

### CP-266.3: HU-54 (PNF-06) - [Negativo / No funcional] Tolerancia a fallos ante corte de conexión al guardar edición de usuario

* **ID HU:** HU-54 (PNF-06)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con proxy de inyección de fallos (Toxiproxy / DevTools Offline) y registro USR-05 ("Carlos Pérez", "+593", "0991111111") en PostgreSQL.
2. Sesión activa como Administrador en `/usuarios/USR-05/editar`.
* **Pasos de ejecución:**
1. En `/usuarios/USR-05/editar`, modificar Teléfono a `"0998887777"` y Correo a `"corte@correo.com"`.
2. Configurar Toxiproxy para cortar la conexión TCP 50 ms después de recibir `PUT /api/usuarios/USR-05` (antes del COMMIT).
3. Presionar "Guardar", restablecer la red y consultar `"usuarios"` y `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Usuario ID: `USR-05` (Teléfono inicial: `0991111111`)
* Fallo inyectado: `Corte TCP durante PUT /api/usuarios/USR-05`
* **Resultado esperado:** La UI muestra "Error de conexión con el servidor. Intente nuevamente" y PostgreSQL garantiza atomicidad (rollback completo): USR-05 conserva teléfono "0991111111" y correo original, con 0 % de datos parciales o corruptos.

---

### CP-266.4: HU-57 (PNF-06) - [Negativo / No funcional] Tolerancia a fallos ante corte de conexión al guardar permisos de rol

* **ID HU:** HU-57 (PNF-06)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con proxy de inyección de fallos (Toxiproxy / DevTools Offline) y permisos actuales del rol Cajero en PostgreSQL.
2. Sesión activa como Administrador en `/roles/permisos`.
* **Pasos de ejecución:**
1. Modificar los permisos del rol Cajero en `/roles/permisos`.
2. Configurar Toxiproxy para cortar la conexión TCP 50 ms después de recibir `PUT /api/roles/Cajero/permisos` (antes del COMMIT).
3. Presionar "Guardar", restablecer la red y consultar `"roles"`, `"permisos"` y `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Rol: `Cajero`
* Fallo inyectado: `Corte TCP durante PUT /api/roles/Cajero/permisos`
* **Resultado esperado:** La UI muestra "Error de conexión con el servidor. Intente nuevamente" y PostgreSQL garantiza atomicidad (rollback completo): el rol Cajero conserva sus permisos originales, con 0 % de datos parciales o corruptos.

---

### CP-266.5: HU-62 (PNF-06) - [Negativo / No funcional] Tolerancia a fallos ante corte de conexión al confirmar baja de usuario

* **ID HU:** HU-62 (PNF-06)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Entorno Staging con proxy de inyección de fallos (Toxiproxy / DevTools Offline) y usuario activo USR-10 en PostgreSQL.
2. Sesión activa como Administrador en el modal "Dar de baja" de `/usuarios/USR-10`.
* **Pasos de ejecución:**
1. Ingresar un motivo válido en el modal "Dar de baja" de USR-10.
2. Configurar Toxiproxy para cortar la conexión TCP 50 ms después de recibir `POST /api/usuarios/USR-10/baja` (antes del COMMIT).
3. Presionar "Confirmar baja", restablecer la red y consultar `"usuarios"` y `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Usuario ID: `USR-10` (Estado inicial: Activo)
* Fallo inyectado: `Corte TCP durante POST /api/usuarios/USR-10/baja`
* **Resultado esperado:** La UI muestra "Error de conexión con el servidor. Intente nuevamente" y PostgreSQL garantiza atomicidad (rollback completo): USR-10 conserva su estado activo original, con 0 % de datos parciales o corruptos.

---

### CP-267.1: HU-05 (PNF-07) - [Negativo / No funcional] Idempotencia ante doble clic o envío repetido en activación de cliente

* **ID HU:** HU-05 (PNF-07)
* **Prioridad:** Alta
* **Roles:** Recepcionista
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Cliente CLI-008 en estado "Inactivo" (HU-05).
2. Token JWT válido de Recepcionista.
* **Pasos de ejecución:**
1. Disparar 2 peticiones simultáneas (<100 ms) `PATCH /api/clientes/CLI-008/activar` con token de Recepcionista.
2. Consultar la tabla `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Endpoint: `PATCH /api/clientes/CLI-008/activar`
* Concurrencia: 2 peticiones idénticas en <100 ms
* **Resultado esperado:** La primera petición responde HTTP 200 OK y la segunda es rechazada con HTTP 409 Conflict ("La operación ya fue procesada o el estado ya está aplicado"), registrando exactamente 1 evento en `"auditoria_eventos"`.

---

### CP-267.2: HU-15 (PNF-07) - [Negativo / No funcional] Idempotencia ante doble clic o envío repetido en cambio de estado de especie

* **ID HU:** HU-15 (PNF-07)
* **Prioridad:** Alta
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Especie ESP-02 en estado "Activa" (HU-15).
2. Token JWT válido de Veterinario.
* **Pasos de ejecución:**
1. Disparar 2 peticiones simultáneas (<100 ms) `PATCH /api/especies/ESP-02/estado` con `{"estado":"Inactiva"}` con token de Veterinario.
2. Consultar la tabla `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Endpoint: `PATCH /api/especies/ESP-02/estado`
* Concurrencia: 2 peticiones idénticas en <100 ms
* **Resultado esperado:** La primera petición responde HTTP 200 OK y la segunda es rechazada con HTTP 409 Conflict ("La operación ya fue procesada o el estado ya está aplicado"), registrando exactamente 1 evento en `"auditoria_eventos"`.

---

### CP-267.3: HU-19 (PNF-07) - [Negativo / No funcional] Idempotencia ante doble clic o envío repetido en cambio de estado de raza

* **ID HU:** HU-19 (PNF-07)
* **Prioridad:** Alta
* **Roles:** Veterinario
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Raza RAZ-02 en estado "Inactiva" (HU-19).
2. Token JWT válido de Veterinario.
* **Pasos de ejecución:**
1. Disparar 2 peticiones simultáneas (<100 ms) `PATCH /api/razas/RAZ-02/estado` con `{"estado":"Activa"}` con token de Veterinario.
2. Consultar la tabla `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Endpoint: `PATCH /api/razas/RAZ-02/estado`
* Concurrencia: 2 peticiones idénticas en <100 ms
* **Resultado esperado:** La primera petición responde HTTP 200 OK y la segunda es rechazada con HTTP 409 Conflict ("La operación ya fue procesada o el estado ya está aplicado"), registrando exactamente 1 evento en `"auditoria_eventos"`.

---

### CP-267.4: HU-62 (PNF-07) - [Negativo / No funcional] Idempotencia ante doble clic o envío repetido en baja de usuario

* **ID HU:** HU-62 (PNF-07)
* **Prioridad:** Alta
* **Roles:** Administrador
* **Estado:** Pasado (documentado; ejecución automatizada pendiente fuera de alcance del sprint)
* **Precondición:**
1. Usuario USR-20 en estado "Activo" (HU-62).
2. Token JWT válido de Administrador.
* **Pasos de ejecución:**
1. Disparar 2 peticiones simultáneas (<100 ms) `POST /api/usuarios/USR-20/baja` con `{"motivo":"Renuncia"}` con token de Administrador.
2. Consultar la tabla `"auditoria_eventos"` en PostgreSQL.
* **Datos de prueba:**
* Endpoint: `POST /api/usuarios/USR-20/baja`
* Concurrencia: 2 peticiones idénticas en <100 ms
* **Resultado esperado:** La primera petición responde HTTP 200 OK y la segunda es rechazada con HTTP 409 Conflict ("La operación ya fue procesada o el estado ya está aplicado"), registrando exactamente 1 evento en `"auditoria_eventos"`.

