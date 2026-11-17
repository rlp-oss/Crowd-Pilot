// Zero-Cost Local Auth Stub: Firebase Firestore & Cloud Auth removed to eliminate Google Cloud billing charges.

export const app = null;
export const auth = null;
export const db = null;
export const googleProvider = null;

export interface FirebaseUserProfile {
  uid: string;
  displayName: string;
  email: string;
  role: 'host' | 'player' | 'guest';
  avatar?: string;
  visitCount: number;
  badge: string;
  createdAt?: unknown;
  stats?: {
    triviaWins: number;
    triviaScore: number;
    songsSung: number;
    cheersReceived: number;
  };
}

export async function signInWithGoogle(): Promise<never> {
  throw new Error('Cloud Firebase authentication is disabled to prevent billing charges. Please sign in with Email/Password or Quick Demo.');
}

export async function logInWithEmail(): Promise<never> {
  throw new Error('Firebase disabled; use local server authentication.');
}

export async function registerWithEmail(): Promise<never> {
  throw new Error('Firebase disabled; use local server authentication.');
}

export async function logOut(): Promise<void> {
  return;
}

export function onAuthStateChanged(_auth: unknown, _cb: (user: unknown) => void): () => void {
  return () => {};
}
