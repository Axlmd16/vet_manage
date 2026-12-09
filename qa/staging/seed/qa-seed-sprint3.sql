-- Datos QA del Sprint 3 (HU-08, HU-10, HU-11, HU-21, HU-22, HU-40) que la interfaz aún no permite preparar.
-- Se ejecuta después de qa-seed.sql (seed-staging.sh) y queda incluido en el respaldo qa-seed.dump.
-- Los pacientes de la semilla QA se ubican por nombre y cédula del cliente, porque el seed de la
-- aplicación (agendamiento) también crea pacientes con nombres repetidos (por ejemplo, «Luna»).
-- Las horas de las citas se guardan como hora local de la clínica sin zona horaria, igual que el seed de agendamiento.
-- Es idempotente: cada bloque solo inserta lo que todavía no existe.

BEGIN;

-- ─── Citas (HU-10 Esc. 4 y HU-11): el menú «Agenda» todavía muestra «Próximamente» ───
-- Sala «Consultorio 1» de «Sucursal Centro» y servicio «Consulta general» vienen del seed de agendamiento.
WITH ref AS (
  SELECT
    (SELECT s.id FROM salas s JOIN sucursales su ON su.id = s.sucursal_id
      WHERE su.nombre = 'Sucursal Centro' AND s.nombre = 'Consultorio 1') AS sala_id,
    (SELECT id FROM servicios WHERE nombre = 'Consulta general') AS servicio_id,
    (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105010746') AS vet_id,
    (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105011488') AS recep_id
), hoy AS (
  -- Fechas relativas al día de carga (hora local sin zona, como guarda Agendamiento): «desfase» es días y hora
  -- desde hoy, para que la cita futura siga siéndolo y se pueda cancelar con las 24 horas que exige la agenda.
  SELECT date_trunc('day', NOW() AT TIME ZONE 'America/Guayaquil') AS d
), qa_citas (paciente, cedula_cliente, desfase, estado, motivo) AS (
  VALUES
    ('Firulais', '1105017030', INTERVAL '7 days 10 hours', 'PROGRAMADA', 'QA SP-03: cita futura programada (HU-10 Esc. 4)'),
    ('Luna',     '1105017030', INTERVAL '10 days 9 hours', 'CONFIRMADA', 'QA SP-03: cita futura confirmada (HU-10 Esc. 4)'),
    ('Michi',    '1105017402', INTERVAL '-20 days 11 hours', 'FINALIZADA', 'QA SP-03: cita pasada finalizada (HU-10 Esc. 4)'),
    ('Michi',    '1105017402', INTERVAL '5 days 11 hours', 'CANCELADA',  'QA SP-03: cita futura cancelada (HU-10 Esc. 4)')
)
INSERT INTO citas (id, tipo, fecha_hora, fecha_hora_fin, motivo, estado, importe_reserva,
                   paciente_id, sala_id, servicio_id, veterinario_id, registrada_por_id, creado_en, actualizado_en)
SELECT gen_random_uuid(), 'CONSULTA', hoy.d + q.desfase, hoy.d + q.desfase + INTERVAL '30 minutes', q.motivo, q.estado::"EstadoCita", 0,
       pa.id, ref.sala_id, ref.servicio_id, ref.vet_id, ref.recep_id, NOW(), NOW()
FROM qa_citas q
CROSS JOIN ref
CROSS JOIN hoy
JOIN persons pe ON pe.identification = q.cedula_cliente
JOIN clients c ON c.person_id = pe.id
JOIN patients pa ON pa.client_id = c.id AND pa.name = q.paciente
WHERE NOT EXISTS (SELECT 1 FROM citas ci WHERE ci.motivo = q.motivo);

-- ─── Vacunaciones de Rocky (HU-10 Esc. 3, HU-11 Esc. 3 y HU-22 Esc. 10) ───
-- QA-R01: vigente. ANU-01: anulada (la anulación HU-24 se desarrolla en el SP-05).
WITH ref AS (
  SELECT
    (SELECT pa.id FROM patients pa JOIN clients c ON c.id = pa.client_id JOIN persons pe ON pe.id = c.person_id
      WHERE pa.name = 'Rocky' AND pe.identification = '1105016669') AS rocky_id,
    (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105010746') AS vet_id
), qa_vac (lot, fecha, status, void_reason, observations) AS (
  VALUES
    ('QA-R01', DATE '2026-12-01', 'ACTIVE', NULL, 'QA SP-03: vacunación vigente'),
    ('ANU-01', DATE '2026-11-15', 'VOIDED', 'Registro duplicado', 'QA SP-03: vacunación anulada')
)
INSERT INTO vaccinations (id, patient_id, product_id, vaccine_id, vaccine_name, laboratory, lot, dose_amount, dose_unit,
                          application_date, next_dose_date, observations, status, voided_at, voided_by_id, void_reason,
                          applied_by_id, created_at)
SELECT gen_random_uuid(), ref.rocky_id, NULL, 'static-rabia', 'Rabia', 'Zoetis', v.lot, 1, 'ML',
       v.fecha, NULL, v.observations, v.status::"VaccinationStatus",
       CASE WHEN v.status = 'VOIDED' THEN NOW() END,
       CASE WHEN v.status = 'VOIDED' THEN ref.vet_id END,
       v.void_reason, ref.vet_id, NOW()
FROM qa_vac v CROSS JOIN ref
WHERE NOT EXISTS (SELECT 1 FROM vaccinations x WHERE x.lot = v.lot AND x.patient_id = ref.rocky_id);

-- ─── Catálogo de procedimientos (HU-40) ───
INSERT INTO procedure_types (id, name, description, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Cirugía QA', 'Tipo de procedimiento QA del Sprint 3 (HU-40).', true, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM procedure_types WHERE name = 'Cirugía QA');

WITH qa_proc (name, price) AS (
  VALUES ('Castración Felina QA', 45.00), ('Ecografía Abdominal QA', 30.00),
         ('Profilaxis Dental QA', 25.00), ('Vacunación a domicilio QA', 15.00)
)
INSERT INTO procedures (id, procedure_type_id, name, description, base_price, prerequisites,
                        requires_hospitalization, is_active, created_at, updated_at)
SELECT gen_random_uuid(), t.id, q.name, 'Procedimiento QA del Sprint 3 (HU-40).', q.price, 'Ayuno de 8 horas', false, true, NOW(), NOW()
FROM qa_proc q JOIN procedure_types t ON t.name = 'Cirugía QA'
WHERE NOT EXISTS (SELECT 1 FROM procedures p WHERE p.name = q.name);

-- ─── Casos de criterios no contemplados en las HU (revisión QA) ───
-- Canela: paciente activo con una cita «En curso» (HU-10). Sombra: paciente inactivo de un cliente dado de baja (HU-08, HU-11).
INSERT INTO patients (id, name, gender, birth_date, weight_kg, height_cm, reproductive_status, color, status, client_id, species_id, breed_id, created_at, updated_at)
SELECT gen_random_uuid(), q.name, q.gender::"Gender", q.birth, q.weight, q.height, q.repro::"ReproductiveStatus", q.color, q.status::"RecordStatus", c.id, s.id, b.id, NOW(), NOW()
FROM (VALUES
  ('Canela', 'FEMALE', DATE '2022-07-10', 9.5, 38, 'STERILIZED', 'Canela', 'ACTIVE', '1105016669', 'Canino', 'Mestizo'),
  ('Sombra', 'MALE',   DATE '2020-10-05', 4.6, 25, 'STERILIZED', 'Negro',  'INACTIVE', '1105018145', 'Felino', 'Mestizo')
) AS q(name, gender, birth, weight, height, repro, color, status, cedula, especie, raza)
JOIN persons pe ON pe.identification = q.cedula
JOIN clients c ON c.person_id = pe.id
JOIN species s ON s.name = q.especie
JOIN breeds b ON b.species_id = s.id AND b.name = q.raza
WHERE NOT EXISTS (SELECT 1 FROM patients x WHERE x.client_id = c.id AND x.name = q.name);

INSERT INTO citas (id, tipo, fecha_hora, fecha_hora_fin, motivo, estado, importe_reserva,
                   paciente_id, sala_id, servicio_id, veterinario_id, registrada_por_id, creado_en, actualizado_en)
SELECT gen_random_uuid(), 'CONSULTA', TIMESTAMP '2026-12-05 08:00', TIMESTAMP '2026-12-05 08:30',
       'QA SP-03: cita en curso (revisión QA HU-10)', 'EN_CURSO'::"EstadoCita", 0, pa.id,
       (SELECT s.id FROM salas s JOIN sucursales su ON su.id = s.sucursal_id WHERE su.nombre = 'Sucursal Centro' AND s.nombre = 'Consultorio 1'),
       (SELECT id FROM servicios WHERE nombre = 'Consulta general'),
       (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105010746'),
       (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105011488'), NOW(), NOW()
FROM patients pa JOIN clients c ON c.id = pa.client_id JOIN persons pe ON pe.id = c.person_id
WHERE pa.name = 'Canela' AND pe.identification = '1105016669'
  AND NOT EXISTS (SELECT 1 FROM citas ci WHERE ci.motivo = 'QA SP-03: cita en curso (revisión QA HU-10)');

-- Vacunaciones vigentes de pacientes inactivo y dado de baja (HU-22).
INSERT INTO vaccinations (id, patient_id, product_id, vaccine_id, vaccine_name, laboratory, lot, dose_amount, dose_unit,
                          application_date, observations, status, applied_by_id, created_at)
SELECT gen_random_uuid(), pa.id, NULL, 'static-triple-felina', 'Triple felina', 'Boehringer Ingelheim', q.lot, 1, 'ML',
       DATE '2026-10-01', 'QA SP-03: revisión QA HU-22', 'ACTIVE'::"VaccinationStatus",
       (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105010746'), NOW()
FROM (VALUES ('Nube Inactiva', 'INA-01'), ('Nube Baja', 'BAJA-01')) AS q(paciente, lot)
JOIN patients pa ON pa.name = q.paciente
JOIN clients c ON c.id = pa.client_id JOIN persons pe ON pe.id = c.person_id AND pe.identification = '1105016669'
WHERE NOT EXISTS (SELECT 1 FROM vaccinations x WHERE x.lot = q.lot AND x.patient_id = pa.id);

-- Tipo de procedimiento inactivo con un procedimiento inactivo (HU-40).
INSERT INTO procedure_types (id, name, description, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Tipo QA Inactivo', 'Tipo inactivo para la revisión QA de HU-40.', false, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM procedure_types WHERE name = 'Tipo QA Inactivo');

INSERT INTO procedures (id, procedure_type_id, name, description, base_price, prerequisites,
                        requires_hospitalization, is_active, created_at, updated_at)
SELECT gen_random_uuid(), t.id, 'Curación QA', 'Procedimiento de un tipo inactivo (revisión QA HU-40).', 20.00, NULL, false, false, NOW(), NOW()
FROM procedure_types t
WHERE t.name = 'Tipo QA Inactivo' AND NOT EXISTS (SELECT 1 FROM procedures p WHERE p.name = 'Curación QA');

COMMIT;
