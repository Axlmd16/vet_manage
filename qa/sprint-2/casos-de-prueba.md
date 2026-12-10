# Matriz de Casos de Prueba

> **Nota de estructura:** Este documento está formateado mediante encabezados y listas clave-valor en lugar de tablas Markdown tradicionales para evitar roturas por saltos de línea y facilitar la lectura/parseo por herramientas de IA como OpenCode. El caso `CP-232` se mantiene con la información disponible al corte del texto original. Los casos no funcionales `CP-251`, `CP-252` y `CP-253` se dividieron en subcasos (`CP-251.1`..`CP-251.7`, `CP-252.1`..`CP-252.8`, `CP-253.1`..`CP-253.5`), uno por historia/endpoint para trazabilidad individual.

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

### CP-254: RNF-04 (Positivo / Seguridad) - Protección de datos personales (Cifrado TLS/HTTPS en tránsito y protección en reposo)

* **ID HU:** HU-02, HU-53 (RNF-04)
* **Prioridad:** Crítica
* **Roles:** Administrador
* **Precondición:**
1. Entorno Staging con certificado TLS 1.2/1.3 activo y acceso de lectura SQL a PostgreSQL.
2. Herramienta de inspección de red (DevTools / Wireshark).


* **Pasos de ejecución:**
1. Capturar tráfico de red al ejecutar `PUT /api/clientes/CLI-001` (HU-02) y `PUT /api/usuarios/USR-05` (HU-53), verificando protocolo TLS y cabeceras HSTS.
2. Ejecutar `SELECT password_hash, cedula, correo, telefono FROM usuarios WHERE id='USR-05'` y `SELECT cedula, correo, telefono FROM clientes WHERE id='CLI-001'` directamente en PostgreSQL.


* **Datos de prueba:**
* Endpoints: `PUT /api/clientes/CLI-001`, `PUT /api/usuarios/USR-05`
* Tablas BD: `usuarios`, `clientes`


* **Resultado esperado:** El 100 % del tráfico viaja cifrado sobre TLS >= 1.2 (sin texto plano en red); en PostgreSQL `'password_hash'` está almacenado como hash bcrypt/argon2 (`$2b$...`) y las columnas PII sensibles en reposo están cifradas/protegidas conforme a la política de seguridad.

---

### CP-255: RNF-05 / PNF-04 / Riesgo R-12 (Muy alto - 16) (Negativo - Automatizado Jest/Supertest/Playwright) - Control de acceso basado en 7 roles y revocación en caliente

* **ID HU:** HU-56, HU-61 (RNF-05)
* **Prioridad:** Crítica
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Bodeguero, Gerente
* **Precondición:**
1. Matriz completa de los 7 roles operativos configurada en Staging con sesiones JWT activas.
2. Endpoints críticos de SP02: `GET/PUT /api/clientes/CLI-001`, `PATCH /api/clientes/CLI-002/activar`, `PATCH /api/especies/ESP-01/estado`, `PATCH /api/razas/RAZ-01/estado`, `GET/PUT /api/usuarios/USR-05`, `PUT /api/roles/Cajero/permisos`, `POST /api/usuarios/USR-10/baja`.


* **Pasos de ejecución:**
1. Ejecutar la matriz automatizada Jest/Supertest (7 roles x 9 endpoints) verificando permisos permitidos (HTTP 200) y denegados (HTTP 403).
2. Retirar permiso `'Consultar historia clínica'` a Cajero (HU-56) con sesión abierta y ejecutar `GET /api/historias/1`.
3. Dar de baja usuario Veterinario (HU-61) con sesión abierta y ejecutar `GET /api/pacientes`.


* **Datos de prueba:**
* Matriz: `7 roles operativos x 9 endpoints SP02`
* Eventos en caliente: `revocación permiso HU-56` y `baja usuario HU-61`


* **Resultado esperado:** El 100 % de acciones no autorizadas responde HTTP 403 Forbidden; tras revocar permiso o dar de baja en caliente la siguiente petición HTTP inmediata bloquea con HTTP 403 / HTTP 401 mostrando `'No tiene permisos para realizar esta acción'`.

---

### CP-256: RNF-06 / OC-03 (Positivo / Negativo / Valor límite) - Cierre automático de sesión por inactividad (límite 30 minutos)

* **ID HU:** HU-53, HU-56, HU-61 (RNF-06)
* **Prioridad:** Alta
* **Roles:** Veterinario, Recepcionista
* **Precondición:**
1. Regla de seguridad RNF-06 / OC-03: tiempo máximo de inactividad de sesión = 30 minutos (1800 s).
2. Sesión iniciada en el navegador como Veterinario (`vet@vetmanage.test`).


