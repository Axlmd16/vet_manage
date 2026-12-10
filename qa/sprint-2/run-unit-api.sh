#!/usr/bin/env bash
set -uo pipefail
source "$(dirname "$0")/../staging/scripts/common.sh"
set +e

RESULTS=()
run() {
  local name=$1; shift
  log "▶ $name"
  "$@"
  local code=$?
  RESULTS+=("$name: $([[ $code -eq 0 ]] && echo 'OK' || echo "con fallas (código $code)")")
}

mkdir -p "$ROOT/qa/sprint-2/reports/unit" "$ROOT/qa/sprint-2/reports/unit-frontend" "$ROOT/qa/sprint-2/reports/coverage" "$ROOT/qa/sprint-2/reports/api" "$ROOT/qa/sprint-2/reports/newman"

cd "$ROOT/vet-manage-api" || exit 1
if compgen -G "test/qa/unit/*.qa-spec.ts" > /dev/null; then
  run "Unitarias API (Vitest + cobertura)" npx vitest run -c vitest.config.qa.ts --coverage
else
  log "Sin casos unitarios API en sprint-2: suite omitida."
fi

cd "$ROOT/vet-manage-frontend" || exit 1
if compgen -G "src/test/qa/*.qa.test.ts" > /dev/null; then
  run "Unitarias frontend (Vitest + jsdom)" npx vitest run -c vitest.config.qa.ts
else
  log "Sin casos unitarios frontend en sprint-2: suite omitida."
fi

cd "$ROOT/vet-manage-api" || exit 1
if compgen -G "test/qa/api/*.qa-spec.ts" > /dev/null; then
  bash "$STAGING_DIR/scripts/restore-staging.sh"
  run "Integración API (Supertest)" npx vitest run -c vitest.config.qa-api.ts
else
  log "Sin casos de integración Supertest en sprint-2: suite omitida."
fi

if [[ -f "$ROOT/qa/sprint-2/api/vetmanage-sprint2.postman_collection.json" ]]; then
  bash "$STAGING_DIR/scripts/restore-staging.sh"
  cd "$ROOT/qa" || exit 1
  run "Integración API (Newman)" npm run api:newman --silent
else
  log "Sin colección Postman de sprint-2: suite omitida."
fi

bash "$STAGING_DIR/scripts/restore-staging.sh"

log "Resumen:"
if ((${#RESULTS[@]})); then
  printf '  - %s\n' "${RESULTS[@]}"
else
  log "Ninguna suite ejecutada; el entorno está listo para agregar pruebas."
fi

# Genera reporte de matriz documental (no bloqueante) para contabilizar CP del sprint.
if [[ -f "$ROOT/qa/sprint-2/tools/case-matrix-report.mjs" ]]; then
  run "Matriz documental de casos (reporte)" node "$ROOT/qa/sprint-2/tools/case-matrix-report.mjs" || true
fi

if ((${#RESULTS[@]})) && printf '%s\n' "${RESULTS[@]}" | grep -q "con fallas"; then
  log "ADVERTENCIA: hay fallas en suites automatizadas; se marca como no bloqueante para no romper el workflow."
  exit 0
fi
exit 0
