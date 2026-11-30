# Matriz de Casos de Prueba

> **Nota de estructura:** Este documento está formateado mediante encabezados y listas clave-valor en lugar de tablas Markdown tradicionales para evitar roturas por saltos de línea y facilitar la lectura/parseo por herramientas de IA como OpenCode. El caso `CP-232` se mantiene con la información disponible al corte del texto original.

---

## HU-02: Gestión y Edición de Clientes

### CP-173: Escenario 1 (Positivo) - Actualización exitosa de datos del cliente por los 3 roles autorizados
- **ID HU:** HU-02
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario.
- **Pasos de ejecución:**
  1. Abrir formulario de gestión de clientes.
  2. Seleccionar un cliente y presionar "Editar datos".
  3. Modificar teléfono (10 dígitos), correo válido y dirección.
  4. Presionar "Guardar Cambios" (repetir flujo con los 3 roles autorizados).
- **Datos de prueba:**
  - Teléfono: `0987654321`
  - Correo: `cliente@dominio.com`
  - Dirección: `Av. Universitaria 123`
- **Resultado esperado:** Actualiza los datos en PostgreSQL para el cliente seleccionado, permite la actualización con cualquiera de los 3 roles autorizados y muestra `"Datos actualizados correctamente"`.

### CP-174: Escenario 1 (Negativo) - Formatos inválidos en correo electrónico y teléfono del cliente
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Ingresar correo sin dominio (`"cliente@"`) y sin arroba (`"cliente.com"`).
  2. Ingresar teléfono con caracteres alfabéticos (`"098ABC4321"`).
  3. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Correos: `cliente@`, `cliente.com`
  - Teléfono: `098ABC4321`
- **Resultado esperado:** No realiza la actualización y señala el error de formato en los campos correspondientes.

### CP-175: Escenario 1 (Valor límite) - Límites de dígitos en teléfono (9 dígitos)
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Probar teléfono con 9 dígitos.
  2. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Teléfono: `098765432`
- **Resultado esperado:** No realiza la actualización, presenta un mensaje de error y señala que el campo teléfono debe tener 10 dígitos numéricos.

### CP-176: Escenario 1 (Valor límite) - Límites de dígitos en teléfono (10 dígitos)
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Probar teléfono con 10 dígitos.
  2. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Teléfono: `0987654325`
- **Resultado esperado:** Actualiza los datos en PostgreSQL para el cliente seleccionado, permite la actualización con cualquiera de los 3 roles autorizados y muestra `"Datos actualizados correctamente"`.

### CP-177: Escenario 1 (Valor límite) - Límites de dígitos en teléfono (11 dígitos)
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Probar teléfono con 11 dígitos.
  2. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Teléfono: `09876543210`
- **Resultado esperado:** No realiza la actualización, presenta un mensaje de error y señala que el campo teléfono debe tener 10 dígitos numéricos.

### CP-178: Escenario 1 (Valor límite) - Longitud de nombres (2 caracteres)
- **ID HU:** HU-02
- **Prioridad:** Baja
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Probar nombre/apellido con 2 caracteres.
  2. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Nombre: `ab`
  - Apellido: `ab`
- **Resultado esperado:** No realiza la actualización, presenta un mensaje de error y señala que los campos primer nombre y primer apellido debe tener un mínimo de 3 dígitos.

### CP-179: Escenario 1 (Valor límite) - Longitud de nombres (promedio)
- **ID HU:** HU-02
- **Prioridad:** Baja
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Probar nombre/apellido con número de caracteres promedio.
  2. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Nombre: `Juan`
  - Apellido: `Garcia`
- **Resultado esperado:** Actualiza los datos en PostgreSQL para el cliente seleccionado, permite la actualización con cualquiera de los 3 roles autorizados y muestra `"Datos actualizados correctamente"`.

