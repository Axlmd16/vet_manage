# Casos de prueba · Sprint 4 · Módulo 1 (Historial Clínico)

Historias: **HU-30** Registro de atención clínica (R-24), **HU-32** Corrección de atención clínica (RF-25) y **HU-43** Registrar insumos utilizados (RF-40).

Casos **CP-519 a CP-586**. Cada caso indica la técnica de diseño:

- **POS**: positivo (camino válido).
- **NEG**: negativo (entrada o estado inválido).
- **VL**: análisis de valores límite.
- **PE**: partición de equivalencia.
- **NF**: no funcional.

La columna **Auto** indica dónde está automatizado:

- **API**: `vet-manage-api/test/qa/api/sprint-4-atencion-clinica.qa-spec.ts`.
- **E2E**: `qa/sprint-4/e2e/tests/sprint4-ui.qa.spec.ts`.
- **Manual**: ejecución manual o exploratoria.

Los casos marcados **(S)** dependen de un **supuesto** que la HU no define. Deben confirmarse con el PO antes de cerrar el sprint; ver «Supuestos y preguntas abiertas».

## Datos semilla (`qa/staging/seed/qa-seed-sprint4.sql`)

| Dato | Uso |
|---|---|
| Clienta **Carmen Salinas QA S4** (1105022402, Activa) | Dueña de los pacientes del sprint; aislada de los datos de Sprint 1 a 3 |
| **Bruno**: cita CONSULTA «En curso», con historia clínica | HU-30 camino feliz, límites y concurrencia; HU-43 Esc. 1 |
| **Kira**: cita CIRUGÍA «En curso», procedimiento «Sutura de herida» | HU-43 Esc. 2 |
| **Olivia**: citas Programada, Confirmada, Cancelada, No asistió, y Finalizada sin atención | HU-30 estados no válidos |
| **Tango** (paciente Inactivo) con cita «En curso» | HU-30 Esc. Paciente inactivo |
| **Pelusa**: cita «En curso», sin historia clínica | Criterio no definido (S) |
| **Toby** (clienta Rosa Jaramillo Inactiva) con cita «En curso» | Precondición «cliente activo» (S) |
| Insumos: Jeringa 3 ml (stock 100), Gasa estéril (200), Sutura nylon 3-0 (20) | Disponibles en Farmacia Local |
| Guantes de látex (stock 0) y Venda elástica (inactiva) | No disponibles (S) |
| «Catéter 22G» | No se carga: no consta en la farmacia |
| Usuarios: `qa.veterinario`, `qa.contador` (2.º veterinario), `qa.tecnico`, `qa.recepcion`, `qa.cajero` | Roles y concurrencia |

## HU-30 · Registro de atención clínica

