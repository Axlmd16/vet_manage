# QA Sprint 3 · HU-08, HU-10, HU-11, HU-21, HU-22 y HU-40

Casos de prueba CP-359 a CP-518 (matriz "Matrices para QA", pestañas *Matriz de casos de prueba* y *Evidencia de Ejecución*).

## Contenido

| Ruta | Descripción |
|---|---|
| `evidencias/CP-xxx/` | Capturas de la ejecución de cada caso en Staging (interfaz y respuestas de la API). Los casos bloqueados (CP-446, CP-449, CP-451) no tienen capturas. |
| `run-unit-api.sh` | Ejecuta la suite de integración API del sprint contra Staging. |
| `tools/api-evidence.mjs` | Genera evidencias HTML/PNG a partir de los reportes de la suite API. |
| `../../vet-manage-api/test/qa/api/sprint-3-pacientes-procedimientos-vacunaciones.qa-spec.ts` | Suite API (43 casos de integración API, RBAC, autenticación, idempotencia e interoperabilidad con agenda y vacunaciones). |
| `../staging/seed/qa-seed-sprint3.sql` | Datos del sprint (citas, vacunaciones, procedimientos y pacientes Canela/Sombra), aplicados por `seed-staging.sh`. |

## Ejecutar la suite API

```bash
bash qa/staging/scripts/deploy-staging.sh   # si Staging no está levantado
bash qa/staging/scripts/seed-staging.sh
bash qa/sprint-3/run-unit-api.sh
```

Los reportes quedan en `qa/sprint-3/reports/api` (junit, json y datos de evidencia por CP). Cada prueba restaura la semilla antes de ejecutarse.

La suite valida el resultado esperado de la matriz, por eso los defectos abiertos aparecen como pruebas fallidas:

| Caso | Defecto |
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