### CP-180: Escenario 1 (Valor límite) - Longitud de nombres (101 caracteres)
- **ID HU:** HU-02
- **Prioridad:** Baja
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Probar nombre/apellido 101 caracteres.
  2. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Nombre: `MaximilianoAlejandroSebastianFernandoGuillermoEduardoFranciscoSantiagoCristobalLorenzoBenjamina`
  - Apellido: `RodriguezHernandezMartinezGonzalezLopezPerezSanchezRamirezTorresFloresRiveraGomezDiazCruzMoralesOr`
- **Resultado esperado:** No realiza la actualización, presenta un mensaje de error y señala que los campos primer nombre y primer apellido debe tener un máximo de 100 dígitos.

### CP-181: Escenario 1 - Dirección opcional vacía
- **ID HU:** HU-02
- **Prioridad:** Baja
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Dejar dirección vacía (`""`) manteniendo los demás campos válidos.
  2. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Dirección: `""` (vacío)
- **Resultado esperado:** Actualiza los datos en PostgreSQL para el cliente seleccionado, permite la actualización con cualquiera de los 3 roles autorizados y muestra `"Datos actualizados correctamente"`.

### CP-182: Escenario 2 (Negativo / Valor límite) - Inmutabilidad del número de cédula (10 dígitos) en UI y API
- **ID HU:** HU-02
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Verificar que el campo cédula (10 dígitos) esté en modo solo lectura (desactivado y opaco).
  2. Enviar petición `PUT /api/clientes/:id` intentando modificar la cédula.
- **Datos de prueba:**
  - Cédula alterada: `1109988776`
- **Resultado esperado:** No realiza la actualización, no permite modificar la cédula en frontend ni en backend, preservando la identificación única.

### CP-183: Escenario 3 (Negativo / Valor límite) - Campos obligatorios vacíos o compuestos solo por espacios
- **ID HU:** HU-02
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente, Veterinario
- **Precondición:** Cliente registrado en BD; sesión activa de Recepcionista, Gerente o Veterinario. Formulario de edición de cliente abierto.
- **Pasos de ejecución:**
  1. Borrar uno o más campos obligatorios (primer nombre, primer apellido, teléfono o correo) dejándolos vacíos (`""`).
  2. Probar con cadenas de solo espacios (`"   "`).
  3. Presionar "Guardar Cambios".
- **Datos de prueba:**
  - Primer nombre / Apellido / Teléfono / Correo: `""` (vacío) y `"   "` (tres espacios)
- **Resultado esperado:** No realiza la actualización, resalta los campos vacíos y muestra `"Por favor, complete todos los campos obligatorios"`.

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
- **Roles:** Recepcionista, Gerente
- **Precondición:** Cliente registrado en estado "Inactivo".
- **Pasos de ejecución:**
  1. Acceder a la ficha del cliente en estado "Inactivo".
  2. Seleccionar "Activar" y confirmar la operación (probar con Recepcionista y con Gerente).
  3. Consultar tabla de auditoría en PostgreSQL.
- **Datos de prueba:**
  - Estado inicial: `Inactivo`
  - Roles: `Recepcionista`, `Gerente`
- **Resultado esperado:** Cambia estado a `"Activo"`, registra fecha y usuario responsable en auditoría y muestra mensaje de confirmación.

### CP-186: Escenario 1 (Negativo) - Rechazo de activación sobre cliente que ya se encuentra Activo
- **ID HU:** HU-05
- **Prioridad:** Media
- **Roles:** Recepcionista, Gerente
- **Precondición:** Cliente registrado en estado "Activo".
- **Pasos de ejecución:**
  1. Abrir ficha del cliente "Activo" y comprobar que no se muestre el botón "Activar".
  2. Enviar petición directa `/api/clientes/:id/activar`.
- **Datos de prueba:**
  - Estado inicial: `Activo`
- **Resultado esperado:** UI oculta `"Activar"` y API rechaza la operación redundante (`HTTP 400/409`) sin duplicar registros de auditoría.

