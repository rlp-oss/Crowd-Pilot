import React, { useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { X, UserCheck, Disc, Mic, Eye, EyeOff, AlertCircle } from 'lucide-react';
import crowdPilotProLogo from '../assets/images/crowdpilot_pro_logo_1795315029774.jpg';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: User, token: string, targetView?: 'host' | 'guest') => void;
  initialRole?: UserRole;
  initialMode?: 'login' | 'signup';
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  initialRole = 'player',
  initialMode = 'login',
}) => {
  const [isSignUp, setIsSignUp] = useState(initialMode === 'signup');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>(initialRole === 'host' ? 'host' : 'player');
  const [rememberMe, setRememberMe] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [caslMarketingOptIn, setCaslMarketingOptIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const savedEmail = localStorage.getItem('crowdpilot_saved_email');
      if (savedEmail) {
        setEmail(savedEmail);
      }
      setRole(initialRole === 'host' ? 'host' : 'player');
      setIsSignUp(initialMode === 'signup');
      setTermsAccepted(false);
      setCaslMarketingOptIn(false);
      setError(null);
      setPassword('');
    }
  }, [isOpen, initialRole, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    const cleanPass = password;

    if (isSignUp && !username.trim()) {
      setError('Please enter a display name or stage alias.');
      return;
    }
    if (isSignUp && cleanPass.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (isSignUp && !termsAccepted) {
      setError('Please agree to the Terms of Service and Canadian Privacy Policy (PIPEDA / Law 25) to sign up.');
      return;
    }

    setLoading(true);

    if (rememberMe && cleanEmail) {
      localStorage.setItem('crowdpilot_saved_email', cleanEmail);
    }

    const endpoint = isSignUp ? '/api/auth/register' : '/api/auth/login';
    const body = isSignUp
      ? {
          username: username.trim(),
          email: cleanEmail,
          password: cleanPass,
          role,
          termsAccepted: true,
          caslMarketingOptIn,
        }
      : { email: cleanEmail, password: cleanPass, targetRole: role };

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
      onAuthSuccess(data.user, data.token, role === 'host' ? 'host' : 'guest');
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('An unexpected error occurred. Please check your details and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoHost = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'dj@crowdpilot.live', password: 'djpass123', targetRole: 'host' }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('pulsebeat_token', data.token);
        onAuthSuccess(data.user, data.token, 'host');
        onClose();
      } else {
        setError(data.error || 'Demo host login failed.');
      }
    } catch {
      setError('Could not reach server for demo host login.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoGuest = () => {
    const randomGuestId = Math.floor(Math.random() * 900) + 100;
    const guestUser: User = {
      id: 'guest_' + randomGuestId,
      username: `Singer #${randomGuestId}`,
      email: `guest${randomGuestId}@crowdpilotpro.ca`,
      role: 'player',
      createdAt: Date.now(),
      stats: { triviaWins: 0, triviaScore: 0, songsSung: 0, cheersReceived: 0 },
    };
    onAuthSuccess(guestUser, 'demo_guest_token');
    onClose();
  };

  const isHost = role === 'host';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl p-6 md:p-8 shadow-2xl text-white my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-neutral-400 hover:text-white p-2 rounded-lg hover:bg-neutral-800 transition cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <img
            src={crowdPilotProLogo}
            alt="CrowdPilot Pro"
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-xl border border-cyan-500/30 object-cover shrink-0 bg-black"
          />
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">
              {isSignUp
                ? isHost
                  ? 'Create Host Account'
                  : 'Create Player Account'
                : isHost
                  ? 'Host Console Login'
                  : 'Player & Singer Login'}
            </h2>
            <p className="text-xs text-neutral-400">
              {isHost
                ? 'Manage live karaoke decks, DJ queues, and stage displays'
                : 'Request songs, play crowd trivia, and save singer history'}
            </p>
          </div>
        </div>

        {/* Account Type Selector */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-neutral-950 border border-neutral-800 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setRole('host');
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              isHost
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Disc className="w-3.5 h-3.5 text-fuchsia-400" />
            DJ / Host
          </button>
          <button
            type="button"
            onClick={() => {
              setRole('player');
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              !isHost
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Mic className="w-3.5 h-3.5 text-cyan-400" />
            Player / Singer
          </button>
        </div>

        {/* Login / Sign Up Mode Tabs */}
        <div className="flex border-b border-neutral-800 mb-5">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setError(null);
            }}
            className={`flex-1 pb-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
              !isSignUp
                ? isHost
                  ? 'border-fuchsia-500 text-white'
                  : 'border-cyan-400 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setError(null);
            }}
            className={`flex-1 pb-2.5 text-xs font-semibold border-b-2 transition cursor-pointer ${
              isSignUp
                ? isHost
                  ? 'border-fuchsia-500 text-white'
                  : 'border-cyan-400 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            Sign Up Free
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Email / Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                {isHost ? 'Host or Venue Name' : 'Stage Name or Nickname'}
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isHost ? 'e.g. DJ Cody or Main Street Pub' : 'e.g. Alex River'}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-fuchsia-500 transition"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-fuchsia-500 transition"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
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
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={isSignUp ? 6 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isSignUp ? 'Minimum 6 characters' : 'Enter your password'}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-fuchsia-500 transition"
            />
          </div>

          <div className="space-y-2.5 text-xs text-neutral-400">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-neutral-700 bg-neutral-950 text-fuchsia-500 focus:ring-0 focus:ring-offset-0 cursor-pointer"
              />
              <span>Remember email</span>
            </label>

            {isSignUp && (
              <>
                <label className="flex items-start gap-2 cursor-pointer select-none text-[11px] leading-snug text-neutral-300">
                  <input
                    type="checkbox"
                    required
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    className="mt-0.5 rounded border-neutral-700 bg-neutral-950 text-fuchsia-500 focus:ring-0 focus:ring-offset-0 cursor-pointer shrink-0"
                  />
                  <span>
                    I agree to the CrowdPilot Terms of Service and Canadian Privacy Policy (PIPEDA &amp; Quebec Law 25).
                  </span>
                </label>

                <label className="flex items-start gap-2 cursor-pointer select-none text-[11px] leading-snug text-neutral-400">
                  <input
                    type="checkbox"
                    checked={caslMarketingOptIn}
                    onChange={(e) => setCaslMarketingOptIn(e.target.checked)}
                    className="mt-0.5 rounded border-neutral-700 bg-neutral-950 text-fuchsia-500 focus:ring-0 focus:ring-offset-0 cursor-pointer shrink-0"
                  />
                  <span>
                    Optional (CASL): Email me CrowdPilot feature updates &amp; seasonal offers from Great Canadian Hub (unsubscribe anytime).
                  </span>
                </label>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white transition cursor-pointer disabled:opacity-50 ${
              isHost
                ? 'bg-fuchsia-600 hover:bg-fuchsia-500'
                : 'bg-cyan-600 hover:bg-cyan-500'
            }`}
          >
            {loading
              ? 'Please wait...'
              : isSignUp
                ? isHost
                  ? 'Create Host Account'
                  : 'Create Free Player Account'
                : isHost
                  ? 'Log In to Host Console'
                  : 'Log In to Player App'}
          </button>
        </form>

        {/* Quick Preview Access */}
        <div className="mt-6 pt-5 border-t border-neutral-800">
          <p className="text-xs text-neutral-500 mb-3">Quick preview without creating an account</p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleQuickDemoHost}
              type="button"
              disabled={loading}
              className="py-2 px-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-xs font-medium text-neutral-200 flex items-center justify-center gap-1.5 border border-neutral-800 transition cursor-pointer whitespace-nowrap"
            >
              <Disc className="w-3.5 h-3.5 text-fuchsia-400" />
              Demo Host
            </button>
            <button
              onClick={handleQuickDemoGuest}
              type="button"
              disabled={loading}
              className="py-2 px-3 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-xs font-medium text-neutral-200 flex items-center justify-center gap-1.5 border border-neutral-800 transition cursor-pointer whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
              Quick Guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