| CP | Técnica | Escenario HU | Caso | Datos | Resultado esperado | Auto |
|---|---|---|---|---|---|---|
| CP-519 | POS | Guardar con datos válidos | Registrar atención con razón y diagnóstico válidos y observaciones vacías | Bruno; razón «Malestar desde ayer»; diagnóstico «Gastroenteritis aguda probable» | 201; «Atención clínica registrada exitosamente»; cita pasa a «Finalizada»; queda asociada a paciente, cliente, cita e historia clínica | API, E2E |
| CP-520 | POS | Guardar diagnóstico | Usuario y fecha automáticos | Bruno; el cuerpo incluye otro usuario y otra fecha | Se guardan el veterinario autenticado y la hora del servidor; se ignoran los del cuerpo | API |
| CP-521 | POS | Guardar diagnóstico | Formato de fecha visible | Atención recién registrada | La interfaz muestra la fecha como `DD-MM-AAAA HH:mm` | E2E |
| CP-522 | POS | Abrir modales | Guardar con receta, insumos, observaciones y adjunto | Bruno; receta; Jeringa ×2; un PDF | Todo queda asociado a la atención y a la historia clínica | API (sin adjunto), Manual (adjunto) |
| CP-523 | POS | Abrir modales | Abrir los modales «Crear Receta», «Agregar Insumo» y «Adjuntar archivo» | Interfaz de Atención Clínica | Cada botón abre su modal | E2E |
| CP-524 | VL | Longitud razón | Razón con 9 caracteres (mínimo − 1) | «Malestar.» | 400; «Limite de caracteres superado en Razón de cita»; no se guarda | API |
| CP-525 | VL | Longitud razón | Razón con 10 caracteres (mínimo) | «Malestar 1» | 201 | API |
| CP-526 | VL | Longitud razón | Razón con 200 caracteres (máximo) | 200 caracteres | 201 | API |
| CP-527 | VL | Longitud razón | Razón con 201 caracteres (máximo + 1) | 201 caracteres | 400; mismo mensaje de límite | API |
| CP-528 | NEG | Razón vacía | Razón vacía | `""` | 400; «La razón de cita es obligatoria» | API, E2E |
| CP-529 | NEG/PE | Razón vacía | Razón con solo espacios | 12 espacios | 400; «La razón de cita es obligatoria» (se aplica trim) | API |
| CP-530 | NEG | Diagnóstico vacío | Diagnóstico vacío | `""` | 400; «El diagnóstico es obligatorio» | API, E2E |
| CP-531 | NEG/PE | Diagnóstico vacío | Diagnóstico con solo espacios | 5 espacios | 400; «El diagnóstico es obligatorio» | API |
| CP-532 | VL (S) | Longitud diagnóstico | Diagnóstico con 9, 10, 200 y 201 caracteres | 4 valores | 10 y 200 se aceptan; 9 y 201 dan 400 con mensaje de límite del diagnóstico | API |
| CP-533 | VL | Límite de palabras | Observaciones con 100 palabras (máximo) | 100 palabras | 201 | API |
| CP-534 | VL | Límite de palabras | Observaciones con 101 palabras (máximo + 1) | 101 palabras | 400; «Máximo 100 palabras» | API, E2E |
| CP-535 | PE | Límite de palabras | 100 palabras separadas por espacios dobles, tabuladores y saltos de línea | 100 palabras | 201: cuenta palabras, no separadores | API |
| CP-536 | NEG | Límite de palabras | Al cerrar el mensaje se conserva el texto | 101 palabras | El modal vuelve a mostrarse con las observaciones escritas, sin perderlas | E2E |
| CP-537 | NEG | Estado no válido | Cita «Programada» | Olivia | 409; «Solo se puede registrar atención de una cita en estado 'En Curso'» | API |
| CP-538 | NEG | Estado no válido | Cita «Cancelada» | Olivia | 409; mismo mensaje | API |
| CP-539 | NEG | Estado no válido | Cita «No asistió» | Olivia | 409; mismo mensaje | API |
| CP-540 | NEG/PE | Estado no válido | Cita «Confirmada» (estado no listado en la HU) | Olivia | 409; mismo mensaje | API |
| CP-541 | NEG | Cita ya finalizada | Segunda atención sobre una cita ya atendida | Bruno, tras CP-519 | 409; «La cita ya tiene una atención registrada, puede 'Corregir' para modificarla»; sigue habiendo una sola atención | API, E2E |
| CP-542 | NEG/PE | Cita ya finalizada | Cita «Finalizada» sin atención | Olivia | 409; mensaje de estado no válido | API |
| CP-543 | NEG | Paciente inactivo | Paciente Inactivo con cita «En curso» | Tango | 409; «No es posible registrar atención de un paciente inactivo» | API |
| CP-544 | NEG (S) | Precondición | Cliente Inactivo con cita «En curso» | Toby | 409 con mensaje de cliente inactivo; no se guarda | API |
| CP-545 | NEG | Integridad | La cita no pertenece al paciente de la ruta | Paciente Bruno; cita de Kira | 400 o 404; no se guarda | API |
| CP-546 | NEG | Integridad | Cita inexistente | UUID aleatorio | 404 | API |
| CP-547 | NEG (S) | Integridad | Paciente sin historia clínica | Pelusa | 409 «El paciente no tiene historia clínica», o se crea según lo que decida el PO | API |
| CP-548 | NEG | Concurrencia | Dos veterinarios guardan la misma cita a la vez | `qa.veterinario` y `qa.contador`, Bruno | Exactamente un 201 y un 409 «La atención fue modificada por otro usuario. Recargue la información»; una sola atención en BD | API |
| CP-549 | NEG | Sin permiso | Recepcionista registra una atención | `qa.recepcion` | 403; «No tiene permisos para registrar atenciones clínicas» | API |
| CP-550 | NEG | Sin permiso | Cajero registra una atención | `qa.cajero` | 403; mismo mensaje | API |
| CP-551 | NEG | Sin permiso | Técnico veterinario registra una atención | `qa.tecnico` | 403; mismo mensaje | API |
| CP-552 | NEG | Sin permiso | La opción no se muestra a roles sin permiso | `qa.recepcion` en la interfaz | No aparece «Registrar atención» | E2E |
| CP-553 | NEG | Atomicidad | Falla una parte del guardado (insumo inexistente) | Bruno; productId aleatorio | 4xx; no se guarda nada y la cita sigue «En curso» | API |

## HU-32 · Corrección de atención clínica

