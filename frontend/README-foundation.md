# FinFlow frontend foundation

Extract this overlay from the repository root. It preserves package.json, package-lock.json, angular.json and TypeScript configuration. Run `npm exec -- prettier --write src/app src/styles.scss src/index.html`, `npm run build`, `npm test -- --watch=false`, and `npm start` inside frontend.

This is an unauthenticated layout preview. No banking requests are made, no account data is fabricated, and transaction controls are disabled. Role guards and authentication are deferred to the next phase. The generated Angular welcome-page test is replaced with a shell test. Google Fonts links are inherited from the starter and may be removed or self-hosted later.
