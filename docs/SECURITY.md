# NagarFix Security Controls

## Firestore Rules (`firestore.rules` & `security_spec.md`)
- Fail-closed root catch-all (`allow read, write: if false`).
- Strict `isValidId` regex (`^[a-zA-Z0-9_-]+$`), string bounds, `hasAll` + `hasOnly` schema enforcement preventing shadow-field injection.
- Verified email requirement (`request.auth.token.email_verified == true`) on all mutations.
- Immutable `auditLogs` and `complaints/{id}/events` (update/delete `false`).
- Optimistic concurrency (`revision == existing().revision + 1`) and atomic confirmation counter verification (`existsAfter`/`!existsAfter`).
- Linted cleanly via `@firebase/eslint-plugin-security-rules` (`npm run lint`) and deployed to Firebase.

## Client & API Security
- **PII Isolation**: `toPublicIssue()` strips `citizenName`, `citizenEmail`, `road`, and generalizes GPS coordinates to a ~300m grid (`generalizeCoordinates`).
- **EXIF Stripping**: `compressAndStripExif()` re-encodes uploaded photos onto an HTML5 Canvas to remove GPS/device EXIF metadata client-side.
- **API Protections**: Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), per-route rate limiting (`server/security/rateLimiter.ts`), Zod schema validation, and server-side-only `GEMINI_API_KEY` usage.