| CP | Técnica | Escenario HU | Caso | Datos | Resultado esperado | Auto |
|---|---|---|---|---|---|---|
| CP-554 | POS | Registrar corrección | Corregir una atención finalizada | Atención de Bruno; motivo y descripción válidos | 201; la corrección queda ligada al ID de la atención, con usuario y fecha; el original no cambia | API |
| CP-555 | POS | Registrar corrección | El original queda intacto | Comparar el registro antes y después | Razón, diagnóstico, observaciones y fecha originales iguales | API |
| CP-556 | NEG | Sin datos obligatorios | Motivo vacío | `""` | 400; mensaje en el campo motivo | API |
| CP-557 | NEG | Sin datos obligatorios | Descripción vacía | `""` | 400; mensaje en el campo descripción | API |
| CP-558 | NEG | Sin datos obligatorios | Ambos vacíos | `""`, `""` | 400; un mensaje en cada campo, sin repetir el general | API, E2E |
| CP-559 | NEG/PE | Sin datos obligatorios | Motivo y descripción con solo espacios | espacios | 400 | API |
| CP-560 | VL (S) | Límite | Motivo de 150 y 151 caracteres | 2 valores | 150 se acepta; 151 da 400 | API |
| CP-561 | NEG | Integridad | Corregir una atención inexistente | UUID aleatorio | 404 | API |
| CP-562 | POS | Historial | Varias correcciones | 2 correcciones sobre la misma atención | El historial muestra el original y las 2 correcciones en orden cronológico, vinculadas a la atención | API |
| CP-563 | POS | Historial | Contrastar original y corrección | Atención con corrección | La interfaz permite expandir y comparar original con corregida | E2E |
| CP-564 | NEG | Inmutabilidad | Editar o borrar la atención original por API | PATCH/DELETE a la atención | 404 o 405: no existe forma de alterar el original | API |
| CP-565 | NEG | Permisos | Recepcionista corrige | `qa.recepcion` | 403 | API |
| CP-566 | NEG (S) | Permisos | Técnico corrige | `qa.tecnico` | 403 (la HU solo nombra al Veterinario) | API |
| CP-567 | POS | Concurrencia | Dos correcciones simultáneas | 2 veterinarios | Ambas se guardan como registros separados, sin pérdida | API |

## HU-43 · Registrar insumos utilizados

| CP | Técnica | Escenario HU | Caso | Datos | Resultado esperado | Auto |
|---|---|---|---|---|---|---|
| CP-568 | POS | Varios insumos en atención | Agregar Jeringa 3 ml ×2 y Gasa estéril ×4 | Cita de Bruno «En curso» | Ambos registrados y listados con nombre, cantidad y descripción | API |
| CP-569 | POS | Insumos en procedimiento | El técnico agrega Sutura nylon 3-0 ×1 | Cita de cirugía de Kira | Registrado y listado con nombre, cantidad y descripción | API |
| CP-570 | NEG | Insumo no disponible | Buscar «Catéter 22G» | No consta | No aparece; «El insumo no se encuentra disponible en la farmacia» | API, E2E |
| CP-571 | NEG/PE (S) | Insumo no disponible | Insumo inactivo | Venda elástica | No se puede seleccionar | API |
| CP-572 | NEG/PE (S) | Insumo no disponible | Insumo sin stock | Guantes de látex | No se puede seleccionar | API |
| CP-573 | VL | Cantidad no válida | Cantidad 0 (mínimo − 1) | 0 | 400; «Ingrese una cantidad mayor a cero» | API, E2E |
| CP-574 | VL/PE | Cantidad no válida | Cantidad negativa | −1 | 400; mismo mensaje | API |
| CP-575 | VL | Cantidad no válida | Cantidad 1 (mínimo) | 1 | Se agrega | API |
| CP-576 | NEG/PE (S) | Cantidad no válida | Cantidad decimal | 1.5 | 400 (cantidad entera) | API |
| CP-577 | VL (S) | Stock | Cantidad igual al stock | Sutura nylon ×20 | Se agrega | API |
| CP-578 | VL (S) | Stock | Cantidad igual al stock + 1 | Sutura nylon ×21 | 400 por stock insuficiente | API |
| CP-579 | NEG | Cantidad no válida | Cantidad no numérica | «abc» | 400 | API |
| CP-580 | NEG | Integridad | Insumo inexistente por ID | UUID aleatorio | 400 o 404 | API |
| CP-581 | NEG | Estado | Agregar insumos a una cita que no está «En curso» | Cita Programada de Olivia | 409 | API |
| CP-582 | NEG | Permisos | Recepcionista agrega insumos | `qa.recepcion` | 403 | API |
| CP-583 | NEG | Permisos | Cajero agrega insumos | `qa.cajero` | 403 | API |
| CP-584 | PE (S) | Duplicados | Mismo insumo dos veces en la misma atención | Jeringa ×2 y Jeringa ×3 | Se consolida en una línea de 5, o se rechaza; nunca dos líneas | Manual |
| CP-585 | POS (S) | Inventario | Descuento de stock al registrar | Jeringa ×2 | Según decida el PO: el stock baja de 100 a 98, o no cambia | Manual |

