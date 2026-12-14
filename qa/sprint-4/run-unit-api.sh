#!/usr/bin/env bash
# Suite de integración API del Sprint 4 (Vitest contra Staging).
# Uso: bash qa/sprint-4/run-unit-api.sh   → reportes en qa/sprint-4/reports/api
set -uo pipefail
source "$(dirname "$0")/../staging/scripts/common.sh"
set +e

export QA_API_SPRINT=sprint-4
RESULTS=()
run() {
  local name=$1; shift
  log "▶ $name"
  "$@"
  local code=$?
  RESULTS+=("$name: $([[ $code -eq 0 ]] && echo 'OK' || echo "con fallas (código $code)")")
}

mkdir -p "$ROOT/qa/sprint-4/reports/api"

cd "$ROOT/vet-manage-api" || exit 1
if compgen -G "test/qa/api/sprint-4*.qa-spec.ts" > /dev/null; then
  bash "$STAGING_DIR/scripts/restore-staging.sh"
  run "Integración API Sprint 4 (Vitest)" npx vitest run -c vitest.config.qa-api.ts
  GITHUB_STEP_SUMMARY="" node "$ROOT/qa/staging/tools/generate-qa-reports.mjs" "$ROOT/qa" || true
else
  log "Sin casos de integración API en sprint-4: suite omitida."
fi

bash "$STAGING_DIR/scripts/restore-staging.sh"

log "Resumen:"
if ((${#RESULTS[@]})); then
  printf '  - %s\n' "${RESULTS[@]}"
else
  log "Ninguna suite ejecutada."
fi
if ((${#RESULTS[@]})) && printf '%s\n' "${RESULTS[@]}" | grep -q "con fallas"; then
  exit 1
fi
exit 0
