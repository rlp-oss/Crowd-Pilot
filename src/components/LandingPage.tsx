import React, { useState } from 'react';
import { ClientConsoleView, User, HostSubscriptionStatus } from '../types';
import { HOST_SUBSCRIPTION_PLANS, GUEST_FREE_PLAN, PLATFORM_COMPLIANCE } from '../data/subscriptionPlans';
import {
  Disc,
  Mic,
  Sparkles,
  Users,
  Tv,
  Trophy,
  ShieldCheck,
  ArrowRight,
  Music,
  Radio,
  Heart,
  Bot,
  CreditCard,
  Building2,
  Globe,
  Sliders,
  Check,
  ExternalLink,
  Flame,
  Award,
  Video,
  Lock,
  Mail,
  Zap,
} from 'lucide-react';
import { CrowdPilotLogo } from './CrowdPilotLogo';

interface LandingPageProps {
  onSelectView: (view: ClientConsoleView) => void;
  currentUser: User | null;
  currentSubscription?: HostSubscriptionStatus;
  onOpenAuthModal: () => void;
  onGuestEnter: (nickname: string, role: 'player' | 'guest') => void;
  onQuickDjLogin: () => void;
  onOpenAiExpert?: () => void;
  onOpenSubscriptionModal?: () => void;
  onOpenLicensingGuide?: () => void;
  onOpenComplianceModal?: (tab?: 'terms' | 'privacy' | 'music_disclaimer' | 'cookies') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onSelectView,
  currentUser,
  currentSubscription,
  onOpenAuthModal,
  onGuestEnter,
  onQuickDjLogin,
  onOpenAiExpert,
  onOpenSubscriptionModal,
  onOpenLicensingGuide,
  onOpenComplianceModal,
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
    <div className="max-w-6xl mx-auto space-y-16 py-6 text-neutral-100">
      {/* 1. HERO SECTION */}
      <section className="text-center space-y-6 max-w-4xl mx-auto pt-4 flex flex-col items-center">
        {/* Brand Logo */}
        <CrowdPilotLogo size="xl" showText={false} className="hover:scale-105 transition-transform" />

        {/* Clean Unboxed Metadata Kicker */}
        <div className="flex items-center gap-2 text-xs text-neutral-400">
          <span className="font-semibold text-neutral-200">CrowdPilot Live Host Engine</span>
          <span aria-hidden="true">·</span>
          <span>Dual DJ Mixer</span>
          <span aria-hidden="true">·</span>
          <span>Karaoke Stems</span>
          <span aria-hidden="true">·</span>
          <span>Crowd Trivia</span>
          <span aria-hidden="true">·</span>
          <span className="text-fuchsia-400 font-semibold">AI System Expert</span>
        </div>

        {/* Marquee Headline */}
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight font-display leading-[1.08] max-w-3xl">
          PILOT THE LIVE CROWD <br />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-fuchsia-500 via-pink-500 to-amber-400">
            DJ &amp; KARAOKE SHOW
          </span>
        </h1>

        <p className="text-sm sm:text-base text-neutral-400 max-w-2xl mx-auto leading-relaxed">
          The all-in-one broadcast engine for working DJs, karaoke hosts, streaming creators, and hospitality venues. Featuring authoritative multi-console control, Lyria-powered virtual announcements, interactive crowd games, and an AI copilot to guide your entire setup.
        </p>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={onQuickDjLogin}
            className="py-3.5 px-6 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white font-bold text-sm flex items-center gap-2 shadow-xl shadow-fuchsia-600/30 transition cursor-pointer"
          >
            <Disc className="w-4 h-4 animate-spin-slow" />
            Enter Host Deck
          </button>

          {onOpenAiExpert && (
            <button
              onClick={onOpenAiExpert}
              className="py-3.5 px-6 rounded-2xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-white font-bold text-sm flex items-center gap-2 shadow-lg transition cursor-pointer"
            >
              <Bot className="w-4 h-4 text-cyan-400" />
              Launch AI Setup Assistant
            </button>
          )}

          {onOpenSubscriptionModal && (
            <button
              onClick={onOpenSubscriptionModal}
              className="py-3.5 px-5 rounded-2xl bg-neutral-900/80 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-amber-400" />
              View Host Passes &amp; Pricing
            </button>
          )}
        </div>

