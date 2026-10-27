import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { soundEngine } from '../utils/audio';
import { socketClient } from '../services/socket';

interface SoundboardDrawerProps {
  className?: string;
  isHost?: boolean;
}

interface SoundPad {
  id: 'airhorn' | 'scratch' | 'cheer' | 'buzzer' | 'ding' | 'drumroll' | 'fanfare' | 'clock';
  label: string;
  icon: string;
  color: string;
  description: string;
}

const SOUND_PADS: SoundPad[] = [
  { id: 'airhorn', label: 'Air Horn', icon: '🎺', color: 'from-amber-500 to-orange-600', description: 'DJ Reggaeton Drop' },
  { id: 'scratch', label: 'Scratch', icon: '💿', color: 'from-fuchsia-600 to-pink-600', description: 'Vinyl Rewind' },
  { id: 'cheer', label: 'Crowd Roar', icon: '👏', color: 'from-emerald-500 to-teal-600', description: 'Applause Swell' },
  { id: 'drumroll', label: 'Drumroll', icon: '🥁', color: 'from-purple-600 to-indigo-600', description: 'Suspense Build' },
  { id: 'ding', label: 'Correct Ding', icon: '✨', color: 'from-cyan-500 to-blue-600', description: 'Trivia Point' },
  { id: 'buzzer', label: 'Wrong Buzz', icon: '❌', color: 'from-red-600 to-rose-700', description: 'Game Buzzer' },
  { id: 'fanfare', label: 'Fanfare', icon: '🏆', color: 'from-yellow-400 to-amber-600', description: 'Winner Anthem' },
  { id: 'clock', label: 'Urgent Tick', icon: '⏱️', color: 'from-violet-600 to-purple-800', description: 'Countdown Beat' },
];

export const SoundboardDrawer: React.FC<SoundboardDrawerProps> = ({ className = '', isHost = false }) => {
  const [isMuted, setIsMuted] = useState(soundEngine.getMuted());
  const [activePad, setActivePad] = useState<string | null>(null);

  const handleTrigger = (padId: SoundPad['id']) => {
    setActivePad(padId);
    soundEngine.play(padId);

    // Broadcast to room if connected
    socketClient.send({
      type: 'TRIGGER_SOUND',
      payload: { sound: padId },
    });

    setTimeout(() => {
      setActivePad(null);
    }, 400);
  };

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    soundEngine.setMuted(nextMute);
  };

  return (
    <div className={`bg-neutral-900/90 border border-neutral-800 rounded-2xl p-4 backdrop-blur-md shadow-xl ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-fuchsia-500 animate-pulse" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-300 font-display">
            Live DJ Sound FX Deck {isHost && <span className="text-fuchsia-400">(Broadcast Synced)</span>}
          </h3>
        </div>
        <button
          onClick={toggleMute}
          className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 transition ${
            isMuted
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:text-white'
          }`}
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline text-[11px]">{isMuted ? 'Muted' : 'Sound On'}</span>
        </button>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 gap-2">
        {SOUND_PADS.map((pad) => {
          const isActive = activePad === pad.id;
          return (
            <button
              key={pad.id}
              onClick={() => handleTrigger(pad.id)}
              className={`relative overflow-hidden group flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border transition-all transform active:scale-95 ${
                isActive
                  ? 'border-white bg-white/20 scale-105 shadow-lg shadow-fuchsia-500/40 ring-2 ring-fuchsia-400'
                  : 'border-neutral-800 bg-neutral-950/70 hover:border-neutral-700 hover:bg-neutral-800/80'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-br ${pad.color} flex items-center justify-center text-lg mb-1 shadow-md group-hover:scale-110 transition`}
              >
                {pad.icon}
              </div>
              <span className="text-[11px] font-semibold text-neutral-200 truncate w-full text-center">
                {pad.label}
              </span>
              <span className="text-[9px] text-neutral-500 truncate w-full text-center hidden md:block">
                {pad.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
