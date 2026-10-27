import React from 'react';
import { ClientConsoleView, User } from '../types';
import { Tv, Smartphone, ShieldCheck, LogIn, LogOut, Radio, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../utils/audio';
import { CrowdPilotLogo } from './CrowdPilotLogo';

interface NavbarProps {
  currentView: ClientConsoleView;
  onChangeView: (view: ClientConsoleView) => void;
  isConnected: boolean;
  currentUser: User | null;
  onOpenAuthModal: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onChangeView,
  isConnected,
  currentUser,
  onOpenAuthModal,
  onLogout,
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

          <button
            onClick={() => onChangeView('stage')}
            className={`py-1.5 px-2.5 sm:px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              currentView === 'stage'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Big Screen</span> Stage
          </button>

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

        {/* Right Status & Account Controls */}
        <div className="flex items-center gap-2.5 shrink-0">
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
              <div className="hidden lg:flex flex-col text-right">
                <span className="text-xs font-bold text-white leading-tight">{currentUser.username}</span>
                <span className="text-[10px] text-fuchsia-400 capitalize flex items-center gap-0.5 justify-end">
                  <ShieldCheck className="w-2.5 h-2.5" /> {currentUser.role}
                </span>
              </div>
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
