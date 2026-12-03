import fs from 'node:fs';
import path from 'node:path';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import type { NextFunction, Request, Response } from 'express';

export interface FirebasePublicConfigInfo {
  configured: boolean;
  projectId: string | null;
  firestoreDatabaseId: string | null;
}

export function getFirebaseConfigInfo(): FirebasePublicConfigInfo {
  const envProjectId = process.env.FIREBASE_PROJECT_ID;
  const envDbId = process.env.FIREBASE_DATABASE_ID;

  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as {
        projectId?: string;
        firestoreDatabaseId?: string;
      };
      if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
        return {
          configured: true,
          projectId: parsed.projectId,
          firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
        };
      }
    }
  } catch {
    // Fall through to env variables
  }

  if (envProjectId) {
    return {
      configured: true,
      projectId: envProjectId,
      firestoreDatabaseId: envDbId || '(default)',
    };
  }

  return {
    configured: false,
    projectId: null,
    firestoreDatabaseId: null,
  };
}

async function getTokenVerifierAuth() {
  const info = getFirebaseConfigInfo();
  if (!info.configured || !info.projectId) {
    return null;
  }
  // Initialize Admin SDK strictly with projectId for ID token verification (no IAM required).
  const app = getApps().length ? getApp() : initializeApp({ projectId: info.projectId });
  const { getAuth } = await import('firebase-admin/auth');
  return getAuth(app);
}

export interface VerifiedCaller {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

export async function verifyBearerToken(authHeader?: string): Promise<VerifiedCaller | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const auth = await getTokenVerifierAuth();
    if (!auth) return null;
    const decoded = await auth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified === true,
    };
  } catch {
    return null;
  }
}

export async function requireFirebaseAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const caller = await verifyBearerToken(req.headers.authorization);
  if (!caller) {
    res.status(401).json({
      ok: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Valid Firebase authentication token is required.',
      },
      requestId: res.locals.requestId || 'unknown',
    });
    return;
  }
  res.locals.caller = caller;
  next();
}