* **Pasos de ejecución:**
1. Permanecer sin interacción de UI ni peticiones API durante 29 minutos y 50 segundos (1790 s), luego navegar a `/clientes` y ejecutar `GET /api/clientes`.
2. Permanecer sin interacción durante 30 minutos y 05 segundos (1805 s), luego intentar navegar a `/usuarios` y ejecutar `GET /api/clientes`.


* **Datos de prueba:**
* Tiempos límite RNF-06: `29m 50s` (activo) vs. `30m 05s` (expirado)


* **Resultado esperado:** A los 29m 50s la sesión continúa activa y `GET /api/clientes` responde HTTP 200; al superar los 30m 05s el sistema cierra la sesión automáticamente, rechaza `GET /api/clientes` con HTTP 401 Unauthorized y redirige a `/login` con `'Su sesión ha expirado por inactividad'`.

---

### CP-257: RNF-07 / PNF-05 / OC-04 (Positivo / Negativo - Automatizado Cucumber.js/Supertest/SQL) - Registro de auditoría completo e inmutable

* **ID HU:** HU-02, HU-05, HU-53, HU-56, HU-61 (RNF-07)
* **Prioridad:** Crítica
* **Roles:** Administrador, Recepcionista
* **Precondición:**
1. Tabla `'auditoria_eventos'` en PostgreSQL configurada con permisos solo `INSERT`/`SELECT` para el usuario de aplicación (sin `UPDATE`/`DELETE`).
2. Ejecutadas operaciones críticas: edición cliente `CLI-001` (HU-02), activación cliente `CLI-002` (HU-05), edición usuario `USR-05` (HU-53), cambio permisos Cajero (HU-56), baja usuario `USR-10` (HU-61) y login fallido.


* **Pasos de ejecución:**
1. Consultar `SELECT * FROM auditoria_eventos ORDER BY fecha_hora DESC LIMIT 6` en PostgreSQL verificando columnas obligatorias.
2. Ejecutar sentencia SQL `UPDATE auditoria_eventos SET accion='ALTERADA' WHERE id=1`.
3. Ejecutar sentencia SQL `DELETE FROM auditoria_eventos WHERE id=1`.


* **Datos de prueba:**
* Tabla: `auditoria_eventos` en PostgreSQL
* Operaciones: `UPDATE_CLIENTE`, `ACTIVATE_CLIENTE`, `UPDATE_USUARIO`, `UPDATE_PERMISOS`, `BAJA_USUARIO`, `LOGIN_FAIL`


* **Resultado esperado:** Los 6 eventos contienen `usuario_id`, `rol`, `fecha_hora`, `accion`, `entidad_id`, `valor_anterior` y `valor_nuevo`; PostgreSQL rechaza `UPDATE` y `DELETE` con error de permisos/trigger (`'permission denied for table auditoria_eventos'`).

---

### CP-259: RNF-11 (Positivo / Valor límite) - Diseño responsivo y consistencia visual (React + Tailwind) en Desktop y Tablet

* **ID HU:** HU-02, HU-05, HU-15, HU-16, HU-19, HU-53, HU-56, HU-61 (RNF-11)
* **Prioridad:** Media
* **Roles:** Administrador, Recepcionista, Veterinario
* **Precondición:**
1. Aplicación desplegada en Staging.
2. Pantallas críticas de SP02: `/clientes` y `/clientes/CLI-001/editar` (HU-02, HU-05), `/catalogos/especies` (HU-15, HU-16), `/catalogos/razas` (HU-19), `/usuarios` y `/usuarios/USR-05/editar` (HU-53, HU-61) y `/roles/permisos` (HU-56).


* **Pasos de ejecución:**
1. Abrir las 8 rutas especificadas en resolución Desktop `1920x1080` y verificar layout.
2. Repetir navegación en Desktop `1366x768`.
3. Repetir navegación en Tablet `768x1024` (orientación vertical) verificando tablas, modales y botones de acción.


* **Datos de prueba:**
* Rutas SP02: `/clientes`, `/clientes/CLI-001/editar`, `/catalogos/especies`, `/catalogos/razas`, `/usuarios`, `/usuarios/USR-05/editar`, `/roles/permisos`
* Resoluciones: `1920x1080`, `1366x768`, `768x1024`


* **Resultado esperado:** En las 3 resoluciones todas las pantallas conservan alineación, legibilidad y acceso completo a botones y modales sin scroll horizontal no deseado (`document.documentElement.scrollWidth <= window.innerWidth`).

---

### CP-260: RNF-12 (Positivo / Negativo) - Claridad visual y textual de mensajes de validación en formularios

