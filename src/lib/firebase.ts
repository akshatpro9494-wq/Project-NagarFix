import type { FirebaseApp } from 'firebase/app';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

const isPlaceholderConfig =
  !firebaseConfig?.projectId || firebaseConfig.projectId === 'remixed-project-id';

export const firebaseConfigured = !isPlaceholderConfig;

export interface FirebaseClientBundle {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProvider;
}

let cachedBundle: FirebaseClientBundle | null = null;
let bundlePromise: Promise<FirebaseClientBundle | null> | null = null;

/**
 * Lazily loads Firebase SDK chunks only when Live Mode or Google Auth is requested,
 * keeping initial non-authenticated entry routes lightweight and fast.
 */
export async function ensureFirebaseClient(): Promise<FirebaseClientBundle | null> {
  if (isPlaceholderConfig) return null;
  if (cachedBundle) return cachedBundle;

  if (!bundlePromise) {
    bundlePromise = (async () => {
      const [{ initializeApp }, { getAuth, GoogleAuthProvider }, { getFirestore }] =
        await Promise.all([
          import('firebase/app'),
          import('firebase/auth'),
          import('firebase/firestore'),
        ]);

      const app = initializeApp(firebaseConfig);
      const db = firebaseConfig.firestoreDatabaseId
        ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
        : getFirestore(app);
      const auth = getAuth(app);
      const googleProvider = new GoogleAuthProvider();

      cachedBundle = { app, auth, db, googleProvider };
      return cachedBundle;
    })().catch((err) => {
      bundlePromise = null;
      throw err;
    });
  }

  return bundlePromise;
}

export function getLoadedFirebaseBundle(): FirebaseClientBundle | null {
  return cachedBundle;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = cachedBundle?.auth.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testFirestoreConnection(): Promise<{
  connected: boolean;
  errorMessage?: string;
}> {
  const bundle = await ensureFirebaseClient();
  if (!bundle) {
    return { connected: false, errorMessage: 'Firebase configuration missing.' };
  }
  try {
    const { doc, getDocFromServer } = await import('firebase/firestore');
    await getDocFromServer(doc(bundle.db, 'test', 'connection'));
    return { connected: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration (client is offline).');
      return { connected: false, errorMessage: 'Firestore client is offline.' };
    }
    return { connected: true };
  }
}
