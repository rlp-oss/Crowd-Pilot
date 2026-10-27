import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  getDocFromServer,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfigRaw from '../../firebase-applet-config.json';

const firebaseConfig = {
  apiKey: firebaseConfigRaw.apiKey,
  authDomain: firebaseConfigRaw.authDomain,
  projectId: firebaseConfigRaw.projectId,
  storageBucket: firebaseConfigRaw.storageBucket,
  messagingSenderId: firebaseConfigRaw.messagingSenderId,
  appId: firebaseConfigRaw.appId,
};

// Initialize Firebase App
export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Firestore with custom database ID if present
export const db = firebaseConfigRaw.firestoreDatabaseId
  ? getFirestore(app, firebaseConfigRaw.firestoreDatabaseId)
  : getFirestore(app);

// Google Auth Provider configured for OAuth popup
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// Test connection on boot per Firebase skill guidelines
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase connection notice: client is offline or starting up.');
    }
  }
}
testConnection();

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

/**
 * Sync user profile to Firestore
 */
export async function syncUserProfileToFirestore(user: FirebaseUser, role: 'host' | 'player' | 'guest' = 'player', customName?: string): Promise<FirebaseUserProfile> {
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as FirebaseUserProfile;
      const updated: Partial<FirebaseUserProfile> = {
        visitCount: (existing.visitCount || 0) + 1,
        displayName: customName || user.displayName || existing.displayName || 'CrowdPilot Star',
      };
      await setDoc(userRef, updated, { merge: true });
      return {
        ...existing,
        ...updated,
        uid: user.uid,
        email: user.email || '',
      };
    } else {
      const newProfile: FirebaseUserProfile = {
        uid: user.uid,
        displayName: customName || user.displayName || (user.email ? user.email.split('@')[0] : 'CrowdPilot Star'),
        email: user.email || '',
        role: role,
        avatar: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
        visitCount: 1,
        badge: role === 'host' ? 'DJ Pioneer' : 'Rising Star',
        createdAt: serverTimestamp(),
        stats: {
          triviaWins: 0,
          triviaScore: 0,
          songsSung: 0,
          cheersReceived: 0,
        },
      };
      await setDoc(userRef, newProfile);
      return newProfile;
    }
  } catch (err) {
    console.error('Failed to sync user profile to Firestore:', err);
    // Fallback in-memory profile if network is constrained
    return {
      uid: user.uid,
      displayName: customName || user.displayName || (user.email ? user.email.split('@')[0] : 'CrowdPilot Star'),
      email: user.email || '',
      role: role,
      avatar: user.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.uid}`,
      visitCount: 1,
      badge: role === 'host' ? 'DJ Pioneer' : 'Rising Star',
    };
  }
}

/**
 * Sign in with Google Popup
 */
export async function signInWithGoogle(preferredRole: 'host' | 'player' | 'guest' = 'player'): Promise<{ user: FirebaseUser; profile: FirebaseUserProfile; token: string }> {
  const result = await signInWithPopup(auth, googleProvider);
  const token = await result.user.getIdToken();
  const profile = await syncUserProfileToFirestore(result.user, preferredRole);
  return { user: result.user, profile, token };
}

/**
 * Sign in with Email and Password
 */
export async function logInWithEmail(email: string, pass: string): Promise<{ user: FirebaseUser; profile: FirebaseUserProfile; token: string }> {
  const cred = await signInWithEmailAndPassword(auth, email, pass);
  const token = await cred.user.getIdToken();
  const profile = await syncUserProfileToFirestore(cred.user);
  return { user: cred.user, profile, token };
}

/**
 * Register with Email and Password
 */
export async function registerWithEmail(email: string, pass: string, displayName: string, role: 'host' | 'player' | 'guest'): Promise<{ user: FirebaseUser; profile: FirebaseUserProfile; token: string }> {
  const cred = await createUserWithEmailAndPassword(auth, email, pass);
  if (displayName) {
    await updateProfile(cred.user, { displayName });
  }
  const token = await cred.user.getIdToken();
  const profile = await syncUserProfileToFirestore(cred.user, role, displayName);
  return { user: cred.user, profile, token };
}

/**
 * Log out
 */
export async function logOut(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged };
