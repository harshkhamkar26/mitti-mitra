# Security Model

- **Secret management:** Zero secrets in client bundle, repo, or logs. Server reads keys exclusively from environment variables. Local scanner (`npm run secret-scan`) and CI Gitleaks (`.gitleaks.toml`) enforce this.
- **Inherited incident:** The original zip audit reported a Gemini API key in `1.html`. That file is absent here and scans pass, but the owner must revoke and rotate that key in Google AI Studio / Cloud Console immediately.
- **XSS defence:** React text nodes only (zero `innerHTML` / `dangerouslySetInnerHTML`).
- **Auth:** Passwordless Phone + OTP (HMAC-SHA256 hashed with pepper, single-use, 5-minute TTL, per-phone & per-IP rate limiting, max 5 verify attempts). Short-lived access token + httpOnly `SameSite=Lax` refresh cookie (`Secure` in prod).
- **Uploads:** Allowlisted by **magic bytes** (`image/jpeg`, `image/png`, `application/pdf`), max 8 MB, stored with randomized UUID filename outside the web root. Virus-scan hook placeholder recorded honestly (`hook_not_configured`).
- **Prompt-injection defence:** Any extracted document text is delimited inside `<UNTRUSTED_DOCUMENT>` tags and the system prompt instructs Baburao to treat it strictly as data.
- **Production guard:** `MOCK_PROVIDERS=true` throws a fatal startup error when `NODE_ENV=production`.
- **HTTP headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, strict CORS origin allowlist.
