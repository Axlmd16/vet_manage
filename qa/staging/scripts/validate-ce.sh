#!/usr/bin/env bash
# Valida los criterios de entrada CE-01 a CE-03 del plan de pruebas y deja la evidencia en
# qa/staging/reports/ce-validation.md.
# Uso: bash qa/staging/scripts/validate-ce.sh
source "$(dirname "$0")/common.sh"
set +e

REPORT="$ROOT/qa/staging/reports/ce-validation.md"
mkdir -p "$(dirname "$REPORT")"
HU_DIR="$ROOT/docs/modulo-1-historial-clinico/historias-usuario"
FAILS=0
ROWS=()

check() { # check <criterio> <descripción> <comando...>
  local ce=$1 desc=$2; shift 2
  local out
  if out=$("$@" 2>&1); then
    ROWS+=("| $ce | $desc | ✅ Cumple | ${out//$'\n'/ · } |")
  else
    ROWS+=("| $ce | $desc | ❌ No cumple | ${out//$'\n'/ · } |")
    FAILS=$((FAILS + 1))
  fi
}

# ── CE-01: HU documentadas con criterios Gherkin ──
hu_scenarios() { # hu_scenarios <archivo> <HU>
  local n
  n=$(awk -v hu="## $2 " 'index($0, hu)==1{on=1; next} /^## HU-/{on=0} on && /^#### Escenario/{c++} END{print c+0}' "$HU_DIR/$1")
  local gherkin
  gherkin=$(awk -v hu="## $2 " 'index($0, hu)==1{on=1; next} /^## HU-/{on=0} on && /^```gherkin/{c++} END{print c+0}' "$HU_DIR/$1")
  echo "$n escenarios, $gherkin bloques Gherkin"
  [[ $n -gt 0 && $n -eq $gherkin ]]
}
check CE-01 "HU-53 documentada con criterios Gherkin" hu_scenarios 08-autenticacion-usuarios.md HU-53
check CE-01 "HU-02 documentada con criterios Gherkin" hu_scenarios 01-clientes.md HU-02
check CE-01 "HU-05 documentada con criterios Gherkin" hu_scenarios 01-clientes.md HU-05
check CE-01 "HU-15 documentada con criterios Gherkin" hu_scenarios 03-especies-razas.md HU-15
check CE-01 "HU-16 documentada con criterios Gherkin" hu_scenarios 03-especies-razas.md HU-16
check CE-01 "HU-19 documentada con criterios Gherkin" hu_scenarios 03-especies-razas.md HU-19
check CE-01 "HU-56 documentada con criterios Gherkin" hu_scenarios 08-autenticacion-usuarios.md HU-56
check CE-01 "HU-61 documentada con criterios Gherkin" hu_scenarios 08-autenticacion-usuarios.md HU-61

# ── CE-02: funcionalidad integrada (PR aprobados en development) y desplegada en Staging ──
git -C "$ROOT" fetch -q origin development 2>/dev/null
integrated() {
  local branch=$1 pattern=${2:-}
  git -C "$ROOT" fetch -q origin "$branch" 2>/dev/null
  if git -C "$ROOT" merge-base --is-ancestor "origin/$branch" origin/development; then echo "origin/$branch integrada en development"; return 0; fi
  if [[ -n "$pattern" ]] && git -C "$ROOT" log --oneline --grep="$pattern" origin/development | grep -q .; then echo "squash con '$pattern' integrado en development"; return 0; fi
  echo "origin/$branch NO integrada (sin merge ni squash)"
  return 1
}
check CE-02 "HU-53 integrada" integrated feature/modulo1/HU-53-actualizar-usuario HU-53
check CE-02 "HU-02 integrada" integrated feature/modulo1/HU-02-actualizar-cliente
check CE-02 "HU-05 integrada" integrated feature/modulo1/HU-05-activar-cliente
check CE-02 "HU-15 integrada" integrated feature/modulo1/HU-15-activar-inactivar-especie
check CE-02 "HU-16 integrada" integrated feature/modulo1/HU-16-consultar-especie
check CE-02 "HU-19 integrada" integrated feat/hu-19-activar-inactivar-raza
check CE-02 "HU-56 integrada" integrated feature/modulo1/HU-56-gestionar-permisos-por-rol
check CE-02 "HU-61 integrada" integrated feature/modulo1/HU-61-dar-de-baja-usuario HU-61

