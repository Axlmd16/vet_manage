-- Datos QA del Sprint 4 (HU-30 Registro de atención clínica, HU-32 Corrección de atención clínica,
-- HU-43 Registrar insumos utilizados). Se ejecuta después de qa-seed-sprint3.sql (seed-staging.sh)
-- y queda incluido en el respaldo qa-seed.dump.
-- Usa una clienta propia (Carmen Salinas QA S4) para no cambiar los datos que validan los Sprint 1 a 3
-- (por ejemplo, CP-06-01 espera que Pedro Castillo tenga solo a Firulais y Luna).
-- Es idempotente: cada bloque solo inserta lo que todavía no existe.

BEGIN;

-- ─── Clienta activa del Sprint 4 ───
INSERT INTO persons (id, identification, first_name, last_name, email, phone, address, created_at, updated_at)
VALUES (gen_random_uuid(), '1105022402', 'Carmen', 'Salinas QA S4', 'carmen.salinas@correo.test', '0987000040',
        'Av. Orillas del Zamora y Segundo Cueva Celi, Loja', NOW(), NOW())
ON CONFLICT (identification) DO NOTHING;
INSERT INTO clients (id, person_id, status, created_at, updated_at)
SELECT gen_random_uuid(), p.id, 'ACTIVE', NOW(), NOW() FROM persons p WHERE p.identification = '1105022402'
ON CONFLICT (person_id) DO NOTHING;

-- ─── Pacientes del Sprint 4 ───
-- Bruno: consulta «En curso» (HU-30 camino feliz, límites, concurrencia, HU-43 Esc. 1).
-- Kira: procedimiento «Sutura de herida» «En curso» (HU-43 Esc. 2).
-- Olivia: citas en estados no válidos para registrar atención (HU-30).
-- Tango: paciente Inactivo con una cita «En curso» forzada por semilla (HU-30 Esc. Paciente inactivo).
-- Pelusa: paciente activo con cita «En curso» y SIN historia clínica (criterio no definido en HU-30).
INSERT INTO patients (id, name, gender, birth_date, weight_kg, height_cm, reproductive_status, color, status, client_id, species_id, breed_id, created_at, updated_at)
SELECT gen_random_uuid(), q.name, q.gender::"Gender", q.birth, q.weight, q.height, q.repro::"ReproductiveStatus", q.color, q.status::"RecordStatus", c.id, s.id, b.id, NOW(), NOW()
FROM (VALUES
  ('Bruno',  'MALE',   DATE '2021-03-14', 22.4, 55, 'STERILIZED', 'Café',      'ACTIVE'),
  ('Kira',   'FEMALE', DATE '2019-08-02', 18.0, 50, 'STERILIZED', 'Atigrado',  'ACTIVE'),
  ('Olivia', 'FEMALE', DATE '2023-01-20', 6.2,  30, 'NOT_STERILIZED',     'Blanco',    'ACTIVE'),
  ('Tango',  'MALE',   DATE '2018-11-11', 25.0, 58, 'NOT_STERILIZED',     'Negro',     'INACTIVE'),
  ('Pelusa', 'FEMALE', DATE '2024-05-05', 3.1,  22, 'NOT_STERILIZED',     'Gris',      'ACTIVE')
) AS q(name, gender, birth, weight, height, repro, color, status)
JOIN persons pe ON pe.identification = '1105022402'
JOIN clients c ON c.person_id = pe.id
JOIN species s ON s.name = 'Canino'
JOIN breeds b ON b.species_id = s.id AND b.name = 'Mestizo'
WHERE NOT EXISTS (SELECT 1 FROM patients x WHERE x.client_id = c.id AND x.name = q.name);

