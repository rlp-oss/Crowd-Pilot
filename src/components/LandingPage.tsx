import React, { useState } from 'react';
import { ClientConsoleView, User } from '../types';
import { Disc, Mic, Sparkles, Users, Tv, Trophy, ShieldCheck, ArrowRight, Music, Radio, Heart } from 'lucide-react';
import { CrowdPilotLogo } from './CrowdPilotLogo';

interface LandingPageProps {
  onSelectView: (view: ClientConsoleView) => void;
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onGuestEnter: (nickname: string, role: 'player' | 'guest') => void;
  onQuickDjLogin: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onSelectView,
  currentUser,
  onOpenAuthModal,
  onGuestEnter,
  onQuickDjLogin,
}) => {
  const [nickname, setNickname] = useState('');
  const [performerRole, setPerformerRole] = useState<'performer' | 'fan'>('performer');

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (nickname.trim()) {
      onGuestEnter(nickname.trim(), 'player');
      onSelectView('guest');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-12 py-4">
      {/* HERO SECTION */}
      <div className="text-center space-y-5 max-w-3xl mx-auto pt-4 flex flex-col items-center">
        {/* Descriptive CrowdPilot Logo */}
        <CrowdPilotLogo size="xl" showText={false} className="hover:scale-105 transition-transform" />

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 shadow-inner">
          <span className="w-2 h-2 rounded-full bg-fuchsia-500 animate-ping" />
          <span className="font-bold">CrowdPilot Live Host Engine v3.2</span>
          <span>•</span>
          <span className="text-fuchsia-400 font-bold">DJ Mixer • Karaoke • Crowd Trivia • AI Wishlist</span>
        </div>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight font-display leading-[1.1]">
          PILOT THE LIVE CROWD <br className="hidden sm:block" />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400">
            DJ &amp; KARAOKE SHOW
          </span>
        </h1>

        <p className="text-sm sm:text-base text-neutral-400 max-w-2xl mx-auto leading-relaxed">
          Authoritative real-time broadcast engine with dual-deck DJ faders, crossfader blending, auto-ducking, interactive crowd trivia battles, live song requests, automated 3-month AI track acquisition, and community social hub.
        </p>

        {/* CURRENT USER STATUS IF SIGNED IN */}
        {currentUser && (
          <div className="p-3 bg-neutral-900/90 border border-neutral-800 rounded-2xl max-w-md mx-auto flex items-center justify-between gap-3 text-left">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-amber-500 flex items-center justify-center font-bold text-white text-xs">
                {currentUser.username.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-bold text-white">Signed in as {currentUser.username}</p>
                <p className="text-[11px] text-neutral-400 capitalize">{currentUser.role} Account</p>
              </div>
            </div>
            <button
              onClick={() => onSelectView(currentUser.role === 'host' ? 'host' : 'guest')}
              className="py-1.5 px-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition"
            >
              Go to Console <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* TWO PRIMARY SIGN-IN ENTRY TILES: DJ/HOST vs FAN/PERFORMER */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {/* TILE 1: DJ / HOST ENTRY */}
        <div className="bg-gradient-to-b from-neutral-900 to-neutral-950 border-2 border-fuchsia-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between space-y-6 group hover:border-fuchsia-500 transition-all">
          <div className="absolute top-0 right-0 w-48 h-48 bg-fuchsia-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-fuchsia-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow-xl shadow-fuchsia-600/30">
                <Disc className="w-7 h-7 group-hover:rotate-180 transition-transform duration-700" />
              </div>
              <span className="px-3 py-1 rounded-full bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40 text-xs font-bold uppercase tracking-wider">
                Host / DJ Console
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-black text-white font-display">
                Sign in as DJ / Host
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                Full authoritative deck control, song queue management, audio soundboard, custom video FX drops, media database sync, and AI wishlist scanner.
              </p>
            </div>

            {/* Feature Pills */}
            <ul className="space-y-2 text-xs text-neutral-300 pt-2">
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>Live Karaoke Queue &amp; Singer Key-Shift Pitch Controls</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>Crowd Trivia Battles with Timer &amp; Topic Rounds</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>Real-Time 1-4 Option Audience Polls &amp; Confetti</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>MP3/CDG/MP4/WAV Folder Sync &amp; Google Drive Connectivity</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>Song Wishlist &amp; 3-Month AI Availability Search Agent</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3 pt-4 border-t border-neutral-800">
            <button
              onClick={onQuickDjLogin}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-fuchsia-600/30 cursor-pointer transition active:scale-98"
            >
              <Disc className="w-4 h-4 animate-spin-slow" /> Enter Host Deck (1-Click Demo)
            </button>

            <button
              onClick={onOpenAuthModal}
              className="w-full py-2.5 px-4 rounded-2xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Sign In with DJ Account / Register
            </button>
          </div>
        </div>

        {/* TILE 2: FAN / KARAOKE PERFORMER ENTRY */}
        <div className="bg-gradient-to-b from-neutral-900 to-neutral-950 border-2 border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between space-y-6 group hover:border-amber-500 transition-all">
          <div className="absolute top-0 right-0 w-48 h-48 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-fuchsia-600 flex items-center justify-center text-white shadow-xl shadow-amber-500/30">
                <Mic className="w-7 h-7 group-hover:scale-110 transition-transform" />
              </div>
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold uppercase tracking-wider">
                Audience / Performer
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-black text-white font-display">
                Sign in as Fan / Performer
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                Search songs, submit karaoke requests with auto-suggest, vote in live audience polls, earn singer badges, and track unavailable songs on the 3-month AI wishlist!
              </p>
            </div>

            {/* Quick Guest Name Input */}
            <form onSubmit={handleGuestSubmit} className="space-y-3 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPerformerRole('performer')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    performerRole === 'performer'
                      ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                  }`}
                >
                  🎤 Karaoke Singer
                </button>
                <button
                  type="button"
                  onClick={() => setPerformerRole('fan')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    performerRole === 'fan'
                      ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                  }`}
                >
                  🔥 Crowd Fan &amp; Trivia
                </button>
              </div>

              <div>
                <input
                  type="text"
                  required
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Enter your stage name or nickname..."
                  className="w-full bg-neutral-950 border border-neutral-800 focus:border-amber-500 rounded-2xl px-4 py-2.5 text-sm text-white placeholder-neutral-500 outline-none transition"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 cursor-pointer transition active:scale-98"
              >
                Join as Guest Performer <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
            <span>Want permanent singer badges &amp; history?</span>
            <button
              onClick={onOpenAuthModal}
              className="text-amber-400 font-bold hover:underline cursor-pointer"
            >
              Sign Up / Sign In →
            </button>
          </div>
        </div>
      </div>

      {/* QUICK LAUNCH STAGE DISPLAY & SOCIAL HUB */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Stage Display Launcher */}
        <div
          onClick={() => onSelectView('stage')}
          className="p-5 rounded-3xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition cursor-pointer flex items-center justify-between gap-4 group"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-neutral-800 text-cyan-400 flex items-center justify-center group-hover:scale-105 transition">
              <Tv className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition">
                Big Stage Display
              </h3>
              <p className="text-xs text-neutral-400">
                Clean broadcast view for venue TVs, projectors, and audience lyrics screens
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-neutral-500 group-hover:text-white group-hover:translate-x-1 transition shrink-0" />
        </div>

        {/* Social Community Hub Launcher */}
        <div
          onClick={() => onSelectView('social')}
          className="p-5 rounded-3xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition cursor-pointer flex items-center justify-between gap-4 group"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-neutral-800 text-pink-400 flex items-center justify-center group-hover:scale-105 transition">
              <Heart className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-pink-300 transition">
                DJs, Hosts &amp; Performers Social Hub
              </h3>
              <p className="text-xs text-neutral-400">
                Connect with DJs, follow star karaoke singers, shout out performances &amp; live hype
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-neutral-500 group-hover:text-white group-hover:translate-x-1 transition shrink-0" />
        </div>
      </div>
    </div>
  );
};
