import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { createApiRouter } from '../../server/routes/apiRouter';
import { toPublicIssue } from '../../src/lib/redaction';

async function startIndependentServer(): Promise<{ baseUrl: string; close: () => Promise<void> }> {
  const app = express();
  app.use('/api', createApiRouter());
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

test('Independent server instances preserve deterministic API contracts & persistence config without GEMINI_API_KEY', async () => {
  const previousGemini = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;

  try {
    const instanceA = await startIndependentServer();
    let healthA: {
      data: {
        configuration: {
          firebaseProjectId: string;
          firestoreDatabaseId: string;
          geminiConfigured: boolean;
          externalForwardingEnabled: boolean;
        };
      };
    };
    let validateA: { data: { routing: { suggestedDepartmentId: string } } };

    try {
      const hRes = await fetch(`${instanceA.baseUrl}/api/health`);
      assert.equal(hRes.status, 200);
      healthA = (await hRes.json()) as typeof healthA;

      assert.equal(healthA.data.configuration.geminiConfigured, false);
      assert.equal(healthA.data.configuration.externalForwardingEnabled, false);

      const aiRes = await fetch(`${instanceA.baseUrl}/api/ai/assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: 'Broken water pipe',
          description: 'Clean water leaking near Napier Town corner.',
          consentGiven: true,
        }),
      });
      assert.equal(aiRes.status, 503);
      const aiBody = (await aiRes.json()) as { ok: boolean; error: { code: string } };
      assert.equal(aiBody.ok, false);
      assert.equal(aiBody.error.code, 'AI_NOT_CONFIGURED');

      const vRes = await fetch(`${instanceA.baseUrl}/api/complaints/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: 'idem_p2_multi_01',
          categorySlug: 'water-supply',
          subject: 'Valve leak near Wright Town',
          description: 'Water wasting on main approach road since morning.',
          locality: 'Wright Town',
        }),
      });
      assert.equal(vRes.status, 200);
      validateA = (await vRes.json()) as typeof validateA;
    } finally {
      await instanceA.close();
    }

    // Boot a completely fresh independent server instance B on a new port
    const instanceB = await startIndependentServer();
    try {
      const hResB = await fetch(`${instanceB.baseUrl}/api/health`);
      assert.equal(hResB.status, 200);
      const healthB = (await hResB.json()) as typeof healthA;

      assert.equal(
        healthB.data.configuration.firebaseProjectId,
        healthA.data.configuration.firebaseProjectId
      );
      assert.equal(
        healthB.data.configuration.firestoreDatabaseId,
        healthA.data.configuration.firestoreDatabaseId
      );
      assert.equal(healthB.data.configuration.geminiConfigured, false);

      const vResB = await fetch(`${instanceB.baseUrl}/api/complaints/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: 'idem_p2_multi_01',
          categorySlug: 'water-supply',
          subject: 'Valve leak near Wright Town',
          description: 'Water wasting on main approach road since morning.',
          locality: 'Wright Town',
        }),
      });
      assert.equal(vResB.status, 200);
      const validateB = (await vResB.json()) as typeof validateA;
      assert.equal(
        validateB.data.routing.suggestedDepartmentId,
        validateA.data.routing.suggestedDepartmentId
      );
    } finally {
      await instanceB.close();
    }
  } finally {
    if (previousGemini !== undefined) {
      process.env.GEMINI_API_KEY = previousGemini;
    }
  }
});

test('Firestore repository configuration, composite indexes, and live vs demo isolation invariants', () => {
  const root = process.cwd();
  const firebaseCfg = JSON.parse(
    fs.readFileSync(path.join(root, 'firebase-applet-config.json'), 'utf8')
  ) as { projectId: string; authDomain: string; firestoreDatabaseId: string };
  const firebaseJson = JSON.parse(
    fs.readFileSync(path.join(root, 'firebase.json'), 'utf8')
  ) as {
    firestore: { rules: string; indexes: string };
    emulators: { auth: { port: number }; firestore: { port: number } };
  };
  const indexesJson = JSON.parse(
    fs.readFileSync(path.join(root, 'firestore.indexes.json'), 'utf8')
  ) as {
    indexes: Array<{ collectionGroup: string; fields: Array<{ fieldPath: string; order: string }> }>;
  };

  assert.equal(firebaseCfg.projectId, 'nimble-groove-w5v9p');
  assert.equal(firebaseCfg.authDomain, 'nimble-groove-w5v9p.firebaseapp.com');
  assert.equal(firebaseCfg.firestoreDatabaseId, 'ai-studio-9cb3016d-37e2-47a2-a83d-3aa590b766a6');
  assert.equal(firebaseJson.firestore.rules, 'firestore.rules');
  assert.equal(firebaseJson.firestore.indexes, 'firestore.indexes.json');
  assert.equal(firebaseJson.emulators.firestore.port, 8080);

  // Confirm required Live Mode composite indexes exist
  const indexSignatures = indexesJson.indexes.map(
    (idx) => `${idx.collectionGroup}:${idx.fields.map((f) => f.fieldPath).join(',')}`
  );
  assert.ok(indexSignatures.includes('complaints:citizenUid,createdAt'));
  assert.ok(indexSignatures.includes('complaints:assignedDepartmentId,createdAt'));
  assert.ok(indexSignatures.includes('publicIssues:moderationState,createdAt'));
  assert.ok(indexSignatures.includes('notifications:recipientUid,createdAt'));

  // Confirm CivicContext strictly isolates Demo Sandbox (localStorage) from Live Firestore writes
  const contextSrc = fs.readFileSync(path.join(root, 'src/context/CivicContext.tsx'), 'utf8');
  assert.match(contextSrc, /mode === 'demo'/);
  assert.match(contextSrc, /isSimulated: mode === 'demo'/);
  assert.doesNotMatch(contextSrc, /firestoreComplaint[\s\S]*isSimulated/);

  // Confirm demoStore seed entries are flagged simulated and redacted public projections strip private street details
  const demoSrc = fs.readFileSync(path.join(root, 'src/lib/demoStore.ts'), 'utf8');
  assert.match(demoSrc, /const DEMO_STORAGE_KEY = 'nagarfix_isolated_demo_sandbox_v1'/);
  assert.equal((demoSrc.match(/isSimulated:\s*true/g) ?? []).length, 4);

  const samplePublic = toPublicIssue({
    id: 'demo-cmp-test',
    referenceCode: 'NF-JBP-999999',
    citizenUid: 'demo-citizen-local',
    categorySlug: 'roads-and-potholes',
    subject: 'Test pothole near landmark',
    description: 'Detailed private description',
    status: 'submitted',
    urgency: 'medium',
    immediateHazard: false,
    city: 'Jabalpur',
    locality: 'Wright Town',
    road: 'Private Lane 4',
    landmark: 'House 12',
    locationMethod: 'map',
    lat: 23.15921,
    lng: 79.92751,
    suggestedDepartmentId: 'jmc-roads',
    assignedDepartmentId: 'jmc-roads',
    integrationMode: 'internal',
    revision: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isSimulated: true,
  });

  assert.equal('road' in samplePublic, false);
  assert.equal('landmark' in samplePublic, false);
  assert.equal('description' in samplePublic, false);
  assert.equal(samplePublic.isSimulated, true);
  assert.notEqual(samplePublic.generalizedLat, 23.15921);
});
