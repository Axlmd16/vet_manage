#!/usr/bin/env bash
# Suite de integración API del Sprint 3 (Vitest contra Staging).
# Uso: bash qa/sprint-3/run-unit-api.sh   → reportes en qa/sprint-3/reports/api
set -uo pipefail
source "$(dirname "$0")/../staging/scripts/common.sh"
set +e

export QA_API_SPRINT=sprint-3
RESULTS=()
run() {
  local name=$1; shift
  log "▶ $name"
  "$@"
  local code=$?
  RESULTS+=("$name: $([[ $code -eq 0 ]] && echo 'OK' || echo "con fallas (código $code)")")
}

mkdir -p "$ROOT/qa/sprint-3/reports/api"

cd "$ROOT/vet-manage-api" || exit 1
if compgen -G "test/qa/api/sprint-3*.qa-spec.ts" > /dev/null; then
  bash "$STAGING_DIR/scripts/restore-staging.sh"
  run "Integración API Sprint 3 (Vitest)" npx vitest run -c vitest.config.qa-api.ts
  GITHUB_STEP_SUMMARY="" node "$ROOT/qa/staging/tools/generate-qa-reports.mjs" "$ROOT/qa" || true
else
  log "Sin casos de integración API en sprint-3: suite omitida."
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
