# QA Sprint 3 · Módulo 1 (HU-08 a HU-11, HU-21 a HU-23, HU-29, HU-37 a HU-40)

Casos de prueba CP-268 a CP-357 (Jostin Jimenez: HU-09, HU-29, HU-37, HU-38, HU-39 y HU-23) y CP-359 a CP-518 (Darwin Sarango: HU-08, HU-10, HU-11, HU-21, HU-22 y HU-40).

## Contenido

| Ruta | Descripción |
|---|---|
| `evidencias/CP-xxx/` | Capturas de la ejecución de cada caso en Staging (interfaz y respuestas de la API). Los casos bloqueados (CP-446, CP-449, CP-451) no tienen capturas. |
| `run-unit-api.sh` | Ejecuta la suite de integración API del sprint contra Staging. |
| `tools/api-evidence.mjs` | Genera evidencias HTML/PNG a partir de los reportes de la suite API. |
| `../../vet-manage-api/test/qa/api/sprint-3-pacientes-procedimientos-vacunaciones.qa-spec.ts` | Suite API (43 casos de integración API, RBAC, autenticación, idempotencia e interoperabilidad con agenda y vacunaciones · CP-359 a CP-518). |
| `../../vet-manage-api/test/qa/api/sprint-3-baja-historia-catalogo-vacunaciones.qa-spec.ts` | Suite API (42 casos de integración API, RBAC, autenticación, concurrencia, XSS y desempeño para HU-09, HU-29, HU-37, HU-38, HU-39 y HU-23 · CP-268 a CP-357). |
| `../staging/seed/qa-seed-sprint3.sql` | Datos del sprint (citas, vacunaciones, procedimientos y pacientes Canela/Sombra), aplicados por `seed-staging.sh`. |

## Ejecutar la suite API

```bash
bash qa/staging/scripts/deploy-staging.sh   # si Staging no está levantado
bash qa/staging/scripts/seed-staging.sh
bash qa/sprint-3/run-unit-api.sh
```

Los reportes quedan en `qa/sprint-3/reports/api` (junit, json y datos de evidencia por CP). Cada prueba restaura la semilla antes de ejecutarse.

La suite valida el resultado esperado de la matriz. En la re-prueba del 08-12-2026 (rama `test/sprint-3-qa` con `development` en `11573eb`) pasan los 43 casos, incluidos los que detectaban defectos:

| Caso | Defecto corregido |
|---|---|
| CP-392 | S3-008 · Doble actualización concurrente genera dos registros de auditoría |
| CP-409 | S3-010 · Se inactiva un paciente con una cita En curso |
| CP-416 | S3-012 · Doble inactivación concurrente responde 200/200 y duplica la auditoría |
| CP-429 | S3-013 · Se activa un paciente cuyo cliente está dado de baja |
| CP-430 | S3-014 · Se activa un paciente cuyo cliente está Inactivo |
| CP-431 | S3-015 · Activar un paciente ya Activo responde 200 en lugar de 409 |
| CP-436 | S3-017 · Activaciones concurrentes duplican la auditoría |
| CP-457 | S3-018 · El catálogo de procedimientos no está integrado con la agenda |
| CP-459 | S3-022 · Doble baja concurrente de procedimiento duplica la auditoría |
| CP-509 | S3-028 · Se edita la vacunación de un paciente dado de baja |

Ajustes de la re-prueba por cambios intencionales del equipo:

- CP-404 y CP-413: el mensaje de bloqueo pasó a "El paciente tiene citas programadas, confirmadas o en curso…" (corrección de S3-010).
- CP-418: según la matriz de roles actualizada, el Veterinario puede inactivar pacientes (HU-10); sigue sin poder activarlos (CP-439).
- CP-457: la cita usa el servicio de agenda vinculado al procedimiento (`servicios.procedure_id`), no el id del procedimiento.

## Regresión del 09-12-2026

Staging desplegado desde `test/sprint-3-qa` con `development` en `11573eb` (PR #75). Se ejecutaron de nuevo los 160 casos de interfaz y la suite API.

| Ejecución | Resultado |
|---|---|
| Suite API (`run-unit-api.sh`) | 43 de 43 aprobadas |
| Casos de interfaz CP-359 a CP-518 | 152 aprobados, 5 fallidos, 3 bloqueados (CP-446, CP-449, CP-451) |

Hallazgos de la regresión:

| Caso | HU | Hallazgo |
|---|---|---|
| CP-365, CP-370 | HU-08 | Los campos 'Peso (kg)' y 'Talla (cm)' descartan en silencio lo que no admiten y se guarda otro valor: '10000' kg queda '1000' y '-1' cm queda '1', ambos con "Datos del paciente actualizados exitosamente". |
| CP-473 | HU-21 | El campo 'Dosis' hace lo mismo: '-1 ml' se registra como '1 ml' y '10000 ml' como '1000 ml', con "Vacunación registrada exitosamente". |
| CP-438 | HU-11 | Regresión: durante la activación el botón sigue diciendo 'Activar' (deshabilitado) en vez de 'Activando…'. El texto se quitó en `f2cbd21a` (07-12). |
| CP-452 | HU-40 | Discrepancia documental: la HU-40 nombra como actores al Administrador y al Técnico Veterinario, pero la matriz de roles (sección 2.9) y los permisos desde `d1242422` (07-12) dan la baja solo a Gerente y Veterinario. |

Cambios intencionales del equipo que modifican el resultado esperado de la matriz (la automatización ya los considera):

- La tabla de vacunaciones de la ficha ya no muestra lote, laboratorio ni responsable; se ven en 'Ver detalle' (`f2cbd21a`).
- La ficha agrupa sus botones en 'Acciones del paciente' y 'Inactivar' pasó a la columna 'Acciones' de la lista (PR #72).
- El Veterinario puede inactivar pacientes (matriz de roles del 08-12): CP-408 y CP-418.
- 'Activar' aparece en la columna 'Acciones' de los pacientes inactivos (S3-016): CP-399.
- Los mensajes de fecha de nacimiento dependen del tipo de error (PR #73): CP-368 y CP-382.
- Inactivar o activar un procedimiento pide confirmación (S3-020) y la agenda usa los procedimientos como servicios (S3-018).

## Suite API de HU-09, HU-29, HU-37, HU-38, HU-39 y HU-23 (CP-268 a CP-357)

Integrada en `vet-manage-api/test/qa/api/sprint-3-baja-historia-catalogo-vacunaciones.qa-spec.ts` (42 casos ejecutados automáticamente por `qa/sprint-3/run-unit-api.sh` y el pipeline `.github/workflows/qa.yml`).

- **Re-prueba del 09-12-2026 (`development` en `11573eb`)**: 41 de 42 casos API aprobados; 1 defecto abierto detectado por la suite:
  - `CP-324 (DEF-S3-14 · HU-38)`: dos `PATCH /procedure-types/:id/inactivate` concurrentes responden `[200, 200]` en lugar de `200` y `409 Conflict`.
- **Defecto UI abierto (verificado con Playwright)**:
  - `CP-347 (DEF-S3-20 · HU-23)`: la tabla de vacunaciones desborda horizontalmente (`764px` en contenedor de `672px`) y omitió la columna *Responsable* exigida por el Escenario 1 de HU-23.
