# FinFlow milestone 3 — integrated local banking prototype

Java 21 / Spring Boot, Keycloak, PostgreSQL, Kafka (KRaft), Docker Compose. Based on milestone 2. Eight containers; only Keycloak and gateway publish host ports. Four business databases plus identity database, with separate credentials.

## Start (fresh project)
Stop milestone 2 with `docker compose down` in its directory (no `-v`). Extract this archive into a new directory. Run `bash scripts/init-env.sh`, `docker compose up -d --build`, `docker compose ps`, then `bash scripts/smoke-test.sh`. Use Bash, curl, OpenSSL, Python and Docker Compose. Do not reuse the previous database volume or .env. The smoke script spends INR 1000 from the dedicated smoke account each run; fresh database required after several runs. Never use `down -v` unless intentionally deleting this milestone's data.

## Postman
Same PKCE settings as milestone 2, with new passwords in .env. GET http://localhost:8081/api/accounts (Alice sees her account; auditor sees all). POST http://localhost:8081/api/transfers with Bearer access token, Content-Type application/json and unique Idempotency-Key header. Body:

```json
{"sender":"alice","receiver":"bob","amount":1000}
```

Returns 202 and a transfer id. Poll GET /api/transfers/{id} until COMPLETED, FAILED or REVERSED. GET /api/accounts/alice/ledger shows signed ledger entries. Initial balances Alice 10000, Bob 2000, smoke 10000 INR. Repeat with amount 5000 and a different idempotency key for fraud reversal. Repeat with amount 999999 for insufficient funds. Auditor POST must return 403. Reuse the same key and body to verify idempotency; changed body with same key returns 409.

## Flow
Transfer persists PENDING; scheduled worker calls Financial Core with client-credentials JWT. Core locks accounts in order and atomically posts paired ledger entries and reserves incoming funds. Transfer persists SCREENING and outbox event. Fraud consumes event, persists decision and outbox. Transfer consumes decision, calls Core to release or reverse, persists final state and outbox. Notification consumes terminal events and fraud alerts, stores deduplicated records. Outbox sends at least once; operation IDs and unique keys prevent duplicate effects. Unknown HTTP outcome retries with same ID. Inspect `docker compose logs -f transfer financial-core fraud notification` and `docker compose exec -T db psql -U keycloak -d notification -c 'select * from notifications'`.

## Limitations
Not runtime-tested by author. Local demo only: plaintext Kafka/HTTP, no Kafka ACLs, one broker and one PostgreSQL instance, no distributed tracing, no external notifications, amount-only fraud rule, seeded accounts only (no account creation endpoint), no tamper-evident cryptographic ledger, no production migrations/secret rotation. Invalid receiver fails before debit, rather than posting a compensating entry; fraud reversal does post compensating entries. Incoming hold policy is a proposed business decision. Smoke account is a local test identity. No full production resilience guarantee; retries can block on poison events. Do not deploy as real banking software.

## Milestone 3.1 — Code quality refresh

All 18 Java files have been reformatted, with explicit imports, clearer local names,
expanded control flow and comments for selected financial invariants. No intended
changes to APIs, database migrations, realm configuration, Kafka topics or tests.

### Upgrade an existing working Milestone 3

Back up your project first. Copy the five `services` directories and `.editorconfig`
from this archive over your existing project (merge/overwrite files, do not delete
local configuration). Keep your existing `.env`, Compose project name and volumes.
From your original project directory run `docker compose up -d --build`, then
`bash scripts/smoke-test.sh`. Do not run `docker compose down -v`.

### Formatting tools

Each service POM includes Spotless with Google Java Format (AOSP, four-space
indentation). From a service directory, with Maven and JDK 21 installed, run:

```sh
mvn spotless:apply
mvn spotless:check
```

Run apply before check on the first use: the delivered sources were formatted
locally without the Spotless binary, so its exact canonical layout is not verified.
Spotless is opt-in for now and does not gate the Docker build. CI enforcement is a
later step. Java 21 parser validation passed for all sources; Maven compilation,
Spotless execution and Docker integration tests were not available during this refresh.
