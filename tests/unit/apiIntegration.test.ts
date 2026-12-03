import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { createApiRouter } from '../../server/routes/apiRouter';

let server: http.Server;
let baseUrl = '';

before(async () => {
  const app = express();
  app.use('/api', createApiRouter());
  server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
});

test('GET /api/health returns service configuration and persistence mode', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    ok: boolean;
    requestId: string;
    data: {
      service: string;
      configuration: { externalForwardingEnabled: boolean };
      persistence: { adminSdkFirestoreReady: boolean };
    };
  };
  assert.equal(body.ok, true);
  assert.ok(body.requestId);
  assert.equal(body.data.service, 'nagarfix-api');
  assert.equal(body.data.configuration.externalForwardingEnabled, false);
  assert.equal(body.data.persistence.adminSdkFirestoreReady, false);
});

test('GET /api/categories returns 16 civic categories', async () => {
  const res = await fetch(`${baseUrl}/api/categories`);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; data: { categories: unknown[] } };
  assert.equal(body.ok, true);
  assert.equal(body.data.categories.length, 16);
});

test('POST /api/routing/preview flags Cantonment uncertainty and returns urgency', async () => {
  const res = await fetch(`${baseUrl}/api/routing/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      categorySlug: 'streetlights',
      locality: 'Sadar Cantt',
      description: 'Streetlight wire sparking near bus stop.',
      immediateHazard: true,
    }),
  });
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    ok: boolean;
    data: {
      routing: { suggestedDepartmentId: string; uncertainJurisdiction: boolean };
      urgency: { suggestedUrgency: string };
    };
  };
  assert.equal(body.ok, true);
  assert.equal(body.data.routing.suggestedDepartmentId, 'district-verification');
  assert.equal(body.data.routing.uncertainJurisdiction, true);
  assert.equal(body.data.urgency.suggestedUrgency, 'critical');
});

test('POST /api/complaints/validate rejects malformed payloads with 400 and validates good payloads', async () => {
  const badRes = await fetch(`${baseUrl}/api/complaints/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ subject: 'x' }),
  });
  assert.equal(badRes.status, 400);
  const badBody = (await badRes.json()) as { ok: boolean; error: { code: string } };
  assert.equal(badBody.ok, false);
  assert.equal(badBody.error.code, 'VALIDATION_ERROR');

  const goodRes = await fetch(`${baseUrl}/api/complaints/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      idempotencyKey: 'idem_api_test_001',
      categorySlug: 'water-supply',
      subject: 'Water pipe leakage in Wright Town',
      description: 'Continuous water flow near main road since 6 AM.',
      locality: 'Wright Town',
    }),
  });
  assert.equal(goodRes.status, 200);
  const goodBody = (await goodRes.json()) as {
    ok: boolean;
    data: { validated: boolean; routing: { suggestedDepartmentId: string } };
  };
  assert.equal(goodBody.ok, true);
  assert.equal(goodBody.data.validated, true);
  assert.equal(goodBody.data.routing.suggestedDepartmentId, 'jmc-water');
});

test('POST /api/ai/assist enforces explicit consent before invoking AI', async () => {
  const res = await fetch(`${baseUrl}/api/ai/assist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subject: 'Broken road',
      description: 'Deep potholes causing waterlogging in Garha.',
      consentGiven: false,
    }),
  });
  assert.equal(res.status, 400);
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  assert.equal(body.ok, false);
  assert.equal(body.error.code, 'VALIDATION_ERROR');
});

test('POST /api/integrations/dispatch rejects unauthenticated requests with 401', async () => {
  const res = await fetch(`${baseUrl}/api/integrations/dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nagarFixReference: 'JBP-2026-1001' }),
  });
  assert.equal(res.status, 401);
  const body = (await res.json()) as { ok: boolean; error: { code: string } };
  assert.equal(body.ok, false);
  assert.equal(body.error.code, 'UNAUTHORIZED');
});
