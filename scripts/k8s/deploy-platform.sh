#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ $(kubectl config current-context) == kind-finflow ]] || { echo 'Expected kind-finflow context'; exit 1; }
k=(kubectl --context kind-finflow -n finflow)
p=infrastructure/kubernetes/platform
kubectl --context kind-finflow apply -f "$p/namespace.yaml"
# Generate separate local credentials once, without changing Compose .env.
if ! "${k[@]}" get secret finflow-secrets >/dev/null 2>&1; then
  umask 077
  tmp=$(mktemp)
  trap 'rm -f "$tmp"' EXIT
  for key in KC_DB_PASSWORD KC_ADMIN_PASSWORD ALICE_PASSWORD AUDITOR_PASSWORD DEMO_CLIENT_SECRET TRANSFER_CLIENT_SECRET SMOKE_CLIENT_SECRET FINANCIAL_CORE_DB_PASSWORD TRANSFER_DB_PASSWORD FRAUD_DB_PASSWORD NOTIFICATION_DB_PASSWORD; do
    printf '%s=%s\n' "$key" "$(openssl rand -hex 24)" >> "$tmp"
  done
  "${k[@]}" create secret generic finflow-secrets --from-env-file="$tmp"
fi
"${k[@]}" create configmap postgres-init --from-file=10-business.sh=infrastructure/postgres/init.sh --dry-run=client -o yaml | "${k[@]}" apply -f -
"${k[@]}" create configmap keycloak-realm --from-file=finflow-realm.json=infrastructure/keycloak/finflow-realm.json --dry-run=client -o yaml | "${k[@]}" apply -f -
"${k[@]}" apply -f "$p/postgres.yaml" -f "$p/kafka.yaml"
"${k[@]}" rollout status statefulset/db --timeout=300s
"${k[@]}" rollout status statefulset/kafka --timeout=300s
"${k[@]}" apply -f "$p/keycloak.yaml"
"${k[@]}" rollout status deployment/keycloak --timeout=600s
"${k[@]}" get pods,svc,pvc