-- Historias clínicas (HU-29) de los pacientes que la requieren para registrar atenciones. Pelusa no tiene.
INSERT INTO clinical_histories (id, patient_id, antecedents, current_status, created_by_user_id, created_at, updated_at)
SELECT gen_random_uuid(), pa.id, 'QA SP-04: sin antecedentes relevantes', 'QA SP-04: estable',
       (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105010746'), NOW(), NOW()
FROM patients pa
JOIN clients c ON c.id = pa.client_id
JOIN persons pe ON pe.id = c.person_id AND pe.identification = '1105022402'
WHERE pa.name IN ('Bruno', 'Kira', 'Olivia', 'Tango')
  AND NOT EXISTS (SELECT 1 FROM clinical_histories h WHERE h.patient_id = pa.id);

-- Toby (de Rosa Jaramillo, clienta Inactiva) también recibe historia clínica para probar «cliente inactivo».
INSERT INTO clinical_histories (id, patient_id, antecedents, current_status, created_by_user_id, created_at, updated_at)
SELECT gen_random_uuid(), pa.id, 'QA SP-04: sin antecedentes relevantes', 'QA SP-04: estable',
       (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105010746'), NOW(), NOW()
FROM patients pa
JOIN clients c ON c.id = pa.client_id
JOIN persons pe ON pe.id = c.person_id AND pe.identification = '1105017774'
WHERE pa.name = 'Toby' AND NOT EXISTS (SELECT 1 FROM clinical_histories h WHERE h.patient_id = pa.id);

-- ─── Procedimiento «Sutura de herida» con su servicio de agenda (HU-43 Esc. 2) ───
INSERT INTO procedure_types (id, name, description, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Cirugía menor QA S4', 'Tipo de procedimiento QA del Sprint 4 (HU-43).', true, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM procedure_types WHERE name = 'Cirugía menor QA S4');

INSERT INTO procedures (id, procedure_type_id, name, description, base_price, prerequisites,
                        requires_hospitalization, is_active, created_at, updated_at)
SELECT gen_random_uuid(), t.id, 'Sutura de herida', 'Cierre de herida con sutura (QA Sprint 4, HU-43).', 35.00, NULL, false, true, NOW(), NOW()
FROM procedure_types t
WHERE t.name = 'Cirugía menor QA S4' AND NOT EXISTS (SELECT 1 FROM procedures p WHERE p.name = 'Sutura de herida');

INSERT INTO servicios (id, nombre, descripcion, duracion_maxima_min, estado, procedure_id, creado_en, actualizado_en)
SELECT gen_random_uuid(), 'Sutura de herida', 'Servicio de agenda del procedimiento Sutura de herida (QA Sprint 4).', 60, true, p.id, NOW(), NOW()
FROM procedures p
WHERE p.name = 'Sutura de herida' AND NOT EXISTS (SELECT 1 FROM servicios s WHERE s.nombre = 'Sutura de herida');

-- ─── Citas del Sprint 4 ───
-- Horas relativas al día de carga (hora local sin zona, como guarda Agendamiento). Todas con la veterinaria QA.
WITH ref AS (
  SELECT
    (SELECT s.id FROM salas s JOIN sucursales su ON su.id = s.sucursal_id
      WHERE su.nombre = 'Sucursal Centro' AND s.nombre = 'Consultorio 1') AS consultorio_id,
    (SELECT s.id FROM salas s JOIN sucursales su ON su.id = s.sucursal_id
      WHERE su.nombre = 'Sucursal Centro' AND s.tipo = 'QUIROFANO' ORDER BY s.nombre LIMIT 1) AS quirofano_id,
    (SELECT id FROM servicios WHERE nombre = 'Consulta general') AS consulta_id,
    (SELECT id FROM servicios WHERE nombre = 'Sutura de herida') AS sutura_id,
    (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105010746') AS vet_id,
    (SELECT u.id FROM users u JOIN persons p ON p.id = u.person_id WHERE p.identification = '1105011488') AS recep_id
), hoy AS (
  SELECT date_trunc('day', NOW() AT TIME ZONE 'America/Guayaquil') AS d
), qa_citas (paciente, cedula_cliente, tipo, desfase, estado, motivo) AS (
  VALUES
    ('Bruno',  '1105022402', 'CONSULTA', INTERVAL '0 days 8 hours',   'EN_CURSO',   'QA SP-04: consulta en curso (HU-30, HU-43)'),
    ('Kira',   '1105022402', 'CIRUGIA',  INTERVAL '0 days 9 hours',   'EN_CURSO',   'QA SP-04: procedimiento Sutura de herida en curso (HU-43 Esc. 2)'),
    ('Olivia', '1105022402', 'CONSULTA', INTERVAL '3 days 10 hours',  'PROGRAMADA', 'QA SP-04: cita programada (HU-30 estado no válido)'),
    ('Olivia', '1105022402', 'CONSULTA', INTERVAL '4 days 10 hours',  'CONFIRMADA', 'QA SP-04: cita confirmada (HU-30 estado no válido)'),
    ('Olivia', '1105022402', 'CONSULTA', INTERVAL '5 days 10 hours',  'CANCELADA',  'QA SP-04: cita cancelada (HU-30 estado no válido)'),
    ('Olivia', '1105022402', 'CONSULTA', INTERVAL '-2 days 10 hours', 'NO_ASISTIO', 'QA SP-04: cita no asistió (HU-30 estado no válido)'),
    ('Olivia', '1105022402', 'CONSULTA', INTERVAL '-9 days 10 hours', 'FINALIZADA', 'QA SP-04: cita finalizada sin atención (HU-30 estado no válido)'),
    ('Tango',  '1105022402', 'CONSULTA', INTERVAL '0 days 11 hours',  'EN_CURSO',   'QA SP-04: cita en curso de paciente inactivo (HU-30)'),
    ('Pelusa', '1105022402', 'CONSULTA', INTERVAL '0 days 12 hours',  'EN_CURSO',   'QA SP-04: cita en curso sin historia clínica (HU-30)'),
    ('Toby',   '1105017774', 'CONSULTA', INTERVAL '0 days 13 hours',  'EN_CURSO',   'QA SP-04: cita en curso de cliente inactivo (HU-30)')
)
INSERT INTO citas (id, tipo, fecha_hora, fecha_hora_fin, motivo, estado, importe_reserva,
                   paciente_id, sala_id, servicio_id, veterinario_id, registrada_por_id, creado_en, actualizado_en)
SELECT gen_random_uuid(), q.tipo::"TipoCita", hoy.d + q.desfase, hoy.d + q.desfase + INTERVAL '30 minutes', q.motivo,
       q.estado::"EstadoCita", 0, pa.id,
       CASE WHEN q.tipo = 'CIRUGIA' THEN COALESCE(ref.quirofano_id, ref.consultorio_id) ELSE ref.consultorio_id END,
       CASE WHEN q.tipo = 'CIRUGIA' THEN ref.sutura_id ELSE ref.consulta_id END,
       ref.vet_id, ref.recep_id, NOW(), NOW()
FROM qa_citas q
CROSS JOIN ref
CROSS JOIN hoy
JOIN persons pe ON pe.identification = q.cedula_cliente
JOIN clients c ON c.person_id = pe.id
JOIN patients pa ON pa.client_id = c.id AND pa.name = q.paciente
WHERE NOT EXISTS (SELECT 1 FROM citas ci WHERE ci.motivo = q.motivo);

-- ─── Insumos de la Farmacia Local (HU-43) ───
-- Disponibles: activos y con stock. Guantes de látex: activo sin stock. Venda elástica: inactiva.
-- «Catéter 22G» no se carga a propósito: es el insumo que no consta en la farmacia (HU-43 Esc. 3).
INSERT INTO categories (id, name, description, is_active, created_at, updated_at)
SELECT gen_random_uuid(), 'Insumos médicos', 'Insumos de uso clínico de la Farmacia Local (QA Sprint 4).', true, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE name = 'Insumos médicos');

INSERT INTO products (id, code, name, description, unit_price, stock, minimum_stock, category_id, brand_id, is_active, created_at, updated_at)
SELECT gen_random_uuid(), q.code, q.name, q.description, q.price, q.stock, 5,
       (SELECT id FROM categories WHERE name = 'Insumos médicos'),
       (SELECT id FROM brands WHERE name = 'Zoetis'),
       q.active, NOW(), NOW()
FROM (VALUES
  ('QA-INS-001', 'Jeringa 3 ml',      'Jeringa descartable de 3 ml con aguja 21G.',      0.35, 100, true),
  ('QA-INS-002', 'Gasa estéril',      'Gasa estéril de 10 x 10 cm, sobre individual.',   0.25, 200, true),
  ('QA-INS-003', 'Sutura nylon 3-0',  'Sutura de nylon monofilamento 3-0 con aguja.',    3.80, 20,  true),
  ('QA-INS-004', 'Guantes de látex',  'Par de guantes de látex talla M (sin stock).',     0.40, 0,   true),
  ('QA-INS-005', 'Venda elástica',    'Venda elástica de 5 cm (producto inactivo).',      1.10, 30,  false)
) AS q(code, name, description, price, stock, active)
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.code = q.code);

-- Lotes vigentes con el mismo saldo que el stock: la salida por uso clínico (HU-07 del Módulo 3) descuenta por lote,
-- así que HU-43 puede reutilizarla. Guantes de látex no tiene lote con saldo.
INSERT INTO batches (id, product_id, code, expiration_date, initial_quantity, available_quantity, created_at, updated_at)
SELECT gen_random_uuid(), p.id, 'LOTE-' || p.code, (CURRENT_DATE + INTERVAL '2 years')::date, p.stock, p.stock, NOW(), NOW()
FROM products p
WHERE p.code IN ('QA-INS-001', 'QA-INS-002', 'QA-INS-003', 'QA-INS-005')
  AND NOT EXISTS (SELECT 1 FROM batches b WHERE b.product_id = p.id);

COMMIT;
