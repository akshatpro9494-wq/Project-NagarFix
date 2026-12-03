# Government Integration & Honesty Boundary

## Default Policy
- `ENABLE_EXTERNAL_GOV_FORWARDING` defaults to `false`.
- NagarFix never claims to auto-register grievances with Jabalpur Municipal Corporation (JMC), MP CM Helpline 181, MPEB/MPPKVVCL, or Police 112 without an authorized integration agreement.

## Implemented Flows
1. **Manual Official Submission Dossier (`src/lib/govIntegration.ts` + `POST /api/integrations/prepare`)**: Generates a formatted plain-text civic dossier with NagarFix reference ID, verified department suggestion, and official helpline links (`181`, `1912`, `112`) for citizens or supervisors to submit manually.
2. **Guarded Dispatch Stub (`server/integrations/govAdapter.ts` + `POST /api/integrations/dispatch`)**: Requires verified staff Bearer token (`401` otherwise) and returns `403 EXTERNAL_FORWARDING_DISABLED` when forwarding is disabled.
3. **State Machine Guard (`src/lib/stateMachine.ts`)**: Blocks transitions into `forwarded` unless `externalForwardingEnabled` is true, and blocks `authority_acknowledged` unless verified external acknowledgement evidence is attached.
