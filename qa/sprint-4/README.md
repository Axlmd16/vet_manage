# QA Sprint 4 · Módulo 1 (HU-30, HU-32 y HU-43)

Casos de prueba **CP-519 a CP-586** para tres historias:

- **HU-30:** Registro de atención clínica.
- **HU-32:** Corrección de atención clínica.
- **HU-43:** Registrar insumos utilizados.

Las pruebas se escribieron **antes de la implementación** (test-first), a partir de los criterios de aceptación de las HU.

## Contenido

| Ruta | Descripción |
|---|---|
| `casos-prueba.md` | Matriz de casos con su técnica de diseño, más los supuestos y preguntas abiertas para el PO |
| `../../vet-manage-api/test/qa/api/sprint-4-atencion-clinica.qa-spec.ts` | Suite de integración API: 3 criterios de entrada y 67 casos |
| `e2e/tests/sprint4-ui.qa.spec.ts` | Suite E2E con Playwright: interfaz, mensajes, permisos, XSS, responsive y accesibilidad de los modales |
| `../staging/seed/qa-seed-sprint4.sql` | Datos semilla del sprint (cargados por `seed-staging.sh`) |
| `run-unit-api.sh`, `run-e2e.sh` | Ejecutores que usa el pipeline `QA Regresión Módulo 1` |

## Ejecutar

```bash
bash qa/staging/scripts/deploy-staging.sh   # si Staging no está levantado
bash qa/staging/scripts/seed-staging.sh
bash qa/sprint-4/run-unit-api.sh
bash qa/sprint-4/run-e2e.sh
```

### Casos pendientes de implementación y modo estricto

- **Ruta que no existe:** si la API responde 404 «Cannot <MÉTODO> …», sus casos quedan **omitidos** con el motivo «Pendiente de implementación». Lo mismo ocurre en E2E si falta la interfaz. Así el pipeline no falla mientras el equipo desarrolla.
- **Al cerrar el sprint:** se ejecuta con `QA_S4_STRICT=1`, y un caso pendiente pasa a **fallar**.
- **Siempre corren** los criterios de entrada `CE-S4-01` a `CE-S4-03`, que verifican la semilla.

### Contrato API propuesto

Está centralizado en `CONTRACT` de la suite API. Si el equipo publica rutas o nombres de campos distintos, se ajusta solo ese objeto y los mapeos de respuesta.

| Acción | Ruta |
|---|---|
| Registrar o listar atenciones (HU-30) | `POST` / `GET /pets/:patientId/clinical-history/attentions` |
| Registrar corrección (HU-32) | `POST /pets/:patientId/clinical-history/attentions/:attentionId/corrections` |
| Agregar o listar insumos de la cita en curso (HU-43) | `POST` / `GET /scheduling/appointments/:appointmentId/supplies` |
| Buscar insumos disponibles (HU-43) | `GET /pets/clinical-supplies?search=` |

Cuerpo de la atención: `{ appointmentId, reason, diagnosis, observations?, prescription?, supplies?: [{ productId, quantity }] }`.

## Flujo en el pipeline

1. El equipo integra su HU en `development`.
2. QA actualiza `test/sprint-4-qa` con `git merge upstream/development` y hace push.
3. El push a `test/**` dispara `QA Regresión Módulo 1`, que:
   - despliega Staging;
   - carga la semilla (incluida la de Sprint 4);
   - corre `qa/sprint-*/run-unit-api.sh` y `run-e2e.sh` de **todos** los sprints, como regresión.

## Qué probar (recomendaciones)

1. **Reglas de estado de la cita.** Es el mayor riesgo: solo «En curso» admite atención, y al guardar pasa a «Finalizada» en la misma transacción (CP-537 a CP-542, CP-553).
2. **Concurrencia real** (CP-548, CP-567). El registro debe fallar a nivel de base de datos, con una restricción única por cita o una actualización condicional del estado. Validar antes de insertar no basta: en Sprint 3 aparecieron cuatro defectos de doble guardado (S3-008, S3-012, S3-017, S3-022).
3. **Inmutabilidad y trazabilidad** (HU-32). El original no debe poder modificarse por ninguna ruta (CP-564), y cada corrección guarda usuario, fecha y vínculo (CP-554, CP-562).
4. **Valores límite** de razón (10–200), observaciones (100 palabras, contando palabras y no espacios) y cantidad (> 0, entera, ≤ stock).
5. **Integración con inventario.** HU-07 del Módulo 3 ya tiene la «Salida por uso clínico» (`POST /inventory/clinical-uses`), que descuenta por lote. HU-43 debería reutilizarla para no tener dos formas de descontar stock.
6. **Permisos por rol** en API y en interfaz:
   - Solo el Veterinario registra y corrige.
   - El Técnico solo agrega insumos.
7. **Seguridad:** XSS almacenado en textos libres (diagnóstico, receta, observaciones), validación del tipo y tamaño de los adjuntos, inyección SQL en la búsqueda de insumos.
8. **Mensajes:** una sola vez y junto al campo, la lección de Sprint 3 (CP-598).
9. **Fecha y hora:** `DD-MM-AAAA HH:mm` en la interfaz, ISO 8601 en la API y zona America/Guayaquil.

Los puntos que las HU no definen están listados en «Supuestos y preguntas abiertas» de `casos-prueba.md`. Deben confirmarse con el PO antes de ejecutar en modo estricto.