## No funcionales (HU-30, HU-32, HU-43)

| CP | Tipo | Caso | Criterio de aceptación | Auto |
|---|---|---|---|---|
| CP-586 | Rendimiento | Tiempo de respuesta de «Guardar Atención Clínica» | ≤ 2 000 ms en Staging | API |
| CP-587 | Rendimiento | Búsqueda de insumos de farmacia | ≤ 1 000 ms | API |
| CP-588 | Rendimiento | Consulta del historial con atenciones y correcciones | ≤ 2 000 ms | API |
| CP-589 | Seguridad | Petición sin token | 401 en registrar, corregir y agregar insumos | API |
| CP-590 | Seguridad | Token expirado | 401 | API |
| CP-591 | Seguridad | Inyección SQL en la búsqueda de insumos | `' OR 1=1 --` responde 200 sin resultados o 400, nunca 500 ni la lista completa | API |
| CP-592 | Seguridad | XSS almacenado en diagnóstico | `<img src=x onerror=alert(1)>` se guarda como texto literal y la interfaz no lo ejecuta | API, E2E |
| CP-593 | Seguridad | Adjunto de tipo no permitido (S) | `.exe` o `.html` se rechaza con 400/415 | Manual |
| CP-594 | Robustez | Adjunto o texto sobredimensionado (S) | Más de 5 MB o un diagnóstico de 1 MB da 400/413, nunca 500 | API (texto), Manual (adjunto) |
| CP-595 | Integridad | Atomicidad del guardado | Igual que CP-553: o todo o nada | API |
| CP-596 | Trazabilidad | Auditoría | Registrar, corregir y agregar insumos dejan una entrada de auditoría con usuario, acción y entidad | API |
| CP-597 | Fiabilidad | Fecha y hora en zona de la clínica | Un registro a las 23:30 de Loja (America/Guayaquil) conserva ese día y esa hora | Manual |
| CP-598 | Usabilidad | Mensajes de error | Cada error aparece una sola vez, junto al campo que lo causa, o como mensaje general si no hay campo (lección de Sprint 3) | E2E |
| CP-599 | Usabilidad | Interfaz responsive | La interfaz de Atención Clínica es usable a 1366×768 y 768×1024, sin desbordes | E2E |
| CP-600 | Accesibilidad | Modales | Los modales tienen título, se cierran con Esc y devuelven el foco al botón que los abrió | E2E |

## Supuestos y preguntas abiertas (para el PO)

1. **Diagnóstico (CP-532):** el título del escenario menciona su longitud, pero el cuerpo solo la de la razón. Supuesto: 10–200 caracteres, con mensaje «Limite de caracteres superado en Diagnóstico».
2. **Mensaje de la razón demasiado corta (CP-524):** la HU usa «Limite de caracteres superado» también con menos de 10 caracteres. Se recomienda un mensaje específico, por ejemplo «La razón de cita debe tener al menos 10 caracteres». Además falta la tilde en «Límite».
3. **Cliente inactivo (CP-544):** la precondición exige un cliente activo, pero no hay escenario ni mensaje. Supuesto: se bloquea.
4. **Paciente sin historia clínica (CP-547):** no está definido. ¿Se bloquea o se crea la historia?
5. **Adjuntos (CP-593, CP-594):** la HU no indica tipos ni tamaño. Supuesto: PDF, JPG o PNG, hasta 5 MB por archivo.
6. **Receta:** no se definen sus campos (medicamento, dosis, frecuencia, duración) ni sus reglas.
7. **Corrección (CP-560, CP-566):** no se definen longitudes de motivo y descripción ni si el técnico puede corregir. Supuesto: motivo hasta 150 caracteres (como en HU-29); solo el Veterinario.
8. **«Disponible en Farmacia Local» (CP-571, CP-572):** no existe ese concepto en el inventario. Supuesto: producto activo con stock > 0. ¿Hay una ubicación o categoría «Farmacia Local»?
9. **Stock (CP-577, CP-578, CP-585):** ¿registrar insumos descuenta stock? Ya existe la «Salida por uso clínico» de HU-07 (Módulo 3, `POST /inventory/clinical-uses`), que descuenta por lote y responde 409 si no hay unidades. Se recomienda que HU-43 la reutilice en lugar de duplicar la lógica; la semilla ya carga lotes para los insumos.
10. **Duplicados (CP-584):** ¿se consolida la línea o se rechaza?
11. **Concurrencia (CP-548):** la HU pide «bloqueo optimista/pesimista». Hay que acordar si el cliente envía una versión de la cita.
12. **Formato de fecha:** `DD-MM-AAAA HH:mm` es formato de presentación; la API debe responder en ISO 8601.
