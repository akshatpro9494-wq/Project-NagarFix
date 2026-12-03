import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import { CIVIC_CATEGORIES } from '../../src/lib/categories.js';
import { prepareManualOfficialReport } from '../../src/lib/govIntegration.js';
import { JABALPUR_DEPARTMENTS, JABALPUR_LOCALITIES } from '../../src/lib/jabalpur.js';
import { assessUrgencySuggestion, suggestDepartmentRouting } from '../../src/lib/routing.js';
import { AiAssistInputSchema, CreateComplaintInputSchema } from '../../src/schemas/complaint.js';
import type { Complaint } from '../../src/types/civic.js';
import { getFirebaseConfigInfo, verifyBearerToken } from '../auth/verifyToken.js';
import { dispatchToExternalChannel, getExternalAdapterStatus } from '../integrations/govAdapter.js';
import { createRateLimiter, securityHeadersMiddleware } from '../security/rateLimiter.js';
import { generateCivicAssist, isGeminiConfigured } from '../services/geminiAssist.js';

export function createApiRouter() {
  const router = express.Router();

  router.use(securityHeadersMiddleware);
  router.use(express.json({ limit: '512kb' }));

  // Attach unique requestId to every API response
  router.use((_req, res, next) => {
    res.locals.requestId = crypto.randomUUID();
    next();
  });

  const standardLimiter = createRateLimiter({ maxRequests: 80, windowMs: 60_000 });
  const strictLimiter = createRateLimiter({ maxRequests: 20, windowMs: 60_000 });

  router.get('/health', standardLimiter, (_req: Request, res: Response) => {
    const firebaseInfo = getFirebaseConfigInfo();
    const externalAdapter = getExternalAdapterStatus();

    res.json({
      ok: true,
      data: {
        service: 'nagarfix-api',
        status: 'available',
        timestamp: new Date().toISOString(),
        configuration: {
          firebaseConfigured: firebaseInfo.configured,
          firebaseProjectId: firebaseInfo.projectId,
          firestoreDatabaseId: firebaseInfo.firestoreDatabaseId,
          geminiConfigured: isGeminiConfigured(),
          liveCollectionEnabled: process.env.VITE_ENABLE_LIVE_COLLECTION !== 'false',
          externalForwardingEnabled: externalAdapter.enabled,
        },
        persistence: {
          mode: firebaseInfo.configured ? 'client_sdk_with_firestore_rules' : 'demo_sandbox_only',
          adminSdkFirestoreReady: false,
          note: firebaseInfo.configured
            ? 'Firebase client SDK + hardened firestore.rules handle live Firestore reads/writes; server Admin SDK verifies ID tokens without IAM.'
            : 'Firebase configuration missing; live Firestore unavailable.',
        },
      },
      requestId: res.locals.requestId,
    });
  });

  router.get('/categories', standardLimiter, (_req: Request, res: Response) => {
    res.json({
      ok: true,
      data: { categories: CIVIC_CATEGORIES },
      requestId: res.locals.requestId,
    });
  });

  router.get('/departments', standardLimiter, (_req: Request, res: Response) => {
    res.json({
      ok: true,
      data: {
        departments: JABALPUR_DEPARTMENTS,
        localities: JABALPUR_LOCALITIES,
      },
      requestId: res.locals.requestId,
    });
  });

  router.post('/routing/preview', standardLimiter, (req: Request, res: Response) => {
    const { categorySlug, locality, ward, road, immediateHazard, description } = req.body ?? {};
    if (typeof categorySlug !== 'string' || !categorySlug) {
      res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'categorySlug is required.' },
        requestId: res.locals.requestId,
      });
      return;
    }

    const routing = suggestDepartmentRouting({ categorySlug, locality, ward, road });
    const urgency = assessUrgencySuggestion({
      categorySlug,
      immediateHazard: Boolean(immediateHazard),
      description: typeof description === 'string' ? description : '',
    });

    res.json({
      ok: true,
      data: { routing, urgency },
      requestId: res.locals.requestId,
    });
  });

  router.post('/complaints/validate', strictLimiter, async (req: Request, res: Response) => {
    const parsed = CreateComplaintInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues[0]?.message || 'Invalid complaint submission payload.',
        },
        requestId: res.locals.requestId,
      });
      return;
    }

    const caller = await verifyBearerToken(req.headers.authorization);
    const routing = suggestDepartmentRouting({
      categorySlug: parsed.data.categorySlug,
      locality: parsed.data.locality,
      ward: parsed.data.ward,
      road: parsed.data.road,
    });

    res.json({
      ok: true,
      data: {
        validated: true,
        authenticatedUid: caller?.uid ?? null,
        routing,
      },
      requestId: res.locals.requestId,
    });
  });

  router.post('/ai/assist', strictLimiter, async (req: Request, res: Response) => {
    const parsed = AiAssistInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Please provide subject, description, and explicit AI consent.',
        },
        requestId: res.locals.requestId,
      });
      return;
    }

    if (!isGeminiConfigured()) {
      res.status(503).json({
        ok: false,
        error: {
          code: 'AI_NOT_CONFIGURED',
          message: 'Optional AI triage assistance is unavailable because GEMINI_API_KEY is not configured.',
        },
        requestId: res.locals.requestId,
      });
      return;
    }

    try {
      const suggestion = await generateCivicAssist(parsed.data);
      res.json({
        ok: true,
        data: suggestion,
        requestId: res.locals.requestId,
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: {
          code: 'AI_UPSTREAM_ERROR',
          message: 'AI suggestion service could not process the request. You can continue reporting normally.',
        },
        requestId: res.locals.requestId,
      });
    }
  });

  router.get('/integrations/status', standardLimiter, (_req: Request, res: Response) => {
    res.json({
      ok: true,
      data: getExternalAdapterStatus(),
      requestId: res.locals.requestId,
    });
  });

  router.post('/integrations/prepare', standardLimiter, (req: Request, res: Response) => {
    const complaint = req.body?.complaint as Complaint | undefined;
    if (!complaint || !complaint.referenceCode || !complaint.subject) {
      res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'Valid complaint summary is required to prepare dossier.' },
        requestId: res.locals.requestId,
      });
      return;
    }

    const adapterStatus = getExternalAdapterStatus();
    const dossier = prepareManualOfficialReport(complaint, adapterStatus.enabled);

    res.json({
      ok: true,
      data: { dossier },
      requestId: res.locals.requestId,
    });
  });

  router.post('/integrations/dispatch', strictLimiter, async (req: Request, res: Response) => {
    const caller = await verifyBearerToken(req.headers.authorization);
    if (!caller || !caller.emailVerified) {
      res.status(401).json({
        ok: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Verified staff authentication is required for external dispatch attempts.',
        },
        requestId: res.locals.requestId,
      });
      return;
    }

    const refCode = req.body?.nagarFixReference;
    if (typeof refCode !== 'string' || !refCode) {
      res.status(400).json({
        ok: false,
        error: { code: 'VALIDATION_ERROR', message: 'nagarFixReference is required.' },
        requestId: res.locals.requestId,
      });
      return;
    }

    const attempt = await dispatchToExternalChannel({
      nagarFixReference: refCode,
      simulateOnly: Boolean(req.body?.simulateOnly),
    });

    if (attempt.status === 'disabled') {
      res.status(403).json({
        ok: false,
        error: {
          code: 'EXTERNAL_FORWARDING_DISABLED',
          message: attempt.message,
        },
        requestId: res.locals.requestId,
      });
      return;
    }

    res.json({
      ok: true,
      data: { attempt },
      requestId: res.locals.requestId,
    });
  });

  return router;
}