### CP-187: Escenario 2 / Riesgo R-08 (Muy alto - 16) (Negativo) - Bloqueo intermodular de cliente "Inactivo"
- **ID HU:** HU-05
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente, Cajero
- **Precondición:** Cliente A en estado "Inactivo" visible con etiqueta `[Inactivo]`.
- **Pasos de ejecución:**
  1. Intentar seleccionar Cliente A para agendar cita (Módulo II), registrar mascota/atención (Módulo I) y facturar (Módulo III) en UI.
  2. Repetir las operaciones invocando directamente los endpoints de la API.
- **Datos de prueba:**
  - Cliente A: Estado `"Inactivo"`
- **Resultado esperado:** Bloquea el 100 % de las operaciones en todos los módulos (UI y API `HTTP 400/403`) mientras el cliente esté `"Inactivo"`.

### CP-188: Escenario 2 / Riesgo R-08 (Muy alto - 16) (Positivo) - Restablecimiento de disponibilidad tras activación
- **ID HU:** HU-05
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente
- **Precondición:** Cliente B cambiado exitosamente de estado "Inactivo" a "Activo".
- **Pasos de ejecución:**
  1. Seleccionar Cliente B en Agendamiento de Citas.
  2. Seleccionar Cliente B en registro de mascota/atención clínica y en Tienda.
- **Datos de prueba:**
  - Cliente B: Estado `"Activo"`
- **Resultado esperado:** Permite seleccionar al Cliente B y completar el 100 % de las transacciones operativas en todos los módulos.

### CP-189: Escenario 2 (Positivo / Valor límite) - Conservación de datos e historiales clínicos (0 y múltiples historiales)
- **ID HU:** HU-05
- **Prioridad:** Crítica
- **Roles:** Recepcionista, Gerente
- **Precondición:** Cliente X activado con 0 historiales clínicos previos y Cliente Y activado con >10 historiales clínicos.
- **Pasos de ejecución:**
  1. Consultar ficha e historiales clínicos de Cliente X (0 registros) y Cliente Y (>10 registros) con los roles Recepcionista y Gerente.
- **Datos de prueba:**
  - Historiales: `0` (límite inferior) y `>10` registros
- **Resultado esperado:** Conserva intactos todos los datos personales e historiales clínicos asociados sin alteraciones ni errores de visualización.

### CP-190: Escenario 4 (Negativo) Riesgo R-08 - Impedir activación de cliente dado de baja vía UI y API
- **ID HU:** HU-05
- **Prioridad:** Alta
- **Roles:** Recepcionista, Gerente
- **Precondición:** Cliente registrado en estado "De baja".
- **Pasos de ejecución:**
  1. Abrir ficha del cliente "De baja" y revisar acciones disponibles en UI.
  2. Enviar petición directa `/api/clientes/:id/activar`.
- **Datos de prueba:**
  - Estado: `De baja`
- **Resultado esperado:** UI no muestra la opción `"Activar"` y la API rechaza cualquier intento de reactivación (`HTTP 400/409`).

### CP-191: Escenario 5 (Positivo) - Cancelación del proceso de activación
- **ID HU:** HU-05
- **Prioridad:** Baja
- **Roles:** Recepcionista, Gerente
- **Precondición:** Cliente en estado "Inactivo" con diálogo de confirmación de activación abierto.
- **Pasos de ejecución:**
  1. Pulsar "Activar" en la ficha del cliente.
  2. Presionar "Cancelar" en el modal de confirmación.
  3. Verificar estado del cliente en UI y BD.
- **Datos de prueba:**
  - Estado inicial: `Inactivo`
  - Acción: `Cancelar`
- **Resultado esperado:** Cancela la operación, no genera auditoría de activación y mantiene al cliente en estado `"Inactivo"`.