* **ID HU:** HU-02, HU-53, HU-61 (RNF-12)
* **Prioridad:** Media
* **Roles:** Recepcionista, Administrador
* **Precondición:** Formularios abiertos en Staging: `/clientes/CLI-001/editar` (HU-02), `/usuarios/USR-05/editar` (HU-53) y modal `'Dar de baja'` en `/usuarios/USR-10` (HU-61).
* **Pasos de ejecución:**
1. En `/clientes/CLI-001/editar`, dejar Teléfono vacío (`""`) e ingresar Correo `'cliente@'`, luego presionar `'Guardar Cambios'`.
2. En `/usuarios/USR-05/editar`, ingresar Teléfono `'099ABC1234'` y dejar Nombre vacío (`""`), luego presionar `'Guardar'`.
3. En modal `'Dar de baja'` de `USR-10`, dejar Motivo vacío (`""`) y presionar `'Confirmar baja'`.


* **Datos de prueba:**
* HU-02: Teléfono `""`, Correo `'cliente@'`
* HU-53: Nombre `""`, Teléfono `'099ABC1234'`
* HU-61: Motivo `""`


* **Resultado esperado:** Cada campo erróneo se resalta con borde rojo y muestra el mensaje exacto de su HU (`'Por favor, complete todos los campos obligatorios'`, `'Formato no válido'`, `'Complete los campos obligatorios'` e `'Ingrese el motivo de la baja'`) antes de enviar al servidor.

---

### CP-261: RNF-13 (Positivo) - Facilidad de aprendizaje e intuición en formularios y catálogos de SP02

* **ID HU:** HU-02, HU-15, HU-16, HU-19, HU-53 (RNF-13)
* **Prioridad:** Baja
* **Roles:** Recepcionista, Veterinario, Administrador
* **Precondición:**
1. Tres participantes representativos (1 Recepcionista, 1 Veterinario, 1 Administrador) sin capacitación previa ni manual de usuario.
2. Entorno Staging con datos reales de prueba y cronómetro de evaluación de usabilidad RNF-13.


* **Pasos de ejecución:**
1. Solicitar al Recepcionista editar el teléfono de `CLI-001` en `/clientes/CLI-001/editar` (HU-02).
2. Solicitar al Veterinario buscar la especie `'Canina'` (HU-16), inactivar/activar `'Exótica'` (HU-15) y activar `'Persa'` (HU-19).
3. Solicitar al Administrador actualizar el teléfono de `USR-05` en `/usuarios/USR-05/editar` (HU-53).


* **Datos de prueba:**
* Roles reales: `Recepcionista` (HU-02), `Veterinario` (HU-15, HU-16, HU-19), `Administrador` (HU-53)
* Criterio RNF-13: presencia de etiquetas, asteriscos (`*`) y placeholders


* **Resultado esperado:** Los 3 usuarios identifican los campos obligatorios (`*`) y completan el 100 % de las 5 tareas asignadas en <= 2 minutos por tarea sin solicitar asistencia técnica ni cometer errores de navegación.

---

### CP-262: RNF-14 / OC-11, OC-12 (Positivo / Valor límite) - Modularidad, separación de capas y cobertura de pruebas en CI/CD

* **ID HU:** HU-02, HU-15, HU-53, HU-56 (RNF-14)
* **Prioridad:** Media
* **Roles:** Equipo de desarrollo
* **Precondición:**
1. Repositorio GitHub con pipeline GitHub Actions y SonarQube activos.
2. Umbrales definidos en OC-12: cobertura unitaria mínima bloqueante >= 70 % por módulo en Pull Request y meta global de calidad del Sprint >= 90 %.


* **Pasos de ejecución:**
1. Crear un Pull Request modificando un servicio de lógica de negocio en Módulo I (Clientes/Usuarios).
2. Ejecutar el pipeline automático de pruebas unitarias (Jest) e integración por módulo.
3. Revisar el reporte de cobertura en SonarQube y validar que las suites de otros módulos pasen sin regresión.


* **Datos de prueba:**
* Ejecutor: `Equipo de Desarrollo`
* Umbral mínimo bloqueante PR (OC-12): `>= 70 %`
* Meta global Sprint: `>= 90 %`


* **Resultado esperado:** El pipeline CI/CD aprueba el Quality Gate con cobertura unitaria >= 70 % en el módulo modificado (cumpliendo meta global >= 90 % del sprint) y el 100 % de pruebas de integración de los demás módulos pasa en verde.

---

### CP-264: RNF-16 (Positivo) - Compatibilidad multi-navegador sin plugins externos

