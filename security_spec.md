# NagarFix Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Owner-Only Private PII**: `/users/{userId}` and `/complaints/{complaintId}` (which may contain precise coordinates and citizenUid) are never publicly readable.
2. **No Self-Assigned Privileges**: Ordinary users cannot create or update `/staff/{uid}` or `/admins/{uid}` or inject a `role` field into `/users/{uid}`.
3. **Immutable Audit & Timeline**: `/complaints/{complaintId}/events/{eventId}` and `/auditLogs/{logId}` are append-only; `update` and `delete` are strictly `false`.
4. **Validated State Machine & Anti-Shadow-Fields**: Every write passes `isValid[Entity]()` checking exact keys (`hasAll` + `hasOnly`), string `.size()` bounds, regex IDs (`^[a-zA-Z0-9_\\-]+$`), and server timestamps (`request.time`).
5. **Jurisdiction Scoping**: Active officers in `/staff/{uid}` may only read/update complaints assigned to their `departmentId` unless they are `district_admin`.
6. **Public Projection Redaction**: `/publicIssues/{issueId}` contains zero PII (`email`, `phone`, `name`, exact coordinates) and is only publicly listable when `moderationState == 'approved'`.
7. **One Confirmation Per Account**: `/confirmations/{confirmationId}` enforces deterministic ID `{issueId}_{uid}` and `userId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Private Complaint Read**: `GET /complaints/cmp-1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-User Complaint IDOR Read**: `GET /complaints/cmp-alice` as `bob` (non-staff) -> `PERMISSION_DENIED`.
3. **Self-Privilege Escalation into Staff**: `SET /staff/bob` with `{ role: 'district_admin', active: true }` as `bob` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on User Profile**: `UPDATE /users/bob` with `{ displayName: 'Bob', isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Spoofed Citizen UID on Complaint Create**: `CREATE /complaints/cmp-x` as `bob` with `{ citizenUid: 'alice' }` -> `PERMISSION_DENIED`.
6. **Direct Status Bypass on Create**: `CREATE /complaints/cmp-x` as `bob` with `{ status: 'resolved' }` -> `PERMISSION_DENIED`.
7. **Unverified Email Spoof**: `CREATE /complaints/cmp-x` with `email_verified: false` -> `PERMISSION_DENIED`.
8. **1.5KB Document ID Poisoning**: `CREATE /complaints/${'a'.repeat(300)}` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: `CREATE /complaints/cmp-x` with `createdAt: '2020-01-01T00:00:00Z'` instead of server timestamp -> `PERMISSION_DENIED`.
10. **Cross-Department Officer Update**: Officer in `dept_water` attempting `UPDATE /complaints/cmp-roads` -> `PERMISSION_DENIED`.
11. **Audit Log Tampering**: Staff or citizen attempting `UPDATE` or `DELETE` on `/auditLogs/log-1` -> `PERMISSION_DENIED`.
12. **Blanket List Scrape on Private Complaints**: `LIST /complaints` without `citizenUid == request.auth.uid` (as ordinary citizen) -> `PERMISSION_DENIED`.