deployed() {
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -X "$1" -H 'content-type: application/json' -d '{}' "$API_URL$2")
  echo "$1 $2 → HTTP $code"
  [[ $code == 401 ]]
}
DUMMY_ID=00000000-0000-4000-8000-000000000000
check CE-02 "Endpoint HU-53 desplegado" deployed PATCH "/users/$DUMMY_ID"
check CE-02 "Endpoint HU-02 desplegado" deployed PATCH "/clients/$DUMMY_ID"
check CE-02 "Endpoint HU-05 desplegado" deployed PATCH "/clients/$DUMMY_ID/activate"
check CE-02 "Endpoint HU-15 desplegado" deployed PATCH "/pets/species/$DUMMY_ID/status"
check CE-02 "Endpoint HU-16 desplegado" deployed GET /pets/species
check CE-02 "Endpoint HU-19 desplegado" deployed PATCH "/pets/breeds/$DUMMY_ID/activate"
check CE-02 "Endpoint HU-56 desplegado" deployed GET /roles/permissions
check CE-02 "Endpoint HU-61 desplegado" deployed PATCH "/users/$DUMMY_ID/deactivate"
login_ok() {
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' \
    -d '{"email":"qa.admin@vetmanage.test","password":"QaVet2026"}' "$API_URL/auth/login")
  echo "POST /auth/login (qa.admin) → HTTP $code"
  [[ $code == 200 ]]
}
check CE-02 "Login QA disponible (prerrequisito)" login_ok

# ── CE-03: ambiente y herramientas operativas ──
check CE-03 "API Staging lista (PostgreSQL, Redis, RabbitMQ)" curl -fsS "$API_URL/health/ready"
check CE-03 "Conexión directa a la BD PostgreSQL de Staging" psql_staging -tAc "SELECT 'PostgreSQL ' || current_setting('server_version') || ' · ' || current_database()"
check CE-03 "Datos semilla cargados (8 roles QA)" psql_staging -tAc "SELECT count(DISTINCT r.name) || ' roles con usuario QA' FROM users u JOIN persons p ON p.id=u.person_id JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id WHERE p.email LIKE 'qa.%@vetmanage.test' HAVING count(DISTINCT r.name) = 8"
check CE-03 "Respaldo pg_dump disponible para pg_restore" "${COMPOSE[@]}" exec -T postgres sh -c "ls -lh $SEED_DUMP | awk '{print \$5, \$9}'"
check CE-03 "Frontend Staging disponible" curl -fsS -o /dev/null -w 'HTTP %{http_code}' "$WEB_URL"
check CE-03 "Mailpit (captura de correos) disponible" curl -fsS -o /dev/null -w 'HTTP %{http_code}' http://localhost:59025
check CE-03 "Pipeline CI definido (GitHub Actions)" ls "$ROOT/.github/workflows/qa.yml"
tool() { (cd "$ROOT/$1" && npx --no-install "${@:2}" 2>/dev/null | tail -1); }
check CE-03 "Vitest (runner compatible con Jest) instalado" tool vet-manage-api vitest --version
check CE-03 "Supertest instalado" bash -c "cd '$ROOT/vet-manage-api' && node -p \"'supertest ' + require('./node_modules/supertest/package.json').version\""
check CE-03 "Newman instalado" tool qa newman --version
check CE-03 "Playwright instalado" tool qa playwright --version
check CE-03 "Cucumber.js instalado" tool qa cucumber-js --version

{
  echo "# Validación de criterios de entrada CE-01 a CE-03"
  echo
  echo "- Fecha: $(date '+%d/%m/%Y %H:%M')"
  echo "- Rama: \`$(git -C "$ROOT" branch --show-current)\` @ \`$(git -C "$ROOT" rev-parse --short HEAD)\`"
  echo "- Ambiente: Staging local (\`vet-manage-staging\`) · API $API_URL · Web $WEB_URL"
  echo
  echo "| Criterio | Verificación | Resultado | Evidencia |"
  echo "| --- | --- | --- | --- |"
  printf '%s\n' "${ROWS[@]}"
  echo
  if [[ $FAILS -eq 0 ]]; then echo "**Resultado global: se cumplen CE-01, CE-02 y CE-03.**"; else echo "**Resultado global: $FAILS verificaciones no se cumplen.**"; fi
} > "$REPORT"

log "Reporte: $REPORT ($FAILS verificaciones fallidas)"
exit "$FAILS"