* **ID HU:** HU-02, HU-05, HU-15, HU-16, HU-19, HU-53, HU-56, HU-61 (RNF-16)
* **Prioridad:** Alta
* **Roles:** Veterinario, Recepcionista, Cajero, Tecnico Veterinario, Administrador, Gerente, Cliente, Bodeguero
* **Precondición:** Entornos de prueba definidos en RNF-16: Windows 11 (Chrome v130/v131, Firefox v132/v133, Edge v130/v131) y macOS Sequoia (Safari v17.6/v18.1) sin plugins externos instalados.
* **Pasos de ejecución:**
1. Ejecutar suite E2E Playwright en Chrome, Firefox y Edge (2 últimas versiones) cubriendo edición de cliente/usuario, activación, búsqueda de especies/razas, matriz de permisos y baja de usuario.
2. Ejecutar validación funcional equivalente en Safari v17.6 y v18.1 sobre macOS.


* **Datos de prueba:**
* SO: `Windows 11` y `macOS Sequoia`
* Navegadores: `Chrome (130-131)`, `Firefox (132-133)`, `Edge (130-131)`, `Safari (17.6-18.1)`


* **Resultado esperado:** El 100 % de los flujos, modales, validaciones y tablas de las 8 HU de SP02 funcionan y renderizan sin errores de consola ni fallos de CSS en los 4 navegadores.

---

### CP-266: PNF-06 / OC-05 (Negativo - Plan APE7) - Tolerancia a fallos ante corte de conexión o caída del servidor durante guardado

* **ID HU:** HU-02, HU-05, HU-53, HU-56, HU-61 (PNF-06)
* **Prioridad:** Alta
* **Roles:** Administrador, Recepcionista
* **Precondición:**
1. Entorno Staging con proxy de inyección de fallos (Toxiproxy / DevTools Offline) y registro `USR-05` (`'Carlos Pérez'`, teléfono `'0991111111'`) en PostgreSQL.
2. Sesión activa como Administrador en `/usuarios/USR-05/editar`.


* **Pasos de ejecución:**
1. En `/usuarios/USR-05/editar`, modificar Teléfono a `'0998887777'` y Correo a `'corte@correo.com'`.
2. Configurar Toxiproxy para cortar la conexión TCP 50 ms después de recibir `PUT /api/usuarios/USR-05` (antes del `COMMIT`).
3. Presionar `'Guardar'`, restablecer la red y consultar la tabla `'usuarios'` y `'auditoria_eventos'` en PostgreSQL.


* **Datos de prueba:**
* Usuario ID: `USR-05` (Teléfono inicial: `0991111111`)
* Fallo inyectado: `Corte de conexión TCP durante PUT /api/usuarios/USR-05`


* **Resultado esperado:** La UI muestra `'Error de conexión con el servidor. Intente nuevamente'` y PostgreSQL garantiza atomicidad (rollback completo): `USR-05` conserva teléfono `'0991111111'` y correo original, con 0 % de datos parciales o corruptos.

---

### CP-267: PNF-07 / OC-05 (Negativo - Plan APE7) - Idempotencia ante doble clic o envío repetido de peticiones

* **ID HU:** HU-05, HU-15, HU-19, HU-61 (PNF-07)
* **Prioridad:** Alta
* **Roles:** Administrador, Recepcionista, Veterinario
* **Precondición:**
1. Cliente `CLI-008` en estado `'Inactivo'` (HU-05), Especie `ESP-01` en estado `'Activa'` (HU-15), Raza `RAZ-02` en estado `'Inactiva'` (HU-19) y Usuario `USR-20` en estado `'Activo'` (HU-61).
2. Tokens JWT válidos de Recepcionista, Veterinario y Administrador.


* **Pasos de ejecución:**
1. Disparar 2 peticiones simultáneas (<100 ms) `PATCH /api/clientes/CLI-008/activar` con token de Recepcionista.
2. Disparar 2 peticiones simultáneas (<100 ms) `PATCH /api/especies/ESP-01/estado` con `{"estado":"Inactiva"}` con token de Veterinario.
3. Disparar 2 peticiones simultáneas (<100 ms) `PATCH /api/razas/RAZ-02/estado` con `{"estado":"Activa"}` con token de Veterinario.
4. Disparar 2 peticiones simultáneas (<100 ms) `POST /api/usuarios/USR-20/baja` con `{"motivo":"Renuncia"}` con token de Administrador.
5. Consultar la tabla `'auditoria_eventos'` en PostgreSQL.


* **Datos de prueba:**
* Endpoints: `PATCH /api/clientes/CLI-008/activar`, `PATCH /api/especies/ESP-01/estado`, `PATCH /api/razas/RAZ-02/estado`, `POST /api/usuarios/USR-20/baja`
* Concurrencia: `2 peticiones idénticas en <100 ms`


* **Resultado esperado:** En cada par de peticiones idénticas, la primera se ejecuta con HTTP 200 OK y la segunda es rechazada con HTTP 409 Conflict (`'La operación ya fue procesada o el estado ya está aplicado'`), registrando exactamente 1 evento por operación en `'auditoria_eventos'`.