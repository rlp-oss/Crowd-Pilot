import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { X, Lock, ShieldCheck, UserCheck, Disc, Sparkles, Eye, EyeOff, CheckCircle2, AlertCircle } from 'lucide-react';
import { signInWithGoogle, logInWithEmail, registerWithEmail } from '../firebase/firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: User, token: string) => void;
  initialRole?: UserRole;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onAuthSuccess, initialRole = 'player' }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Restore saved email if user chose "Remember Me" previously
  useEffect(() => {
    if (isOpen) {
      const savedEmail = localStorage.getItem('crowdpilot_saved_email');
      if (savedEmail) {
        setEmail(savedEmail);
      }
      setRole(initialRole);
      setError(null);
      setInfoMessage(null);
    }
  }, [isOpen, initialRole]);

  if (!isOpen) return null;

  // Handle Google Sign-in with Firebase Auth
  const handleGoogleSignIn = async () => {
    setError(null);
    setInfoMessage(null);
    setGoogleLoading(true);

    try {
      const { user: fbUser, profile } = await signInWithGoogle(role);

      // Sync with server session
      const syncRes = await fetch('/api/auth/firebase-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: profile.displayName || fbUser.displayName,
          role: profile.role || role,
          avatar: fbUser.photoURL,
        }),
      });

      let appUser: User;
      let sessionToken = 'firebase_token';

      if (syncRes.ok) {
        const syncData = await syncRes.json();
        appUser = syncData.user;
        sessionToken = syncData.token;
      } else {
        appUser = {
          id: `fb_${fbUser.uid}`,
          username: fbUser.displayName || fbUser.email?.split('@')[0] || 'CrowdPilot Star',
          email: fbUser.email || '',
          role: profile.role || role,
          createdAt: Date.now(),
          stats: { triviaWins: 0, triviaScore: 0, songsSung: 0, cheersReceived: 0 },
        };
      }

      if (rememberMe && fbUser.email) {
        localStorage.setItem('crowdpilot_saved_email', fbUser.email);
      }
      localStorage.setItem('pulsebeat_token', sessionToken);
      localStorage.setItem('crowdpilot_auth_provider', 'google');

      onAuthSuccess(appUser, sessionToken);
      onClose();
    } catch (err: unknown) {
      console.error('Google Sign-In Error:', err);
      if (err instanceof Error) {
        if (err.message.includes('popup-closed-by-user')) {
          setError('Google sign-in popup was closed before completing. Please try again.');
        } else if (err.message.includes('network-request-failed')) {
          setError('Network issue connecting to Google. Please check your internet connection.');
        } else {
          setError(err.message);
        }
      } else {
        setError('Failed to sign in with Google');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  // Handle Standard Email/Password Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setLoading(true);

    const cleanEmail = email.trim();
    const cleanPass = password.trim();

    if (rememberMe && cleanEmail) {
      localStorage.setItem('crowdpilot_saved_email', cleanEmail);
    }

    // Try Firebase Email Auth first
    try {
      if (isSignUp) {
        const { user: fbUser, profile } = await registerWithEmail(cleanEmail, cleanPass, username.trim(), role);

        // Sync with backend
        const syncRes = await fetch('/api/auth/firebase-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            uid: fbUser.uid,
            email: cleanEmail,
            displayName: username.trim() || profile.displayName,
            role,
          }),
        });

        const syncData = syncRes.ok ? await syncRes.json() : null;
        const appUser: User = syncData?.user || {
          id: `fb_${fbUser.uid}`,
          username: username.trim() || fbUser.email?.split('@')[0] || 'CrowdPilot Star',
          email: cleanEmail,
          role,
          createdAt: Date.now(),
          stats: { triviaWins: 0, triviaScore: 0, songsSung: 0, cheersReceived: 0 },
        };
        const token = syncData?.token || 'firebase_token';

        localStorage.setItem('pulsebeat_token', token);
        onAuthSuccess(appUser, token);
        onClose();
        return;
      } else {
        // Try logging in with Firebase Email Auth
        try {
          const { user: fbUser, profile } = await logInWithEmail(cleanEmail, cleanPass);
          const syncRes = await fetch('/api/auth/firebase-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid: fbUser.uid,
              email: cleanEmail,
              displayName: profile.displayName,
              role: profile.role,
            }),
          });
          const syncData = syncRes.ok ? await syncRes.json() : null;
          const appUser: User = syncData?.user || {
            id: `fb_${fbUser.uid}`,
            username: profile.displayName || fbUser.email?.split('@')[0] || 'CrowdPilot Star',
            email: cleanEmail,
            role: profile.role,
            createdAt: Date.now(),
            stats: { triviaWins: 0, triviaScore: 0, songsSung: 0, cheersReceived: 0 },
          };
          const token = syncData?.token || 'firebase_token';

          localStorage.setItem('pulsebeat_token', token);
          onAuthSuccess(appUser, token);
          onClose();
          return;
        } catch (firebaseErr: unknown) {
          // If Firebase account not found, fall back to checking server database credentials
          console.warn('Firebase login attempt, falling back to server DB:', firebaseErr);
        }
      }
    } catch (fbErr: unknown) {
      console.warn('Primary Firebase auth passed to fallback:', fbErr);
    }

    // Server-side fallback for saved credentials in database
    const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
    const body = isSignUp ? { username, email: cleanEmail, password: cleanPass, role } : { email: cleanEmail, password: cleanPass };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      localStorage.setItem('pulsebeat_token', data.token);
      onAuthSuccess(data.user, data.token);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred. Please verify your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoHost = async () => {
    setEmail('dj@crowdpilot.live');
    setPassword('djpass123');
    setIsSignUp(false);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'dj@crowdpilot.live', password: 'djpass123' }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('pulsebeat_token', data.token);
        onAuthSuccess(data.user, data.token);
        onClose();
      } else {
        setError(data.error || 'Quick login failed');
      }
    } catch {
      setError('Quick login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoGuest = async () => {
    const randomGuestId = Math.floor(Math.random() * 900) + 100;
    const guestUser: User = {
      id: 'guest_' + randomGuestId,
      username: `Guest Star #${randomGuestId}`,
      email: `guest${randomGuestId}@example.com`,
      role: 'guest',
      createdAt: Date.now(),
      stats: { triviaWins: 1, triviaScore: 120, songsSung: 1, cheersReceived: 45 },
    };
    onAuthSuccess(guestUser, 'demo_guest_token');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn overflow-y-auto">
      <div className="relative w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-6 md:p-8 shadow-2xl text-white my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-neutral-400 hover:text-white p-2 rounded-full hover:bg-neutral-800 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-fuchsia-600 via-pink-600 to-amber-500 flex items-center justify-center shadow-lg shadow-fuchsia-500/20">
            <Disc className="w-5 h-5 text-white animate-spin-slow" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display tracking-tight">
              {isSignUp ? 'Create CrowdPilot Account' : 'Sign in to CrowdPilot'}
            </h2>
            <p className="text-xs text-neutral-400">DJ Mixer, Karaoke &amp; Audience Trivia Engine</p>
          </div>
        </div>

        {/* Security & Cloud Persistence Badge */}
        <div className="my-4 flex items-center gap-2 p-2.5 rounded-xl bg-neutral-800/60 border border-emerald-500/30 text-xs text-emerald-400">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>
            <strong>Cloud &amp; Firestore Verified:</strong> Instant Google Sign-in with secure persistent storage.
          </span>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Informational Message */}
        {infoMessage && (
          <div className="mb-4 p-3 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{infoMessage}</span>
          </div>
        )}

        {/* PROMINENT GOOGLE ONE-CLICK SIGN IN BUTTON */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || loading}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-neutral-100 text-neutral-900 font-semibold text-sm flex items-center justify-center gap-3 shadow-md hover:shadow-lg transition cursor-pointer disabled:opacity-60 active:scale-98"
          >
            {googleLoading ? (
              <div className="w-5 h-5 border-2 border-neutral-800 border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
            )}
            <span>{isSignUp ? 'Sign up with Google' : 'Sign in with Google'}</span>
          </button>

          {/* DIVIDER */}
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-neutral-800" />
            <span className="flex-shrink mx-3 text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">
              or continue with email
            </span>
            <div className="flex-grow border-t border-neutral-800" />
          </div>
        </div>

        {/* EMAIL / PASSWORD FORM */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Display Name / Stage Alias</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. DJ Spark or Karaoke Queen"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-fuchsia-500 transition"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-fuchsia-500 transition"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-neutral-300">Password</label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-neutral-400 hover:text-neutral-200 text-xs flex items-center gap-1 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPassword ? 'Hide' : 'Show'}</span>
              </button>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-fuchsia-500 transition pr-10"
              />
            </div>
          </div>

          {/* Remember credentials check */}
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-950 text-fuchsia-500 focus:ring-0 focus:ring-offset-0 cursor-pointer"
              />
              <span>Remember my saved email</span>
            </label>
          </div>

          {/* Role selector on Sign Up or Role Change */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1">Console Access Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole('host')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  role === 'host'
                    ? 'border-fuchsia-500 bg-fuchsia-500/20 text-fuchsia-300 shadow-sm'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Disc className="w-3.5 h-3.5" /> DJ Host Deck
              </button>
              <button
                type="button"
                onClick={() => setRole('player')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  role === 'player'
                    ? 'border-amber-500 bg-amber-500/20 text-amber-300 shadow-sm'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" /> Singer / Performer
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white font-semibold text-sm shadow-lg shadow-fuchsia-600/30 disabled:opacity-50 transition cursor-pointer active:scale-98"
          >
            {loading ? 'Authenticating...' : isSignUp ? 'Create Cloud Account' : 'Sign In with Saved Credentials'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-neutral-400">
          <span>{isSignUp ? 'Already registered?' : 'Need a new account?'}</span>
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError(null);
            }}
            className="text-fuchsia-400 hover:text-fuchsia-300 font-semibold underline cursor-pointer"
          >
            {isSignUp ? 'Sign In with existing account' : 'Sign Up free'}
          </button>
        </div>

        {/* Quick Demo Access Bar */}
        <div className="mt-6 pt-5 border-t border-neutral-800">
          <div className="text-[11px] uppercase tracking-wider text-neutral-500 mb-2 font-semibold flex items-center justify-between">
            <span>Instant Test Accounts</span>
            <span className="text-[10px] text-neutral-600">Saved presets</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleQuickDemoHost}
              type="button"
              className="py-2 px-3 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-xs font-medium text-neutral-200 flex items-center justify-center gap-1.5 border border-neutral-700/60 transition cursor-pointer"
            >
              <Disc className="w-3.5 h-3.5 text-fuchsia-400" /> Demo DJ Host
            </button>
            <button
              onClick={handleQuickDemoGuest}
              type="button"
              className="py-2 px-3 rounded-xl bg-neutral-800/80 hover:bg-neutral-800 text-xs font-medium text-neutral-200 flex items-center justify-center gap-1.5 border border-neutral-700/60 transition cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-400" /> Quick Guest Pass
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
