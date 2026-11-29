-- Overrides opcionales de permisos para HU-56. No se aplican en el dump dorado.
BEGIN;

-- HU-56 Esc. 1: estado inicial del Recepcionista sin registrar clientes. No se aplica en qa-seed.sql; se ejecuta desde qa-seed-hu56-overrides.sql.
UPDATE roles SET permissions_customized = TRUE, updated_at = NOW() WHERE name = 'receptionist';
DELETE FROM role_permissions rp USING roles r, permissions p
WHERE rp.role_id = r.id AND rp.permission_id = p.id AND r.name = 'receptionist' AND p.module = 'clients' AND p.action = 'create';

-- HU-56 Esc. 2: estado inicial del Cajero con ver historial clínico. No se aplica en qa-seed.sql; se ejecuta desde qa-seed-hu56-overrides.sql.
UPDATE roles SET permissions_customized = TRUE, updated_at = NOW() WHERE name = 'cashier';
INSERT INTO role_permissions (role_id, permission_id, granted_at, created_at, updated_at)
SELECT r.id, p.id, NOW(), NOW(), NOW() FROM roles r JOIN permissions p ON p.module = 'medical-history' AND p.action = 'read'
WHERE r.name = 'cashier'
ON CONFLICT (role_id, permission_id) DO NOTHING;

COMMIT;