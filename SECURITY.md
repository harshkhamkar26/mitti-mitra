# Security Policy

## Reporting a Vulnerability
Please do **not** open a public GitHub issue for security vulnerabilities or leaked credentials. Contact the repository maintainer privately with steps to reproduce and affected files.

## Automated Controls
- Pre-commit hook: `.githooks/pre-commit` (enable with `git config core.hooksPath .githooks`)
- Secret scanning: `npm run secret-scan` + Gitleaks CI (`.gitleaks.toml`)
- Dependency auditing: `npm audit --omit=dev --audit-level=high` in GitHub Actions
- Static security headers & CSP: configured in `apps/web/vercel.json` and `apps/api/src/app.ts`
- Zero secrets in client bundle; server-side API keys only
- Upload magic-byte allowlisting (`image/jpeg`, `image/png`, `application/pdf`) outside web root
- Passwordless HMAC-hashed OTP auth with rate limits and httpOnly cookies

## Inherited Incident Notice
The original Bolt.new zip export audit reported a hardcoded Gemini API key inside `1.html`. That file is **absent** from this repository and secret scans return **0 findings**, but the key owner must ensure it has been revoked and rotated in Google AI Studio / Cloud Console.
