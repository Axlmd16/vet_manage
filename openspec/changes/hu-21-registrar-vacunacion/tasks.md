## 0. Coordinación (antes de programar)

- [ ] 0.1 Acordar con el Módulo 3 (Inventario) el servicio de solo lectura exportado por `InventoryModule` (productos activos por categoría, con su marca) y la creación de la categoría «Vacunas» con productos y marcas.
- [ ] 0.2 Avisar al grupo del cambio de esquema (tabla `vaccinations`).

## 1. Base de datos

- [ ] 1.1 Crear `prisma/schema/vaccinations.prisma` con el modelo `Vaccination` y el enum `DoseUnit`; agregar las relaciones inversas en `Patient`, `Product` y `User` sin reformatear los demás archivos.
- [ ] 1.2 Generar la migración `add_vaccinations` con `prisma migrate diff` (la verificación en una base vacía queda para QA).

## 2. Módulo de vacunaciones (API)

- [ ] 2.1 Crear `src/modules/vaccinations/` desde `_template` y registrarlo en `app.module.ts`.
- [ ] 2.2 Agregar `AUDIT_MODULES.vaccinations = 'Vacunaciones'` al catálogo de auditoría.
- [ ] 2.3 Crear `services/vaccination-rules.ts` con los mensajes, las expresiones de dosis y lote, y la validación de fechas (reutilizando `birth-date.ts`).
- [ ] 2.4 Crear `ListVaccinesService` (usa el servicio exportado por inventario) y `GET /vaccinations/vaccines` con `vaccinations:create`.
- [ ] 2.5 Crear `RegisterVaccinationService`: paciente (404 / 409 si no está activo), validación completa, vacuna disponible, responsable y fecha del servidor, transacción con auditoría.
- [ ] 2.6 Crear `ListPatientVaccinationsService` y las rutas `POST` y `GET /patients/:patientId/vaccinations`.
- [ ] 2.7 Pruebas unitarias:
  - positivos: registro completo, sin opcionales, responsable y fecha automáticos, lista ordenada;
  - negativos: obligatorios vacíos, fecha futura, inexistente o mal escrita, anterior al nacimiento, próxima fecha igual o anterior, dosis «0 ml» / «abc» / «1» / «-1 ml», lote «A 12#», vacuna no disponible, paciente inactivo o dado de baja, 404, auditoría que falla;
  - valor límite: fecha hoy y mañana, igual al nacimiento, próxima +1 día, dosis 0,01 y 9999,99 contra 10000, lote 20/21, observaciones 500/501;
  - permisos del controlador y catálogo de roles (`vaccinations:create` solo Veterinario y Técnico).

## 3. Frontend

- [ ] 3.1 Servicio `vaccinations-api.ts` (vacunas, lista y registro) con su prueba.
- [ ] 3.2 Sección «Vacunaciones» en la ficha del paciente y botón «Registrar vacunación» según permisos y estado.
- [ ] 3.3 Formulario con peso vigente, selector de vacuna con laboratorio en solo lectura y validación en el cliente.
- [ ] 3.4 Pruebas: visibilidad por rol y estado, peso vigente, registro exitoso, campos inválidos resaltados, error de la API y cancelar.

## 4. Verificación

- [ ] 4.1 API y frontend: pruebas, lint, `tsc` y build.
- [ ] 4.2 Migración en base vacía y pruebas e2e: a cargo de QA.
