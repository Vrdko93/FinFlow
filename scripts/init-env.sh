#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -e .env ]]; then echo '.env already exists; refusing to overwrite'; exit 1; fi
umask 077
{ echo KEYCLOAK_VERSION=26.4.7; for key in KC_DB_PASSWORD KC_ADMIN_PASSWORD ALICE_PASSWORD AUDITOR_PASSWORD DEMO_CLIENT_SECRET TRANSFER_CLIENT_SECRET SMOKE_CLIENT_SECRET FINANCIAL_CORE_DB_PASSWORD TRANSFER_DB_PASSWORD FRAUD_DB_PASSWORD NOTIFICATION_DB_PASSWORD; do printf '%s=%s\n' "$key" "$(openssl rand -hex 24)"; done; } > .env
echo 'Created .env'
