import React, { useState } from 'react';
import { ClientConsoleView, User, Venue, HostSubscriptionStatus } from '../types';
import { Tv, Smartphone, ShieldCheck, LogIn, LogOut, Radio, Volume2, VolumeX, Building2, Bot, CreditCard, Globe, ExternalLink, Gift, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { soundEngine } from '../utils/audio';
import { CrowdPilotLogo } from './CrowdPilotLogo';

interface NavbarProps {
  currentView: ClientConsoleView;
  onChangeView: (view: ClientConsoleView) => void;
  isConnected: boolean;
  currentUser: User | null;
  activeVenue?: Venue;
  currentSubscription?: HostSubscriptionStatus;
  isHostSidebarVisible?: boolean;
  onToggleHostSidebar?: () => void;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  onOpenVenueManager?: () => void;
  onOpenAiExpert?: () => void;
  onOpenSubscriptionModal?: () => void;
  onOpenLicensingGuide?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onChangeView,
  isConnected,
  currentUser,
  activeVenue,
  currentSubscription,
  isHostSidebarVisible,
  onToggleHostSidebar,
  onOpenAuthModal,
  onLogout,
  onOpenVenueManager,
  onOpenAiExpert,
  onOpenSubscriptionModal,
  onOpenLicensingGuide,
}) => {
  const [isMuted, setIsMuted] = React.useState(soundEngine.getMuted());

  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundEngine.setMuted(next);
  };

  return (
    <header className="sticky top-0 z-40 bg-neutral-950/80 backdrop-blur-md border-b border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* CrowdPilot Brand Logo */}
        <div
          onClick={() => onChangeView('landing')}
          className="flex items-center gap-3 shrink-0 cursor-pointer group"
          title="CrowdPilot - Return to Landing Page"
        >
          <CrowdPilotLogo size="sm" showText={true} />
        </div>

        {/* Multi-Console View Switcher */}
        <div className="flex items-center bg-neutral-900 border border-neutral-800 rounded-2xl p-1 overflow-x-auto max-w-full">
          <button
            onClick={() => onChangeView('landing')}
            className={`py-1.5 px-2 sm:px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
              currentView === 'landing'
                ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <span>🏠</span>
            <span className="hidden lg:inline">Home</span>
          </button>

          <button
            onClick={() => onChangeView('host')}
            className={`py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              currentView === 'host'
                ? 'bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span className="hidden md:inline">DJ Host</span> Deck
          </button>

          <div className="flex items-center">
            <button
              onClick={() => onChangeView('stage')}
              className={`py-1.5 px-2.5 sm:px-3 rounded-l-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                currentView === 'stage'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Big Screen</span> Stage
            </button>
            <button
              onClick={() => {
                window.open(
                  `${window.location.origin}?view=stage&popout=true`,
                  'CrowdPilotStagePopout',
                  'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
                );
              }}
              className="py-1.5 px-1.5 rounded-r-xl bg-neutral-800 hover:bg-neutral-700 text-amber-300 hover:text-white border-l border-neutral-700 transition cursor-pointer text-xs font-bold flex items-center gap-1"
              title="Pop out Stage Screen into a separate window for secondary monitor or projector output"
            >
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>

          <button
            onClick={() => onChangeView('guest')}
            className={`py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              currentView === 'guest'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Guest</span> Mobile
          </button>

          <button
            onClick={() => onChangeView('social')}
            className={`py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              currentView === 'social'
                ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <span>💬</span>
            <span className="hidden md:inline">Social</span> Hub
          </button>
        </div>

        {/* Global Sidebar Toggle Button (Only on host view) */}
        {currentView === 'host' && onToggleHostSidebar && (
          <button
            onClick={onToggleHostSidebar}
            className={`py-1.5 px-3 rounded-2xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer shadow-md border ${
              isHostSidebarVisible
                ? 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:text-white hover:bg-neutral-800'
                : 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 text-white border-fuchsia-400 shadow-fuchsia-600/30 ring-2 ring-fuchsia-400/50 animate-pulse'
            }`}
            title={isHostSidebarVisible ? 'Hide Sidebar Menu (Reclaim Full Screen)' : 'Show Sidebar Menu'}
          >
            {isHostSidebarVisible ? <PanelLeftClose className="w-4 h-4 text-cyan-400" /> : <PanelLeftOpen className="w-4 h-4 text-white" />}
            <span className="hidden sm:inline">
              {isHostSidebarVisible ? 'Hide Menu' : 'Show Menu'}
            </span>
          </button>
        )}

        {/* Right Status & Account Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* AI System Expert Launcher */}
          {onOpenAiExpert && (
            <button
              onClick={onOpenAiExpert}
              className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white text-xs font-bold shadow-md shadow-purple-500/20 flex items-center gap-1.5 transition-all animate-pulse"
              title="Open CrowdPilot AI System Expert & Operations Copilot"
            >
              <Bot className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">AI Expert</span>
            </button>
          )}

          {/* Venue Switcher Button */}
          {onOpenVenueManager && (
            <button
              onClick={onOpenVenueManager}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition"
              title="Manage Venues, Songs, Singers & Promotions"
            >
              <Building2 className="w-3.5 h-3.5 text-violet-400" />
              <span className="hidden md:inline font-bold text-white max-w-[130px] truncate">
                {activeVenue ? activeVenue.name : 'Venues'}
              </span>
              {activeVenue?.code && (
                <span className="px-1.5 py-0.2 bg-violet-900/60 text-violet-300 rounded font-mono text-[10px]">
                  {activeVenue.code}
                </span>
              )}
            </button>
          )}

          {/* Host Passes / Subscription Button */}
          {onOpenSubscriptionModal && (
            <button
              onClick={onOpenSubscriptionModal}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                currentSubscription?.active
                  ? 'bg-fuchsia-950/40 border-fuchsia-500/50 text-fuchsia-300 hover:bg-fuchsia-900/50'
                  : 'bg-neutral-900 hover:bg-neutral-800 border-neutral-700 text-amber-300'
              }`}
              title="Host Passes & Subscriptions (Stripe)"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">
                {currentSubscription?.active ? currentSubscription.tierName.split(' ')[0] : 'Host Pass'}
              </span>
            </button>
          )}

          {/* Referral Program Quick Button */}
          {onOpenSubscriptionModal && (
            <button
              onClick={onOpenSubscriptionModal}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-600/40 text-emerald-300 text-xs font-semibold hidden lg:flex items-center gap-1.5 transition cursor-pointer"
              title="Refer a Host & Earn 1 Free Month"
            >
              <Gift className="w-3.5 h-3.5 text-emerald-400" />
              <span>Refer &amp; Earn Free Month</span>
            </button>
          )}

          {/* Licensing Guide Button */}
          {onOpenLicensingGuide && (
            <button
              onClick={onOpenLicensingGuide}
              className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-cyan-300 text-xs font-semibold hidden md:flex items-center gap-1.5 transition cursor-pointer"
              title="Music Public Performance & Streaming Licensing Guide"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden xl:inline">Licensing</span>
            </button>
          )}

          {/* Audio toggle button */}
          <button
            onClick={toggleSound}
            className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white transition"
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* WebSocket Sync Status */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
              isConnected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-400 animate-pulse'
            }`}
            title={isConnected ? 'Real-Time WebSockets Connected' : 'Reconnecting to Server...'}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span>{isConnected ? 'Live Synced' : 'Connecting'}</span>
          </div>

          {/* User Account / Auth */}
          {currentUser ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenSubscriptionModal}
                className="hidden lg:flex flex-col text-right hover:opacity-85 transition cursor-pointer text-left"
                title="Open Account & Subscription"
              >
                <span className="text-xs font-bold text-white leading-tight flex items-center gap-1 justify-end">
                  <span>{currentUser.username}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                </span>
                <span className="text-[10px] text-fuchsia-400 capitalize flex items-center gap-0.5 justify-end">
                  <ShieldCheck className="w-2.5 h-2.5" /> {currentUser.role} Account
                </span>
              </button>
              <button
                onClick={onLogout}
                className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-red-400 transition"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="py-1.5 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <LogIn className="w-3.5 h-3.5 text-fuchsia-400" />
              <span>Sign In / Up</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
