import React, { useState, useEffect } from 'react';
import {
  RoomState,
  SongRequest,
  SongStatus,
  User,
  CatalogSong,
} from '../types';
import {
  Mic2,
  Tv,
  Play,
  Pause,
  Square,
  SkipForward,
  Volume2,
  VolumeX,
  Radio,
  Sparkles,
  ExternalLink,
  Flame,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Disc3,
  Sliders,
  Maximize2,
  HelpCircle,
} from 'lucide-react';
import { soundEngine } from '../utils/audio';
import { HostQuickSearchToolbar } from './HostQuickSearchToolbar';

export interface JustKaraokeOperationsScreenProps {
  roomState: RoomState;
  currentUser: User | null;
  onUpdateSongStatus: (songId: string, status: SongStatus) => void;
  onRemoveSong: (songId: string) => void;
  onUpvoteSong: (songId: string) => void;
  onSubmitSong: (song: {
    singerName: string;
    songTitle: string;
    artist?: string;
    genre?: string;
    era?: string;
    lyricsHook?: string;
    keyShift?: number;
    notes?: string;
  }) => void;
  onSetMicTalkover?: (active: boolean) => void;
  onSetMode: (mode: any) => void;
  onSwitchTab?: (tabId: string) => void;
}

export const JustKaraokeOperationsScreen: React.FC<JustKaraokeOperationsScreenProps> = ({
  roomState,
  currentUser,
  onUpdateSongStatus,
  onRemoveSong,
  onUpvoteSong,
  onSubmitSong,
  onSetMicTalkover,
  onSetMode,
  onSwitchTab,
}) => {
  const { currentSong, songQueue, activeMode, roomCode, triviaState } = roomState;

  // Deck Audio & Fader State
  const [deckAVolume, setDeckAVolume] = useState<number>(90);
  const [deckBVolume, setDeckBVolume] = useState<number>(75);
  const [crossfader, setCrossfader] = useState<number>(0); // -100 (Deck A) to 100 (Deck B)
  const [keyShift, setKeyShift] = useState<number>(currentSong?.keyShift || 0);
  const [isMicTalkoverActive, setIsMicTalkoverActive] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(currentSong?.status === 'playing');
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [quickAddSingerName, setQuickAddSingerName] = useState<string>('');
  const [quickAddSongTitle, setQuickAddSongTitle] = useState<string>('');
  const [isAddingSinger, setIsAddingSinger] = useState<boolean>(false);

  // Sync isPlaying with currentSong
  useEffect(() => {
    setIsPlaying(currentSong?.status === 'playing');
    if (currentSong?.keyShift !== undefined) {
      setKeyShift(currentSong.keyShift);
    }
  }, [currentSong?.id, currentSong?.status, currentSong?.keyShift]);

  // Track playback timer
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isPlaying) {
      interval = setInterval(() => {
        setCurrentTimeSec((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying]);

  const handleKeyShift = (delta: number) => {
    const nextKey = Math.max(-6, Math.min(6, keyShift + delta));
    setKeyShift(nextKey);
    soundEngine.play('ding');
  };

  const handleToggleMicTalkover = () => {
    const next = !isMicTalkoverActive;
    setIsMicTalkoverActive(next);
    if (onSetMicTalkover) {
      onSetMicTalkover(next);
    }
    soundEngine.play('scratch');
  };

  const handlePlayPause = () => {
    if (!currentSong) {
      // If no current song, promote next pending singer
      handleNextSinger();
      return;
    }

    if (currentSong.status === 'playing') {
      onUpdateSongStatus(currentSong.id, 'paused');
      setIsPlaying(false);
    } else {
      onUpdateSongStatus(currentSong.id, 'playing');
      setIsPlaying(true);
    }
  };

  const handleStopCurrentSong = () => {
    if (currentSong) {
      onUpdateSongStatus(currentSong.id, 'completed');
      setCurrentTimeSec(0);
      setIsPlaying(false);
      soundEngine.play('applause');
    }
  };

  const handleNextSinger = () => {
    const nextPending = songQueue.find((s) => s.status === 'pending');
    if (nextPending) {
      if (currentSong) {
        onUpdateSongStatus(currentSong.id, 'completed');
      }
      onUpdateSongStatus(nextPending.id, 'calling_singer');
      setCurrentTimeSec(0);
      soundEngine.play('ding');
    }
  };

  const handleQuickAddPerformer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddSingerName.trim() || !quickAddSongTitle.trim()) return;

    onSubmitSong({
      singerName: quickAddSingerName.trim(),
      songTitle: quickAddSongTitle.trim(),
      genre: 'Karaoke Request',
      era: '2000s',
      notes: 'Host Direct Addition',
    });

    setQuickAddSingerName('');
    setQuickAddSongTitle('');
    setIsAddingSinger(false);
    soundEngine.play('ding');
  };

  const handlePopoutStage = () => {
    window.open(
      `${window.location.origin}?view=stage&popout=true`,
      'CrowdPilotStagePopout',
      'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no,resizable=yes'
    );
  };

  // Sound FX pads
  const triggerSfx = (sound: string) => {
    soundEngine.play(sound as any);
  };

  return (
    <div className="w-full space-y-4">
      {/* 1. DEDICATED QUICK SEARCH INPUT BAR (TOP OF OPERATIONS CONSOLE) */}
      <div className="w-full">
        <HostQuickSearchToolbar
          onQueueSong={(song) => {
            onSubmitSong(song);
            soundEngine.play('ding');
          }}
          onAuditionTrack={(title, artist) => {
            soundEngine.play('ding');
            if (onSwitchTab) onSwitchTab('audition');
          }}
        />
      </div>

      {/* 2. MAIN OPERATIONS SPLIT SCREEN (JUSTKARAOKE 2-PANEL LAYOUT) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* ========================================================= */}
        {/* LEFT COLUMN (7 COLS): ROTATION QUEUE & CURRENT PERFORMER */}
        {/* ========================================================= */}
        <div className="xl:col-span-7 space-y-4">
          {/* NOW PERFORMING / LIVE SINGER CARD */}
          <div className="bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-950 border-2 border-fuchsia-500/50 rounded-2xl p-4 sm:p-5 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-48 h-48 bg-fuchsia-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${
                  isPlaying ? 'bg-red-500 animate-ping' : 'bg-amber-400'
                }`} />
                <span className="font-mono text-xs uppercase font-extrabold tracking-wider text-fuchsia-300">
                  {isPlaying ? '🔴 LIVE ON CENTER STAGE' : currentSong ? '⏸ PERFORMER PAUSED / STANDBY' : '⚡ READY FOR SINGER'}
                </span>
              </div>

              {/* MIC TALKOVER DUCKING BUTTON */}
              <button
                type="button"
                onClick={handleToggleMicTalkover}
                className={`py-1.5 px-3 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer border shadow-md ${
                  isMicTalkoverActive
                    ? 'bg-amber-500 text-neutral-950 border-amber-400 animate-pulse'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700'
                }`}
                title="Duck background music and filler by 80% for host mic speech"
              >
                {isMicTalkoverActive ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isMicTalkoverActive ? '🎙️ Mic Active (-80% Ducked)' : '🎙️ Mic Talkover'}</span>
              </button>
            </div>

            {/* SINGER & SONG INFO */}
            {currentSong ? (
              <div className="py-4 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight flex items-center gap-2">
                      <span>{currentSong.songTitle}</span>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-fuchsia-950 border border-fuchsia-500/40 text-fuchsia-300">
                        {currentSong.era || 'Karaoke'}
                      </span>
                    </h2>
                    <p className="text-sm text-neutral-300 font-bold">
                      Original artist: <strong className="text-white">{currentSong.artist || 'Unknown'}</strong>
                    </p>
                  </div>

                  <div className="bg-neutral-950/80 px-4 py-2 rounded-xl border border-neutral-800 text-right">
                    <span className="block text-[10px] uppercase font-bold text-neutral-400 tracking-wider">Performer</span>
                    <span className="text-lg font-black text-amber-300 font-display">{currentSong.singerName}</span>
                  </div>
                </div>

                {currentSong.lyricsHook && (
                  <p className="text-xs text-neutral-400 italic line-clamp-1 bg-neutral-950/40 p-2 rounded-lg border border-neutral-900">
                    Hook: "{currentSong.lyricsHook}"
                  </p>
                )}
              </div>
            ) : (
              <div className="py-8 text-center space-y-3">
                <Disc3 className="w-12 h-12 text-neutral-700 mx-auto animate-spin-slow" />
                <h3 className="text-base font-bold text-neutral-300">No Singer Currently on Stage</h3>
                <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                  Select a song from the queue below or use the Quick Search bar at the top to load a track immediately.
                </p>
                {songQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleNextSinger}
                    className="py-2 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white font-bold text-xs uppercase shadow-lg shadow-fuchsia-600/30 hover:scale-105 transition cursor-pointer"
                  >
                    🎤 Call Next Singer ({songQueue[0]?.singerName})
                  </button>
                )}
              </div>
            )}

            {/* KEY CHANGE & TRANSPORT BAR (JUSTKARAOKE STYLE) */}
            <div className="bg-neutral-950/90 rounded-xl p-3 border border-neutral-800 flex flex-wrap items-center justify-between gap-3">
              {/* PITCH / KEY SHIFT CONTROLS */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider pr-1">Key:</span>
                <button
                  type="button"
                  onClick={() => handleKeyShift(-1)}
                  className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-black text-sm border border-neutral-700 transition cursor-pointer flex items-center justify-center"
                  title="Shift pitch down 1 semitone (♭)"
                >
                  ♭
                </button>
                <span className="font-mono text-xs font-black px-2.5 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-cyan-300 min-w-[50px] text-center">
                  {keyShift > 0 ? `+${keyShift}` : keyShift === 0 ? 'Normal' : keyShift}
                </span>
                <button
                  type="button"
                  onClick={() => handleKeyShift(1)}
                  className="w-8 h-8 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-black text-sm border border-neutral-700 transition cursor-pointer flex items-center justify-center"
                  title="Shift pitch up 1 semitone (♯)"
                >
                  ♯
                </button>
                {keyShift !== 0 && (
                  <button
                    type="button"
                    onClick={() => setKeyShift(0)}
                    className="text-[10px] text-neutral-400 hover:text-white underline pl-1 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* TRANSPORT BUTTONS (PLAY, PAUSE, STOP, NEXT) */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePlayPause}
                  className={`py-2 px-4 rounded-xl font-black text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md ${
                    isPlaying
                      ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950 shadow-amber-500/20'
                      : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-600/30'
                  }`}
                  title={isPlaying ? 'Pause live performance' : 'Play live performance'}
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                  <span>{isPlaying ? 'PAUSE' : 'PLAY'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleStopCurrentSong}
                  disabled={!currentSong}
                  className="py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-neutral-300 hover:text-white font-bold text-xs border border-neutral-700 flex items-center gap-1 transition cursor-pointer"
                  title="Stop and complete current song"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>STOP</span>
                </button>

                <button
                  type="button"
                  onClick={handleNextSinger}
                  disabled={songQueue.length === 0}
                  className="py-2 px-3.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 disabled:opacity-40 text-white font-black text-xs flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-fuchsia-600/30"
                  title="Call and start next singer in rotation"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>NEXT SINGER &rarr;</span>
                </button>
              </div>
            </div>
          </div>

          {/* SINGER ROTATION QUEUE (FAST OPERATION TABLE) */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl shadow-xl overflow-hidden">
            {/* QUEUE HEADER */}
            <div className="p-3.5 bg-neutral-950 border-b border-neutral-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Mic2 className="w-4 h-4 text-cyan-400" />
                <h3 className="font-extrabold text-sm text-white font-display">
                  SINGER ROTATION QUEUE ({songQueue.length})
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingSinger((prev) => !prev)}
                  className="py-1 px-2.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 font-bold text-xs flex items-center gap-1 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Performer</span>
                </button>
              </div>
            </div>

            {/* QUICK ADD SINGER DRAWER */}
            {isAddingSinger && (
              <form onSubmit={handleQuickAddPerformer} className="p-3 bg-neutral-950/80 border-b border-neutral-800 flex flex-wrap items-center gap-2 animate-fadeIn">
                <input
                  type="text"
                  value={quickAddSingerName}
                  onChange={(e) => setQuickAddSingerName(e.target.value)}
                  placeholder="Singer Name..."
                  className="flex-1 min-w-[140px] bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-cyan-500"
                />
                <input
                  type="text"
                  value={quickAddSongTitle}
                  onChange={(e) => setQuickAddSongTitle(e.target.value)}
                  placeholder="Song Title / Artist..."
                  className="flex-1 min-w-[180px] bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-bold text-xs shadow transition cursor-pointer"
                >
                  Add to Queue
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingSinger(false)}
                  className="text-neutral-400 hover:text-white p-1 text-xs"
                >
                  Cancel
                </button>
              </form>
            )}

            {/* QUEUE ROWS */}
            <div className="divide-y divide-neutral-800/80 max-h-[380px] overflow-y-auto">
              {songQueue.length === 0 ? (
                <div className="p-8 text-center space-y-2 text-neutral-400">
                  <p className="text-sm font-bold text-neutral-300">No Singers in Rotation Queue</p>
                  <p className="text-xs text-neutral-500">
                    Use the Quick Search bar at the top or click "+ Add Performer" to add singers.
                  </p>
                </div>
              ) : (
                songQueue.map((song, index) => {
                  const isCalling = song.status === 'calling_singer';
                  const isReady = song.status === 'ready';
                  const isPaused = song.status === 'paused';

                  return (
                    <div
                      key={song.id}
                      className={`p-3 flex items-center justify-between gap-3 hover:bg-neutral-850 transition ${
                        isCalling
                          ? 'bg-amber-500/10 border-l-4 border-amber-400'
                          : isReady
                          ? 'bg-emerald-500/10 border-l-4 border-emerald-400'
                          : isPaused
                          ? 'bg-neutral-950/60 opacity-60'
                          : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* ROTATION NUMBER */}
                        <span className="font-mono text-xs font-black text-neutral-400 w-6 text-center shrink-0">
                          #{index + 1}
                        </span>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-black text-sm text-white truncate">
                              {song.singerName}
                            </span>
                            <span className="text-xs text-neutral-400 truncate">
                              — {song.songTitle}
                            </span>

                            {/* STATUS BADGE */}
                            {isCalling ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse">
                                📢 CALLING SINGER
                              </span>
                            ) : isReady ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                                ✓ READY
                              </span>
                            ) : isPaused ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400 border border-neutral-700">
                                ⏸ PAUSED (10m Limit)
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400">
                                Pending
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* ACTIONS */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateSongStatus(song.id, 'playing')}
                          className="py-1 px-2.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-200 border border-emerald-500/40 text-xs font-bold transition cursor-pointer"
                          title="Promote directly to stage"
                        >
                          Play Now
                        </button>

                        <button
                          type="button"
                          onClick={() => onUpdateSongStatus(song.id, isPaused ? 'pending' : 'paused')}
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition cursor-pointer"
                          title={isPaused ? 'Resume from pause' : 'Pause singer (moves to bottom with 10m expiry)'}
                        >
                          <Pause className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveSong(song.id)}
                          className="p-1.5 rounded-lg bg-neutral-800 hover:bg-rose-900 text-neutral-400 hover:text-rose-200 transition cursor-pointer"
                          title="Remove from queue"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT COLUMN (5 COLS): WHAT THE BIG SCREEN IS DOING + DECKS */}
        {/* ========================================================= */}
        <div className="xl:col-span-5 space-y-4">
          {/* LIVE BIG SCREEN MONITOR ("WHAT THE BIG SCREEN IS DOING") */}
          <div className="bg-neutral-900 border-2 border-cyan-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            {/* MONITOR HEADER */}
            <div className="p-3 bg-neutral-950 border-b border-neutral-800 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <Tv className="w-4 h-4 text-cyan-400" />
                <span className="font-extrabold text-white uppercase tracking-wide">
                  Live Stage Monitor
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-900 text-neutral-400 border border-neutral-800">
                  Room #{roomCode}
                </span>
              </div>

              {/* POPOUT BUTTON FOR EXTERNAL PROJECTOR/TV */}
              <button
                type="button"
                onClick={handlePopoutStage}
                className="py-1 px-2 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/40 text-cyan-300 border border-cyan-500/40 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                title="Pop out audience display onto secondary monitor or projector"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Popout Stage</span>
              </button>
            </div>

            {/* SCREEN VIEWPORT SIMULATION (HIGH FIDELITY STAGE PREVIEW) */}
            <div className="aspect-video bg-neutral-950 p-4 sm:p-5 flex flex-col items-center justify-center text-center relative overflow-hidden select-none border-b border-neutral-800">
              {/* Radial backdrop */}
              <div className="absolute inset-0 bg-radial from-fuchsia-950/30 via-transparent to-neutral-950 pointer-events-none" />

              {currentSong ? (
                /* LIVE PERFORMER ON BIG SCREEN */
                <div className="relative z-10 space-y-2 animate-fadeIn max-w-full">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-500/40 text-fuchsia-300 text-[10px] font-black uppercase tracking-widest animate-pulse">
                    <Mic2 className="w-3 h-3" />
                    <span>ON CENTER STAGE</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-black text-white font-display tracking-tight truncate max-w-xs sm:max-w-md mx-auto">
                    {currentSong.songTitle}
                  </h3>
                  <p className="text-xs sm:text-sm font-bold text-neutral-300 truncate">
                    {currentSong.artist}
                  </p>

                  <div className="pt-2">
                    <span className="px-3 py-1 rounded-xl bg-neutral-900/90 border border-neutral-700 text-amber-300 font-extrabold text-xs shadow-inner">
                      🎤 Performer: {currentSong.singerName}
                    </span>
                  </div>

                  {/* Faux waveform / lyrics bar */}
                  <div className="pt-3 flex items-center justify-center gap-1">
                    {[16, 24, 38, 52, 28, 44, 60, 32, 20, 48, 36, 18].map((h, i) => (
                      <span
                        key={i}
                        className="w-1 bg-gradient-to-t from-fuchsia-500 to-amber-400 rounded-full transition-all duration-300"
                        style={{ height: `${isPlaying ? h : 4}px` }}
                      />
                    ))}
                  </div>
                </div>
              ) : triviaState?.status === 'question_active' ? (
                /* TRIVIA ON BIG SCREEN */
                <div className="relative z-10 space-y-2 animate-fadeIn max-w-full">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-black uppercase tracking-wider">
                    🎯 LIVE TRIVIA QUESTION
                  </span>
                  <h4 className="text-sm font-bold text-white max-w-xs mx-auto line-clamp-2">
                    {triviaState.currentQuestion?.question}
                  </h4>
                </div>
              ) : (
                /* STANDBY / AMBIENT FILLER VISUALIZER */
                <div className="relative z-10 space-y-2 text-center text-neutral-400 animate-fadeIn">
                  <Radio className="w-8 h-8 text-fuchsia-400 mx-auto animate-pulse" />
                  <h4 className="text-sm font-extrabold text-white uppercase tracking-wider">
                    CrowdPilot Big Screen Standby
                  </h4>
                  <p className="text-[11px] text-neutral-400">
                    Ambient filler playing • Next singer cues automatically
                  </p>
                  <span className="inline-block text-[10px] font-mono text-cyan-400 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-800">
                    Join on mobile at Room #{roomCode}
                  </span>
                </div>
              )}
            </div>

            {/* SCREEN FOOTER STATUS */}
            <div className="px-3 py-2 bg-neutral-950 text-[10px] font-mono text-neutral-400 flex items-center justify-between">
              <span>● 1080p 60Hz Projection Output</span>
              <span className="text-cyan-400">No dead air active</span>
            </div>
          </div>

          {/* DUAL DECK DJ MIXER & CROSSFADER */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
              <span className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                <span>Dual Deck Mixer &amp; Faders</span>
              </span>
              <span className="text-[10px] font-mono text-neutral-500">Sidechain Ducking Active</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* DECK A: KARAOKE */}
              <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-fuchsia-400">DECK A (Karaoke)</span>
                  <span className="font-mono text-[11px] text-neutral-400">{deckAVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={deckAVolume}
                  onChange={(e) => setDeckAVolume(Number(e.target.value))}
                  className="w-full accent-fuchsia-500 cursor-pointer"
                />
                <span className="text-[10px] text-neutral-400 truncate block">
                  {currentSong ? currentSong.songTitle : 'Idle (Waiting)'}
                </span>
              </div>

              {/* DECK B: AMBIENT FILLER */}
              <div className="bg-neutral-950 p-3 rounded-xl border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-cyan-400">DECK B (Filler)</span>
                  <span className="font-mono text-[11px] text-neutral-400">{deckBVolume}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={deckBVolume}
                  onChange={(e) => setDeckBVolume(Number(e.target.value))}
                  className="w-full accent-cyan-500 cursor-pointer"
                />
                <span className="text-[10px] text-neutral-400 truncate block">
                  Autopilot Anti-Dead-Air
                </span>
              </div>
            </div>

            {/* CROSSFADER SLIDER */}
            <div className="space-y-1 bg-neutral-950 p-3 rounded-xl border border-neutral-800">
              <div className="flex items-center justify-between text-[11px] font-bold text-neutral-400">
                <span>◀ Deck A</span>
                <span className="font-mono text-cyan-300">Crossfader</span>
                <span>Deck B ▶</span>
              </div>
              <input
                type="range"
                min="-100"
                max="100"
                value={crossfader}
                onChange={(e) => setCrossfader(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          {/* INSTANT SOUND FX PADS (6 ONE-CLICK BUTTONS) */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3.5 shadow-xl space-y-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-neutral-400 block">
              Instant Sound FX Pads
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => triggerSfx('applause')}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer border border-neutral-700 active:scale-95"
              >
                👏 Applause
              </button>
              <button
                type="button"
                onClick={() => triggerSfx('airhorn')}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer border border-neutral-700 active:scale-95"
              >
                📢 Airhorn
              </button>
              <button
                type="button"
                onClick={() => triggerSfx('ding')}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer border border-neutral-700 active:scale-95"
              >
                🛎️ Ding
              </button>
              <button
                type="button"
                onClick={() => triggerSfx('cheer')}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer border border-neutral-700 active:scale-95"
              >
                🎉 Cheer
              </button>
              <button
                type="button"
                onClick={() => triggerSfx('fanfare')}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer border border-neutral-700 active:scale-95"
              >
                🎺 Fanfare
              </button>
              <button
                type="button"
                onClick={() => triggerSfx('scratch')}
                className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer border border-neutral-700 active:scale-95"
              >
                ⚡ Scratch
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
