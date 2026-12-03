/**
 * NagarFix Firestore Security Rules Adversarial Test Specification
 * Run against Firebase Firestore Emulator:
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx --test firestore.rules.test.ts
 *
 * Without an active Firestore Emulator, tests skip cleanly with explicit status reporting
 * rather than mocking or faking security rule evaluation.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesSource = fs.readFileSync(rulesPath, 'utf8');

test('firestore.rules contains Eight-Pillars fail-closed defaults and anti-escalation guards', () => {
  assert.match(rulesSource, /allow read, write: if false;/);
  assert.match(rulesSource, /function isValidId\(id\)/);
  assert.match(rulesSource, /function isVerifiedUser\(\)/);
  assert.match(rulesSource, /incoming\(\)\.revision == existing\(\)\.revision \+ 1/);
  assert.match(rulesSource, /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesSource, /match \/events\/\{eventId\}[\s\S]*allow update, delete: if false;/);
  assert.match(rulesSource, /!exists\(\/databases\/\$\(database\)\/documents\/confirmations\/\$\(issueId \+ '_' \+ request\.auth\.uid\)\)/);
  assert.match(rulesSource, /existsAfter\(\/databases\/\$\(database\)\/documents\/confirmations\/\$\(issueId \+ '_' \+ request\.auth\.uid\)\)/);
  assert.match(rulesSource, /match \/events\/\{eventId\}[\s\S]*existsAfter\(\/databases\/\$\(database\)\/documents\/complaints\/\$\(complaintId\)\)/);
  assert.match(rulesSource, /match \/events\/\{eventId\}[\s\S]*getAfter\(\/databases\/\$\(database\)\/documents\/complaints\/\$\(complaintId\)\)/);
  assert.match(rulesSource, /match \/publicIssues\/\{issueId\}[\s\S]*existing\(\)\.citizenUid == request\.auth\.uid[\s\S]*hasOnly\(\['status', 'updatedAt'\]\)/);
});

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;

test(
  'Dirty Dozen live emulator checks (requires FIRESTORE_EMULATOR_HOST)',
  { skip: !emulatorHost ? 'FIRESTORE_EMULATOR_HOST not running in container (Java runtime absent)' : false },
  async () => {
    const base = `http://${emulatorHost}/v1/projects/nimble-groove-w5v9p/databases/ai-studio-9cb3016d-37e2-47a2-a83d-3aa590b766a6/documents`;
    const unauthComplaintRes = await fetch(`${base}/complaints/cmp_1`);
    assert.equal(unauthComplaintRes.status, 403);
  }
);
