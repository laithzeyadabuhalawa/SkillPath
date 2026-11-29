# SkillPath backend

This Node.js server serves `../Frontend`, provides the `/api` endpoints, and stores account data in `../Data/SkillPath.db`.

## Run locally

1. Install Node.js 22.13 or newer (the server uses the built-in SQLite module, which is experimental in the Node 22 line; see the [Node.js SQLite docs](https://nodejs.org/api/sqlite.html)).
2. From the project root, install packages once with `npm run install:backend`.
3. From the project root, run `npm start`. It starts the server and opens the site in your browser; leave that terminal open and press `Ctrl+C` there to stop it.

When the server starts, it prints network URLs you can open from another device on the same Wi-Fi or local network.

To run only the server without opening a browser, use `npm run start:server` from the project root or `npm start` from this `Backend/` directory.

In development, verification codes are printed as structured log entries with the email partially masked. Production never writes verification codes to logs; signup, login, code verification, password reset, and email change return `503` until a real delivery provider is integrated. Do not expose the current auth flow to public users. A verified browser receives a 30-day session and a separate 30-day trusted-device cookie. Logging out clears the session but retains device trust; signing back in with the account password on that browser does not require another code.

## Data and secrets

- SQLite database: `../Data/SkillPath.db` (created on first launch, WAL mode enabled).
- User image uploads: `../Data/Uploads/` (JPG, PNG, WebP, or GIF; 5 MB maximum).
- Runtime configuration and secrets: `../Securty/.env`.
- Copy `../Securty/.env.example` when setting up another environment. Set long, unique `SESSION_SECRET` and `OTP_SECRET` values before production.
- This workspace is on a VFAT volume, where Unix file permissions are not enforced. Put production secrets on a protected deployment filesystem or use the host's secret manager.
- `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, and optional `OLLAMA_API_KEY` configure the server-side Ollama connection. The key is never sent to browser code.

### Data inventory and retention

| Store | Data | Current retention |
| --- | --- | --- |
| `users` | Name, email, role, learning domain, profile fields (including optional phone, bio, trainer experience), and bcrypt password hash | Until the account is deleted from the database; there is no self-serve deletion endpoint yet |
| `user_data` | Learning progress, preferences, practice/coaching history, and other JSON under the four supported data keys | Until explicitly removed; no automatic user-data expiry is configured |
| `sessions` and `trusted_devices` | HMAC token hashes, user IDs, expiry and activity timestamps | Expired rows are removed hourly |
| `verification_codes` | Email, purpose, HMAC code hash, and temporary signup/reset payload | Ten-minute expiry; expired rows are removed hourly |
| `Data/Uploads/` | User avatars | Stored until removed from disk; no automatic retention or image re-encoding is configured |

The app does not encrypt SQLite columns or configure encrypted backups. Treat the SQLite database and upload directory as personal data; use encrypted deployment storage and backups, define a retention policy, and add a tested account-deletion/restore process before public launch. Development verification logs contain the one-time code and a masked email; production code issuance is disabled until a delivery provider is added.

## Publish

Deploy this directory with Node.js 22.13+, keep `Data/` on a persistent writable disk, and serve the process behind an HTTPS reverse proxy. Configure `NODE_ENV=production`, `APP_ORIGIN` to the public HTTPS origin (with no path), `TRUST_PROXY=1` when the proxy sets the forwarded headers, and strong secrets in `Securty/.env`. Startup rejects an absent or non-HTTPS production origin. The session cookie is marked `Secure` in production. Allow the process to bind to the configured `HOST` and `PORT`.

The app exposes `/healthz` for liveness and `/readyz` for SQLite readiness; both are unauthenticated and excluded from business rate limits. Every response includes an `X-Request-ID`, API errors use a shared `{ error: { code, message, requestId } }` shape, and API responses are marked `private, no-store`. Uploaded avatars are served only to their owning signed-in account.

A public signup flow needs a delivery provider before end users can receive verification codes. Production code requests fail closed with `503` until that integration exists. Backups, encryption at rest, restore drills, external monitoring, HTTPS proxy configuration, and load testing still need to be set up in the deployment environment.

The site and API share one origin, so no permissive cross-origin API setting is needed. `GET /api/health` reports service health. The AI coach calls the configured Ollama service through `POST /api/ai/chat`.
