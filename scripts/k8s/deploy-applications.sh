#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ $(kubectl config current-context) == kind-finflow ]] || { echo 'Expected kind-finflow context'; exit 1; }
k=(kubectl --context kind-finflow -n finflow)
p=infrastructure/kubernetes/applications
"${k[@]}" get secret finflow-secrets >/dev/null
"${k[@]}" rollout status statefulset/db --timeout=120s
"${k[@]}" rollout status statefulset/kafka --timeout=120s
"${k[@]}" rollout status deployment/keycloak --timeout=120s
"${k[@]}" apply --dry-run=server -f "$p"
"${k[@]}" apply -f "$p"
for app in financial-core transfer fraud notification gateway; do
  "${k[@]}" rollout status deployment/"$app" --timeout=600s
done
"${k[@]}" get pods,svc
