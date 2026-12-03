# NagarFix Data Model

Full machine-readable schema definitions live in `/firebase-blueprint.json` and `/firestore.indexes.json`.

## Collections
1. `/users/{userId}`: Private citizen profile (`uid`, `displayName`, `email`, `preferredLanguage`, `city`, `ward`, `inAppNotifications`, `createdAt`, `updatedAt`). Owner-readable only.
2. `/staff/{userId}`: Staff assignment (`uid`, `displayName`, `email`, `role`, `departmentId`, `jurisdictions`, `active`, timestamps). Admin-managed; self-assignment blocked.
3. `/admins/{adminId}`: District administrator registry (`uid`, `email`, `active`, `createdAt`) supplementing bootstrapped admin email.
4. `/complaints/{complaintId}`: Private operational record including precise optional location, `revision` counter (optimistic concurrency), `status`, `suggestedDepartmentId`, `assignedDepartmentId`, and `resolutionSummary`.
   - Subcollection `/complaints/{complaintId}/events/{eventId}`: Append-only immutable timeline events (`actorUid`, `actorRole`, `fromStatus`, `toStatus`, `note`, `createdAt`).
5. `/publicIssues/{issueId}`: Redacted public explorer projection (`generalizedLat`, `generalizedLng`, `locality`, `ward`, `categorySlug`, `status`, `urgency`, `confirmationCount`, `moderationState`). Zero citizen PII.
6. `/confirmations/{issueId}_{userId}`: Deterministic 1-per-user community confirmation documents paired atomically with `publicIssues.confirmationCount`.
7. `/notifications/{notificationId}`: User-scoped in-app alerts (`read` toggle allowed by recipient only).
8. `/auditLogs/{logId}`: Append-only governance audit trail (read by district admins, update/delete denied).
9. `/idempotencyKeys/{keyId}`, `/departments/{deptId}`, `/routingRules/{ruleId}`, `/escalations/{escId}`, `/settings/{settingId}`.