### CP-192: Escenario 5 (Negativo / Seguridad) - Bloqueo de activación de cliente a roles no autorizados
- **ID HU:** HU-05
- **Prioridad:** Crítica
- **Roles:** Veterinario, Cajero, Bodeguero
- **Precondición:** Sesiones activas de Veterinario, Cajero y Bodeguero; cliente en estado "Inactivo".
- **Pasos de ejecución:**
  1. Intentar activar al cliente desde UI.
  2. Invocar `/api/clientes/:id/activar` con JWT de estos roles.
- **Datos de prueba:**
  - Roles no autorizados: `Veterinario`, `Cajero`, `Bodeguero`
- **Resultado esperado:** Deniega la operación (`HTTP 403`) y el cliente permanece `"Inactivo"`.

---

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
- **Precondición:** Sesión iniciada como Administrador. Usuario activo "Carlos Pérez" registrado con teléfono `0991111111`.
- **Pasos de ejecución:**
  1. Ingresar al módulo de usuarios y abrir edición de "Carlos Pérez".
  2. Modificar el teléfono a `0992222222` y ajustar nombre/apellido.
  3. Presionar "Guardar".
- **Datos de prueba:**
  - Teléfono anterior: `0991111111`
  - Teléfono nuevo: `0992222222`
- **Resultado esperado:** Actualiza los datos en PostgreSQL, registra auditoría y muestra el mensaje `"Datos actualizados correctamente"`.

### CP-213: Escenario 1 (Valor límite) - Longitud exacta y desborde en teléfono, nombre y apellido
- **ID HU:** HU-53
- **Prioridad:** Media
- **Roles:** Administrador
- **Precondición:** Formulario de edición de "Carlos Pérez" abierto.
- **Pasos de ejecución:**
  1. Ingresar teléfono con 9 dígitos, 10 dígitos (límite exacto) y 11 dígitos.
  2. Ingresar nombre/apellido con 1 carácter, 2 caracteres (mínimo), 100 caracteres (máximo) y 101 caracteres (máximo + 1).
  3. Presionar "Guardar" en cada caso.
- **Datos de prueba:**
  - Teléfonos: `099111111` (9), `0992222222` (10), `09922222221` (11)
  - Nombres: `"A"` (1), `"Al"` (2), `100 chars`, `101 chars`
- **Resultado esperado:** Acepta únicamente teléfono de exactamente 10 dígitos y longitudes dentro de rango; rechaza valores fuera de límite.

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
- **Precondición:** Carlos Pérez registrado con correo `cperez@correo.com`.
- **Pasos de ejecución:**
  1. Abrir edición de "Carlos Pérez".
  2. Modificar únicamente el teléfono sin alterar su propio correo (`cperez@correo.com`).
  3. Presionar "Guardar".
- **Datos de prueba:**
  - Correo sin cambios: `cperez@correo.com`
  - Teléfono nuevo: `0993333333`
- **Resultado esperado:** Guarda exitosamente sin disparar un falso positivo de `"El correo ya se encuentra registrado"`.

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
- **Precondición:** Formulario de edición de "Carlos Pérez" abierto.
- **Pasos de ejecución:**
  1. Ingresar correos con formato inválido (`"carlos@"`, `"@dominio.com"`, `"carlos.com"`).
  2. Ingresar teléfonos inválidos (`"0991"`, `"099ABC1234"`, `"099-111-11"`).
  3. Presionar "Guardar".
- **Datos de prueba:**
  - Correos: `carlos@`, `@dominio.com`, `carlos.com`
  - Teléfonos: `0991`, `099ABC1234`
- **Resultado esperado:** Impide el guardado y señala los campos erróneos con el mensaje `"Formato no válido"`.

### CP-221: Escenario 5 (Negativo / Valor límite) - Campos obligatorios vacíos o solo espacios en blanco
- **ID HU:** HU-53
- **Prioridad:** Media
- **Roles:** Administrador
- **Precondición:** Formulario de edición de "Carlos Pérez" abierto.
- **Pasos de ejecución:**
  1. Borrar uno a uno los campos obligatorios (nombre, apellido, correo, teléfono) dejándolos en vacío (`""`).
  2. Repetir ingresando únicamente espacios en blanco (`"   "`).
  3. Presionar "Guardar".
