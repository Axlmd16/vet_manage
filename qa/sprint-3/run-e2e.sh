#!/usr/bin/env bash
# Suite E2E / Interfaz del Sprint 3 (Playwright contra Staging).
# Uso: bash qa/sprint-3/run-e2e.sh → reportes en qa/sprint-3/reports/playwright-html y reports/e2e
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

cd "$ROOT/qa" || exit 1
mkdir -p sprint-3/reports/e2e

if compgen -G "sprint-3/e2e/tests/*.spec.ts" > /dev/null; then
  run "E2E Sprint 3 con Playwright" npx playwright test -c sprint-3/e2e/playwright.config.ts
  GITHUB_STEP_SUMMARY="" node "$ROOT/qa/staging/tools/generate-qa-reports.mjs" "$ROOT/qa" || true
else
  log "Sin especificaciones Playwright en sprint-3: suite omitida."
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
