import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { User, UserRole } from '../types';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);

// Explicitly persist Firebase Auth sessions in IndexedDB across browser restarts & deployments
if (typeof window !== 'undefined') {
  setPersistence(firebaseAuth, browserLocalPersistence).catch(() => {});
}

const configuredDatabaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const firestoreDb: Firestore = configuredDatabaseId
  ? getFirestore(app, configuredDatabaseId)
  : getFirestore(app);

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: firebaseAuth.currentUser?.uid,
      email: firebaseAuth.currentUser?.email,
      emailVerified: firebaseAuth.currentUser?.emailVerified,
      isAnonymous: firebaseAuth.currentUser?.isAnonymous,
      tenantId: firebaseAuth.currentUser?.tenantId,
      providerInfo:
        firebaseAuth.currentUser?.providerData?.map((provider) => ({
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

// Validate Firestore connectivity on startup without blocking UI
let connectionChecked = false;
export async function testFirestoreConnection(): Promise<void> {
  if (connectionChecked || typeof window === 'undefined') return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(firestoreDb, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'host' | 'player' | 'guest';
  avatar?: string;
  createdAt: string;
  updatedAt: string;
  caslMarketingOptIn?: boolean;
}

function sanitizeRole(raw: unknown): 'host' | 'player' | 'guest' {
  if (raw === 'host') return 'host';
  if (raw === 'guest') return 'guest';
  return 'player';
}

/**
 * Persists the signed-in user's account profile in Cloud Firestore (`/users/{uid}`)
 * so their account and Host/Player role survive server restarts, container redeploys, and new devices.
 */
export async function saveCloudUserProfile(
  firebaseUser: FirebaseUser,
  profile: {
    displayName?: string;
    email?: string;
    role?: UserRole;
    avatar?: string | null;
    caslMarketingOptIn?: boolean;
  }
): Promise<CloudUserProfile | null> {
  if (!firebaseUser?.uid) return null;

  const docPath = `users/${firebaseUser.uid}`;
  const docRef = doc(firestoreDb, 'users', firebaseUser.uid);

  try {
    let existingRole: 'host' | 'player' | 'guest' | null = null;
    let existingCreatedAt: string | null = null;
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data() as Partial<CloudUserProfile>;
        if (data.role) existingRole = sanitizeRole(data.role);
        if (typeof data.createdAt === 'string') existingCreatedAt = data.createdAt;
      }
    } catch {
      // Proceed with merge write if initial read fails
    }

    const resolvedRole: 'host' | 'player' | 'guest' =
      profile.role === 'host' || existingRole === 'host'
        ? 'host'
        : sanitizeRole(profile.role || existingRole || 'player');

    const nowIso = new Date().toISOString();
    const rawDisplayName = (
      profile.displayName ||
      firebaseUser.displayName ||
      firebaseUser.email?.split('@')[0] ||
      'CrowdPilot User'
    ).trim();
    const displayName = (rawDisplayName || 'CrowdPilot User').slice(0, 100);
    const email = (profile.email || firebaseUser.email || '').toLowerCase().trim().slice(0, 150);
    const avatar = (profile.avatar || firebaseUser.photoURL || '').slice(0, 500);

    const payload: CloudUserProfile = {
      uid: firebaseUser.uid,
      displayName,
      email,
      role: resolvedRole,
      ...(avatar ? { avatar } : {}),
      createdAt: existingCreatedAt || nowIso,
      updatedAt: nowIso,
      ...(typeof profile.caslMarketingOptIn === 'boolean'
        ? { caslMarketingOptIn: profile.caslMarketingOptIn }
        : {}),
    };

    try {
      await setDoc(docRef, payload, { merge: true });
    } catch (writeErr) {
      handleFirestoreError(writeErr, OperationType.WRITE, docPath);
    }

    return payload;
  } catch {
    // Cloud profile write is non-blocking so sign-in still succeeds even offline
    return null;
  }
}

export async function loadCloudUserProfile(uid: string): Promise<CloudUserProfile | null> {
  if (!uid) return null;
  const docPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(firestoreDb, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<CloudUserProfile>;
    return {
      uid,
      displayName: typeof data.displayName === 'string' ? data.displayName : 'CrowdPilot User',
      email: typeof data.email === 'string' ? data.email : '',
      role: sanitizeRole(data.role),
      avatar: typeof data.avatar === 'string' ? data.avatar : undefined,
      createdAt: typeof data.createdAt === 'string' ? data.createdAt : new Date().toISOString(),
      updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      caslMarketingOptIn: Boolean(data.caslMarketingOptIn),
    };
  } catch (err) {
    try {
      handleFirestoreError(err, OperationType.GET, docPath);
    } catch {
      return null;
    }
  }
}

/**
 * Verifies the active Firebase user against the backend via a fresh signed Firebase ID token,
 * automatically re-hydrating their account & minting a fresh backend session JWT even after
 * a full server restart or container redeploy.
 */
export async function syncFirebaseUserToBackend(
  firebaseUser: FirebaseUser,
  preferredRole?: UserRole
): Promise<{ user: User; token: string } | null> {
  if (!firebaseUser) return null;

  const cloudProfile = await loadCloudUserProfile(firebaseUser.uid);
  const resolvedRole: UserRole =
    preferredRole === 'host' || cloudProfile?.role === 'host'
      ? 'host'
      : cloudProfile?.role || preferredRole || 'player';
  const resolvedDisplayName =
    cloudProfile?.displayName ||
    firebaseUser.displayName ||
    firebaseUser.email?.split('@')[0] ||
    'CrowdPilot User';

  const idToken = await firebaseUser.getIdToken();
  const res = await fetch('/api/auth/firebase-sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      idToken,
      role: resolvedRole,
      displayName: resolvedDisplayName,
      caslMarketingOptIn: Boolean(cloudProfile?.caslMarketingOptIn),
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as { token?: string; user?: User };
  if (!data.token || !data.user) return null;

  localStorage.setItem('pulsebeat_token', data.token);
  localStorage.setItem('crowdpilot_auth_provider', 'google');
  if (data.user.email) {
    localStorage.setItem('crowdpilot_saved_email', data.user.email);
  }

  // Ensure Cloud Firestore profile stays in sync with resolved role
  void saveCloudUserProfile(firebaseUser, {
    displayName: data.user.username,
    email: data.user.email,
    role: data.user.role,
    avatar: firebaseUser.photoURL,
  });

  return { user: data.user, token: data.token };
}

export function subscribeToFirebaseAuthUser(
  callback: (firebaseUser: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(firebaseAuth, callback);
}