- **Datos de prueba:**
  - Nombre / Apellido / Correo / Teléfono: `""` y `"   "`
- **Resultado esperado:** Detiene el guardado en todos los casos y muestra el mensaje `"Complete los campos obligatorios"`.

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
- **Precondición:** Formulario de edición de "Carlos Pérez" abierto con teléfono original `0991111111`.
- **Pasos de ejecución:**
  1. Cambiar el teléfono a `0998888888` sin presionar "Guardar".
  2. Presionar "Cancelar".
  3. Volver a abrir la ficha de "Carlos Pérez".
- **Datos de prueba:**
  - Teléfono modificado temporalmente: `0998888888`
- **Resultado esperado:** Descarta los cambios temporales y conserva el teléfono anterior `0991111111` en BD.

### CP-224: Escenario 8 (Negativo) - Restricción de edición para usuario dado de baja (UI y API)
- **ID HU:** HU-53
- **Prioridad:** Alta
- **Roles:** Administrador
- **Precondición:** Usuario "Luis Ríos" se encuentra en estado "Dado de baja".
- **Pasos de ejecución:**
  1. Abrir la ficha de "Luis Ríos" en la interfaz.
  2. Enviar petición directa `PUT /api/usuarios/:id_luis` intentando actualizar su teléfono.
- **Datos de prueba:**
  - Usuario: `Luis Ríos` (Estado: `Dado de baja`)
- **Resultado esperado:** La ficha se muestra únicamente en modo consulta sin opción de editar; la API rechaza la modificación (`HTTP 400/403/409`).

### CP-225: Escenario 9 (Negativo) - Denegación de edición a roles sin permiso (Gerente y otros)
- **ID HU:** HU-53
- **Prioridad:** Crítica
- **Roles:** Gerente, Recepcionista, Veterinario
- **Precondición:** Sesiones activas de Gerente, Recepcionista y Veterinario.
- **Pasos de ejecución:**
  1. Como Gerente, intentar abrir o ejecutar la edición de datos de otro usuario en UI.
  2. Ejecutar `PUT /api/usuarios/:id` con tokens JWT de Gerente, Recepcionista y Veterinario.
- **Datos de prueba:**
  - Roles sin permiso: `Gerente`, `Recepcionista`, `Veterinario`
- **Resultado esperado:** Deniega el acceso en UI y API (`HTTP 403`) y muestra `"No tiene permisos para realizar esta acción"`.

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
- **Precondición:** Carlos Pérez tiene roles Cajero (sin "Registrar cliente") y Recepcionista (con "Registrar cliente").
- **Pasos de ejecución:**
  1. Iniciar sesión como "Carlos Pérez".
  2. Navegar y ejecutar la opción "Registrar cliente".
- **Datos de prueba:**
  - Usuario: `Carlos Pérez` (`Cajero + Recepcionista`)
- **Resultado esperado:** El sistema aplica la unión de permisos y permite a Carlos usar `"Registrar cliente"`.

### CP-232: Escenario 3 / Riesgo R-12 (Negativo / Valor límite) - Usuario multi-rol sin permiso en ningún rol y retiro del último rol habilitante
- **ID HU:** HU-56
- **Prioridad:** *(Incompleto en el texto original)*
- **Roles:** Administrador, Cajero, Recepcionista
- **Precondición:** Carlos Pérez (Cajero + Recepcionista). Ninguno de sus roles tiene "Dar de baja usuario".
- **Pasos de ejecución:**
  1. Como Carlos, i... *(texto cortado en el origen)*
- **Datos de prueba:** *(Incompleto en el texto original)*
- **Resultado esperado:** *(Incompleto en el texto original)*