        {/* Current User Bar if signed in */}
        {currentUser && (
          <div className="p-3 bg-neutral-900/90 border border-neutral-800 rounded-2xl max-w-md w-full mx-auto flex items-center justify-between gap-3 text-left mt-2">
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
      </section>

      {/* 2. TWO PRIMARY ENTRY TILES: DJ/HOST vs GUEST/SINGER */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
        {/* TILE 1: DJ / HOST ENTRY */}
        <div className="bg-neutral-900/90 border border-fuchsia-500/30 rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6 group hover:border-fuchsia-500/60 transition-all shadow-xl">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-fuchsia-600/30">
                <Disc className="w-6 h-6 group-hover:rotate-180 transition-transform duration-700" />
              </div>
              <span className="text-xs font-bold text-fuchsia-400">
                Host Deck Console
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-black text-white font-display">
                Sign in as DJ / Host
              </h2>
              <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                Dual-deck DJ mixer with faders, crossfader blending, auto-ducking microphone talkover, live singer key-shift pitch controls, 8 soundpads with Lyria AI generator, custom video MP4 drops, and AI-assisted venue operations.
              </p>
            </div>

            <div className="pt-2 space-y-2 text-xs text-neutral-300">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>Multi-Venue Management with dedicated songs, singers &amp; specials</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>Singer Fortune Wheel &amp; Host Final Spin top prize</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>3-Round Vocal Championship with 60/40 Judge &amp; Anonymous Crowd voting</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-500" />
                <span>Monthly Season Championship with streak combo multipliers</span>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-neutral-800">
            <button
              onClick={onQuickDjLogin}
              className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xl shadow-fuchsia-600/30 cursor-pointer transition"
            >
              <Disc className="w-4 h-4" /> Enter Host Deck (1-Click Launch)
            </button>

            <button
              onClick={onOpenAuthModal}
              className="w-full py-2.5 px-4 rounded-2xl bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
            >
              Sign In with DJ Account / Register
            </button>
          </div>
        </div>

        {/* TILE 2: GUEST / SINGER ENTRY (100% FREE) */}
        <div className="bg-neutral-900/90 border border-amber-500/30 rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6 group hover:border-amber-500/60 transition-all shadow-xl">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/30">
                <Mic className="w-6 h-6 group-hover:scale-110 transition-transform" />
              </div>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                100% Free Forever
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-black text-white font-display">
                Join as Singer, Fan &amp; Contestant
              </h2>
              <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                Free for all audience members. Submit karaoke song requests with auto-suggest, vote anonymously in vocal competitions, answer speed trivia battles for streak combo multipliers, and spin the Fortune Wheel!
              </p>
            </div>

            {/* Quick Guest Name Input Form */}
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
                  🔥 Trivia &amp; Crowd Fan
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
                Join Free Mobile Console <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="pt-4 border-t border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
            <span>Want permanent singer badges &amp; history?</span>
            <button
              onClick={onOpenAuthModal}
              className="text-amber-400 font-bold hover:underline cursor-pointer"
            >
              Sign In with Account →
            </button>
          </div>
        </div>
      </section>

      {/* 3. AI SYSTEM EXPERT FEATURE SPOTLIGHT */}
      <section className="p-8 rounded-3xl bg-gradient-to-b from-neutral-900 to-neutral-950 border border-cyan-500/30 space-y-6 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-neutral-800 pb-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                Intelligent Live Operations Copilot
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
              CrowdPilot Maestro AI — Your System Expert
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Never get stuck before or during a live show. The AI System Expert walks anyone step-by-step through configuring your venue, sound effects, media library, game shows, and promotions, with instant 1-click execution triggers.
            </p>
          </div>

          {onOpenAiExpert && (
            <button
              onClick={onOpenAiExpert}
              className="py-3 px-6 rounded-2xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-cyan-600/30 transition shrink-0 cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              Open AI Setup Wizard
            </button>
          )}
        </div>

        {/* 5-Step Guided Process Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2">
          <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-2">
            <span className="text-lg">🏢</span>
            <h3 className="text-xs font-bold text-white">01. Venue Setup</h3>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Create and brand your venue with dedicated song catalogs, regular singer rosters, and room codes.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-2">
            <span className="text-lg">🎛️</span>
            <h3 className="text-xs font-bold text-white">02. FX &amp; Soundpads</h3>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Set up 8 DJ hotkeys, drop airhorns and applause, and generate custom audio effects with Lyria AI.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-2">
            <span className="text-lg">📚</span>
            <h3 className="text-xs font-bold text-white">03. Media Library</h3>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Connect local hard drive folders or Google Drive, sync MP3+G/MP4 files, and scan the 3-month AI Wishlist.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-2">
            <span className="text-lg">🎯</span>
            <h3 className="text-xs font-bold text-white">04. Game Shows</h3>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Launch Speed Trivia battles, the Singer Fortune Wheel, and 5-judge Karaoke Competitions.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-neutral-950/70 border border-neutral-800 space-y-2">
            <span className="text-lg">🍹</span>
            <h3 className="text-xs font-bold text-white">05. Live Specials</h3>
            <p className="text-[11px] text-neutral-400 leading-relaxed">
              Broadcast drink discounts and kitchen specials to the big screen and mobile devices on autopilot.
            </p>
          </div>
        </div>
      </section>

      {/* 4. TRANSPARENT SUBSCRIPTION & HOST PASS PRICING */}
      <section className="space-y-8">
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-400">
            <ShieldCheck className="w-4 h-4" />
            <span>FLEXIBLE HOST TIERS · FREE FOR FANS &amp; SINGERS</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white font-display">
            Host Deck Passes &amp; Subscriptions
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
            Choose the pass tailored to your event schedule. From single-night house parties to full commercial venue residencies, payments are processed securely through Stripe.
          </p>
        </div>

        {/* Free Guest Policy Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-neutral-900 to-neutral-900 border border-emerald-500/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3 text-emerald-300">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Check className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-white">
                Guest Mobile App is 100% Free Forever
              </p>
              <p className="text-neutral-300 text-[11px]">
                Audience members, karaoke singers, trivia contestants, and fans never pay a penny to join, sing, or vote. Subscriptions apply strictly to the DJ Host Deck and host operating tools.
              </p>
            </div>
          </div>

          <button
            onClick={() => onSelectView('guest')}
            className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 transition cursor-pointer"
          >
            Open Free Guest App
          </button>
        </div>

        {/* Pricing Cards Grid (5 Tiers + Free Guest) */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {HOST_SUBSCRIPTION_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`p-5 rounded-3xl border flex flex-col justify-between space-y-4 transition ${
                plan.highlight
                  ? 'border-fuchsia-500 bg-gradient-to-b from-neutral-900 via-neutral-900 to-fuchsia-950/30 shadow-xl shadow-fuchsia-600/10 ring-1 ring-fuchsia-500'
                  : 'border-neutral-800 bg-neutral-950 hover:border-neutral-700'
              }`}
            >
              <div className="space-y-3">
                {plan.badge ? (
                  <span className="text-[10px] font-black text-fuchsia-300 bg-fuchsia-500/20 px-2 py-0.5 rounded-full border border-fuchsia-500/30 uppercase tracking-wider">
                    {plan.badge}
                  </span>
                ) : (
                  <span className="text-[10px] text-neutral-500 uppercase tracking-wider">
                    {plan.category === 'event' ? 'Event Pass' : 'Subscription'}
                  </span>
                )}

                <div>
                  <h3 className="text-base font-bold text-white">{plan.name}</h3>
                  <p className="text-[11px] text-neutral-400 mt-0.5">{plan.tagline}</p>
                </div>

                <div className="pt-1">
                  <span className="text-2xl font-black text-white font-mono">{plan.price}</span>
                  <span className="text-[11px] text-neutral-400 ml-1">{plan.period}</span>
                </div>

                {/* Features */}
                <div className="space-y-1.5 pt-3 border-t border-neutral-800 text-[11px]">
                  {plan.features.slice(0, 4).map((f, i) => (
                    <div key={i} className="flex items-start gap-1.5 text-neutral-300">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-800/80">
                <button
                  onClick={onOpenSubscriptionModal}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                    plan.highlight
                      ? 'bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 text-white shadow-lg'
                      : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white'
                  }`}
                >
                  Select Plan
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-neutral-500 pt-2">
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-neutral-400" />
            <span>Encrypted Stripe Checkout ({PLATFORM_COMPLIANCE.stripeRecipientEmail})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Instant Sandbox Test Pass available for preview testing</span>
          </div>
        </div>
      </section>

      {/* 5. GLOBAL MUSIC LICENSING & STREAMING GUIDANCE */}
      <section className="p-8 rounded-3xl bg-neutral-900 border border-neutral-800 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold">
              <Globe className="w-4 h-4" />
              <span>GLOBAL MUSIC COMPLIANCE</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white font-display">
              Public Performance &amp; Live Streaming Guidelines
            </h2>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Legal requirements, designated PRO societies, and streaming policies across operating countries.
            </p>
          </div>

          {onOpenLicensingGuide && (
            <button
              onClick={onOpenLicensingGuide}
              className="py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-cyan-300 font-bold text-xs flex items-center gap-2 transition shrink-0 cursor-pointer"
            >
              <Globe className="w-4 h-4" />
              Open Country Guide
            </button>
          )}
        </div>

        {/* Country & Streaming Quick Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <span>🇺🇸</span>
              <span>United States</span>
            </div>
            <p className="text-[11px] text-neutral-400">ASCAP · BMI · SESAC · GMR blanket venue licenses</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <span>🇨🇦</span>
              <span>Canada</span>
            </div>
            <p className="text-[11px] text-neutral-400">Entandem (SOCAN Tariff 19 &amp; Re:Sound 5.B)</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <span>🇬🇧</span>
              <span>United Kingdom</span>
            </div>
            <p className="text-[11px] text-neutral-400">TheMusicLicence (PPL PRS) &amp; ProDub DJ</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <span>🇦🇺</span>
              <span>Australia &amp; NZ</span>
            </div>
            <p className="text-[11px] text-neutral-400">OneMusic AU/NZ (APRA AMCOS &amp; PPCA)</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white">
              <span>🇪🇺</span>
              <span>European Union</span>
            </div>
            <p className="text-[11px] text-neutral-400">GEMA · SACEM · SGAE · SIAE local national tariffs</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-cyan-300">
              <span>📱</span>
              <span>Live Streaming</span>
            </div>
            <p className="text-[11px] text-neutral-400">TikTok Live · YouTube Content ID · Twitch DJ</p>
          </div>
        </div>
      </section>

      {/* 6. BIG STAGE & SOCIAL COMMUNITY LAUNCHERS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                Full-screen lyrics screen with live venue specials, QR check-in &amp; trivia countdown
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-neutral-500 group-hover:text-white group-hover:translate-x-1 transition shrink-0" />
        </div>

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
                Performer &amp; Host Social Hub
              </h3>
              <p className="text-xs text-neutral-400">
                Follow favorite local singers, shout out stellar performances &amp; share set clips
              </p>
            </div>
          </div>
          <ArrowRight className="w-5 h-5 text-neutral-500 group-hover:text-white group-hover:translate-x-1 transition shrink-0" />
        </div>
      </section>

      {/* 7. COMPLIANCE & LEGAL FOOTER */}
      <footer className="pt-8 border-t border-neutral-900 space-y-4 text-xs text-neutral-500">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div>
            <p className="text-neutral-400 font-semibold">
              Published by Rhythm Logic Publishing · Official Home:{' '}
              <a
                href={PLATFORM_COMPLIANCE.homeWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="text-fuchsia-400 hover:underline"
              >
                {PLATFORM_COMPLIANCE.homeWebsite}
              </a>
            </p>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Contact &amp; Licensing Support:{' '}
              <a
                href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}`}
                className="text-neutral-400 hover:text-white underline"
              >
                {PLATFORM_COMPLIANCE.contactEmail}
              </a>{' '}
              · Stripe Payee: {PLATFORM_COMPLIANCE.stripeRecipientEmail}
            </p>
          </div>

          {/* Legal Modal Links */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <button
              onClick={() => onOpenComplianceModal?.('terms')}
              className="hover:text-neutral-300 transition cursor-pointer"
            >
              Terms of Service
            </button>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => onOpenComplianceModal?.('privacy')}
              className="hover:text-neutral-300 transition cursor-pointer"
            >
              Privacy Policy (GDPR/CCPA)
            </button>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => onOpenComplianceModal?.('music_disclaimer')}
              className="hover:text-neutral-300 transition cursor-pointer"
            >
              Music Rights Disclaimer
            </button>
            <span aria-hidden="true">·</span>
            <button
              onClick={onOpenLicensingGuide}
              className="text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
            >
              Licensing Guide
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
