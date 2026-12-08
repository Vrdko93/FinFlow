#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
source .env
if python3 -c 'pass' >/dev/null 2>&1; then PY=python3; else PY=python; fi
base=${FINFLOW_API_URL:-http://localhost:8081}
identity=${FINFLOW_IDENTITY_URL:-http://localhost:8080}
field(){ "$PY" -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
for i in {1..90}; do if curl -fsS "$base/actuator/health" >/dev/null 2>&1; then break; fi; sleep 2; done
token(){ curl -fsS -u "$1:$2" -d grant_type=client_credentials "$identity/realms/finflow/protocol/openid-connect/token" | field access_token; }
T=$(token smoke-caller "$SMOKE_CLIENT_SECRET")
R=$(token demo-service "$DEMO_CLIENT_SECRET")
I=$(token transfer-service "$TRANSFER_CLIENT_SECRET")
status(){ local expected=$1; shift; local actual; actual=$(curl -sS -o /dev/null -w '%{http_code}' "$@"); [[ $actual == "$expected" ]] || { echo "FAIL expected $expected got $actual"; exit 1; }; echo "PASS $actual"; }
status 401 "$base/api/accounts"
status 401 -H "Authorization: Bearer $I" "$base/api/accounts"
status 403 -X POST -H "Authorization: Bearer $R" "$base/api/transfers"
status 403 -X POST -H "Authorization: Bearer $T" "$base/internal/execute"
submit(){ curl -fsS -H "Authorization: Bearer $T" -H 'Content-Type: application/json' -H "Idempotency-Key: $1" -d "{\"sender\":\"smoke\",\"receiver\":\"$2\",\"amount\":$3}" "$base/api/transfers" | field id; }
wait_state(){ local id=$1 expected=$2 state; for i in {1..90}; do state=$(curl -fsS -H "Authorization: Bearer $T" "$base/api/transfers/$id" | field state); if [[ $state == "$expected" ]]; then echo "PASS $expected $id"; return; fi; sleep 1; done; echo "FAIL $id expected $expected got $state"; exit 1; }
balance(){ curl -fsS -H "Authorization: Bearer $T" "$base/api/accounts" | "$PY" -c 'import json,sys; print(int(json.load(sys.stdin)[0]["balance"]))'; }
for i in {1..90}; do if start=$(balance 2>/dev/null); then break; fi; sleep 2; done
start=$(balance)
[[ $start -ge 6000 ]] || { echo 'Smoke account needs at least 6000; use a fresh demo database'; exit 1; }
key="smoke-$(date +%s)-$RANDOM"
a=$(submit "$key-normal" bob 1000); wait_state "$a" COMPLETED
[[ $(submit "$key-normal" bob 1000) == "$a" ]]; [[ $(balance) == $((start-1000)) ]]; echo 'PASS idempotency and debit'
b=$(submit "$key-fraud" bob 5000); wait_state "$b" REVERSED; [[ $(balance) == $((start-1000)) ]]; echo 'PASS restored balance'
c=$(submit "$key-overdraft" bob 999999); wait_state "$c" FAILED
d=$(submit "$key-invalid" missing 1); wait_state "$d" FAILED
[[ $(balance) == $((start-1000)) ]]
for i in {1..30}; do count=$(docker compose exec -T db psql -U keycloak -d notification -Atc "select count(*) from notifications where transfer_id in ('$a','$b','$c','$d')" | tr -d '\r'); [[ $count == 5 ]] && break; sleep 1; done
[[ $count == 5 ]]; echo 'PASS five persisted notifications'
zero=$(docker compose exec -T db psql -U keycloak -d financial_core -Atc 'select count(*) from (select movement from ledger group by movement having sum(delta)<>0) x' | tr -d '\r'); [[ $zero == 0 ]]; echo 'PASS balanced ledger'
