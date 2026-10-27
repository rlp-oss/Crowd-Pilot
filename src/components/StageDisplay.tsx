import React, { useEffect, useState } from 'react';
import { RoomState, LiveReaction } from '../types';
import { Mic2, Trophy, Flame, Maximize2, Minimize2, Radio, QrCode, Users, BarChart3, Sparkles, Volume2 } from 'lucide-react';
import { socketClient } from '../services/socket';
import { SingerWheel } from './SingerWheel';
import confetti from 'canvas-confetti';

interface StageDisplayProps {
  roomState: RoomState;
  onTriggerReaction?: (emoji: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const StageDisplay: React.FC<StageDisplayProps> = ({ roomState }) => {
  const { roomCode, activeMode, currentSong, songQueue, triviaState, leaderboard, recentReactions, activePoll } =
    roomState;
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [localReactions, setLocalReactions] = useState<LiveReaction[]>([]);
  const [virtualHostSpeech, setVirtualHostSpeech] = useState<{ text: string; cueType?: string } | null>(null);

  // Subscribe to Virtual Host audible announcements
  useEffect(() => {
    const unsubscribe = socketClient.onVirtualHostSpeak((payload) => {
      setVirtualHostSpeech({ text: payload.text, cueType: payload.cueType });
      const timer = setTimeout(() => {
        setVirtualHostSpeech((curr) => (curr?.text === payload.text ? null : curr));
      }, 7000);
      return () => clearTimeout(timer);
    });
    return () => {
      unsubscribe();
    };
  }, []);

  // Update floating reaction bubbles
  useEffect(() => {
    if (recentReactions && recentReactions.length > 0) {
      setLocalReactions(recentReactions.slice(-8));
    }
  }, [recentReactions]);

  // Fire celebratory confetti when trivia answer is revealed, poll closes, or wheel winner declared
  useEffect(() => {
    if (
      triviaState.status === 'revealed' ||
      (activePoll && activePoll.status === 'closed') ||
      roomState.wheelGameState?.status === 'winner_declared'
    ) {
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.5 },
        colors: ['#f59e0b', '#d946ef', '#10b981', '#06b6d4', '#e11d48'],
      });
    }
  }, [triviaState.status, activePoll?.status, roomState.wheelGameState?.status]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const sortedLeaderboard = [...leaderboard].sort((a, b) => b.score - a.score);

  const remainingSec =
    triviaState.status === 'round_active'
      ? Math.max(0, Math.ceil((triviaState.endsAt - Date.now()) / 1000))
      : triviaState.durationSec;

  return (
    <div className="relative min-h-[calc(100vh-140px)] w-full bg-neutral-950 rounded-3xl border border-neutral-800 p-6 md:p-10 flex flex-col justify-between overflow-hidden shadow-2xl">
      {/* Background Animated Atmosphere Glow */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-fuchsia-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Floating Reaction Emojis Canvas */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
        {localReactions.map((r, i) => (
          <div
            key={r.id + i}
            className="absolute bottom-10 animate-floatUp text-4xl select-none"
            style={{
              left: `${15 + (i * 12) % 75}%`,
              animationDuration: '3s',
            }}
          >
            {r.emoji}
          </div>
        ))}
      </div>

      {/* HOST BROADCAST SPECIALS / ANNOUNCEMENT TICKER */}
      {roomState.activeAnnouncement && (
        <div className="z-20 mb-4 p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-neutral-900 to-amber-500/20 border border-amber-500/50 shadow-lg flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2.5 py-1 rounded-xl bg-amber-500 text-black text-xs font-black uppercase tracking-wider shrink-0 animate-pulse">
              {roomState.activeAnnouncement.category === 'specials' ? '🍸 VENUE SPECIAL' : '📢 HOST ALERT'}
            </span>
            <span className="text-sm md:text-base font-extrabold text-amber-200 truncate">
              {roomState.activeAnnouncement.text}
            </span>
          </div>
          <span className="text-[10px] font-mono text-amber-400 uppercase tracking-widest hidden sm:inline shrink-0">
            LIVE TICKER
          </span>
        </div>
      )}

      {/* VIRTUAL HOST AUDIBLE ANNOUNCEMENT BANNER */}
      {virtualHostSpeech && (
        <div className="z-30 mb-4 p-4 rounded-2xl bg-gradient-to-r from-purple-950 via-neutral-900 to-fuchsia-950 border-2 border-purple-500/70 shadow-2xl shadow-purple-900/60 flex items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-fuchsia-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-purple-500/40">
              <Mic2 className="w-5 h-5 animate-pulse" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="px-2 py-0.5 rounded-full bg-purple-500/30 text-purple-300 border border-purple-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-purple-300 animate-spin" />
                  Virtual Host MC
                </span>
                <span className="flex items-center gap-0.5">
                  <span className="w-1 h-2 bg-purple-400 rounded-full animate-pulse" />
                  <span className="w-1 h-3.5 bg-fuchsia-400 rounded-full animate-pulse delay-75" />
                  <span className="w-1 h-2 bg-pink-400 rounded-full animate-pulse delay-150" />
                  <span className="w-1 h-4 bg-purple-300 rounded-full animate-pulse delay-100" />
                </span>
              </div>
              <p className="text-sm md:text-base font-extrabold text-white leading-snug drop-shadow truncate sm:whitespace-normal">
                "{virtualHostSpeech.text}"
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-purple-500/20 text-purple-300 text-[10px] font-mono uppercase tracking-wider hidden sm:block shrink-0">
            DYNAMIC TALKOVER DUCKED
          </span>
        </div>
      )}

      {/* STAGE HEADER BAR */}
      <div className="flex items-center justify-between z-10 pb-6 border-b border-neutral-800/80">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-amber-500 flex items-center justify-center shadow-lg shadow-fuchsia-500/30 text-white">
            <Radio className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight font-display">
                STAGE BROADCAST
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/40 text-xs font-bold uppercase tracking-wider animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> LIVE
              </span>
              {roomState.autopilotConfig?.enabled && (
                <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-fuchsia-400 animate-ping" />
                  AUTOPILOT ENGAGED
                </span>
              )}
              {roomState.autopilotConfig?.virtualHost?.enabled && (
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-purple-400" />
                  VIRTUAL MC ({roomState.autopilotConfig.virtualHost.voicePersona.replace('_', ' ').toUpperCase()})
                </span>
              )}
            </div>
            <p className="text-xs md:text-sm text-neutral-400">
              Host: <span className="text-fuchsia-400 font-semibold">{roomState.hostName}</span> • Mode:{' '}
              <span className="uppercase text-amber-400 font-bold">{activeMode}</span>
            </p>
          </div>
        </div>

        {/* Room Connect Code & Fullscreen */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-3.5 py-2 rounded-2xl">
            <QrCode className="w-5 h-5 text-fuchsia-400" />
            <div className="text-left">
              <span className="block text-[10px] uppercase font-bold text-neutral-400">Join On Phone</span>
              <span className="text-sm md:text-base font-mono font-extrabold text-amber-400 tracking-wider">
                ROOM #{roomCode}
              </span>
            </div>
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-3 rounded-2xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white transition cursor-pointer"
            title="Toggle Stage Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* STAGE MAIN BODY: DYNAMIC MODE DISPLAY */}
      <div className="my-auto py-8 z-10">
        {/* IF SINGER FORTUNE WHEEL IS ACTIVE */}
        {roomState.wheelGameState && roomState.wheelGameState.status !== 'idle' ? (
          <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn text-center">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="px-4 py-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/50 text-xs font-black uppercase tracking-wider flex items-center gap-2 animate-pulse">
                <Sparkles className="w-4 h-4 text-amber-400" />
                🎡 SINGER FORTUNE WHEEL • LIVE BROADCAST
              </span>
              <span className="text-xs font-mono text-purple-300 font-bold bg-neutral-900 px-3 py-1 rounded-xl border border-neutral-800">
                1 WIN PER PERSON TONIGHT
              </span>
            </div>

            <div className="bg-neutral-900/80 border-2 border-amber-500/50 rounded-3xl p-6 shadow-[0_0_60px_rgba(245,158,11,0.25)] flex flex-col items-center">
              <SingerWheel
                wheelState={roomState.wheelGameState}
                size="lg"
                showPrizeBanner={true}
              />
            </div>
          </div>
        ) : activePoll ? (
          <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span
                  className={`px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-2 ${
                    activePoll.status === 'active'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      activePoll.status === 'active' ? 'bg-red-500' : 'bg-emerald-400'
                    }`}
                  />
                  {activePoll.status === 'active' ? '🔴 LIVE AUDIENCE POLL' : '🏆 FINAL POLL RESULTS'}
                </span>
                <span className="text-xs text-neutral-400 font-medium">
                  {activePoll.status === 'active' ? 'Vote from your phone now!' : 'Audience voting concluded'}
                </span>
              </div>

              <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-4 py-1.5 rounded-2xl">
                <Users className="w-4 h-4 text-cyan-400" />
                <span className="text-sm font-mono font-bold text-white">
                  {activePoll.totalVotes} Total Votes
                </span>
              </div>
            </div>

            {/* Giant Question Display */}
            <div className="p-8 rounded-3xl bg-neutral-900/90 border border-neutral-800 shadow-2xl backdrop-blur-md text-center">
              <h2 className="text-2xl md:text-4xl font-black text-white font-display leading-tight">
                {activePoll.question}
              </h2>
            </div>

            {/* Giant Live Percentage Bar Rows */}
            <div className="space-y-4">
              {activePoll.options.map((option, idx) => {
                const votes = activePoll.votes[idx] || 0;
                const total = activePoll.totalVotes || 0;
                const percent = total > 0 ? Math.round((votes / total) * 100) : 0;
                const colors = [
                  'from-fuchsia-600 via-pink-600 to-rose-500',
                  'from-cyan-500 via-blue-600 to-indigo-600',
                  'from-amber-500 via-orange-500 to-yellow-400',
                  'from-emerald-500 via-teal-500 to-green-600',
                ];
                const gradient = colors[idx % colors.length];

                const maxVotes = Math.max(...(activePoll.votes || [0]));
                const isLeader = votes > 0 && votes === maxVotes;

                return (
                  <div
                    key={idx}
                    className={`relative overflow-hidden p-5 rounded-2xl border transition-all ${
                      isLeader
                        ? 'bg-neutral-900/95 border-neutral-700 shadow-2xl ring-2 ring-white/10'
                        : 'bg-neutral-900/70 border-neutral-800/80'
                    }`}
                  >
                    {/* Background Fill Progress Bar */}
                    <div
                      className={`absolute top-0 bottom-0 left-0 bg-gradient-to-r ${gradient} opacity-20 transition-all duration-500`}
                      style={{ width: `${percent}%` }}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 text-white font-black text-base flex items-center justify-center shrink-0">
                          {OPTION_LETTERS[idx]}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-lg md:text-2xl font-bold text-white truncate">
                              {option}
                            </span>
                            {isLeader && total > 0 && (
                              <span className="text-xs px-2.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 font-bold shrink-0">
                                ⭐ LEADING
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-mono text-neutral-400">
                            {votes} {votes === 1 ? 'vote' : 'votes'}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-2xl md:text-4xl font-mono font-black text-white">
                          {percent}%
                        </span>
                      </div>
                    </div>

                    {/* Precise Underline Bar */}
                    <div className="relative z-10 w-full bg-neutral-800/80 h-2.5 rounded-full overflow-hidden mt-3">
                      <div
                        className={`h-full bg-gradient-to-r ${gradient} transition-all duration-500`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : triviaState.status === 'round_active' || triviaState.status === 'revealed' ? (
          /* IF TRIVIA IS ACTIVE */
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-xl bg-fuchsia-600/20 border border-fuchsia-500/30 text-fuchsia-300 font-bold text-sm">
                  TRIVIA ROUND {triviaState.roundNumber} OF {triviaState.totalRounds}
                </span>
                <span className="px-3 py-1 rounded-xl bg-neutral-800 text-neutral-300 font-medium text-sm capitalize">
                  {triviaState.currentQuestion?.topic.replace('_', ' ')}
                </span>
              </div>

              {/* Huge Timer Clock */}
              <div
                className={`flex items-center gap-2 px-5 py-2 rounded-2xl font-mono text-2xl font-black border transition-all ${
                  remainingSec <= 5 && triviaState.status === 'round_active'
                    ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse scale-110'
                    : 'bg-neutral-900 border-neutral-700 text-white'
                }`}
              >
                <span>⏱️</span>
                <span>{triviaState.status === 'round_active' ? `${remainingSec}s` : 'TIME UP'}</span>
              </div>
            </div>

            {/* Giant Question Display */}
            <div className="p-8 rounded-3xl bg-neutral-900/90 border border-neutral-800 shadow-2xl backdrop-blur-md">
              <h2 className="text-2xl md:text-4xl font-black text-white font-display text-center leading-relaxed">
                {triviaState.currentQuestion?.question}
              </h2>
            </div>

            {/* 4 Massive Answer Cards for TV Viewing */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {triviaState.currentQuestion?.options.map((option, idx) => {
                const isCorrect = idx === triviaState.currentQuestion?.correctAnswerIndex;
                const isRevealed = triviaState.status === 'revealed';
                const votes = triviaState.answersDistribution[idx] || 0;

                let cardStyle = 'bg-neutral-900/80 border-neutral-800 text-white';
                if (isRevealed) {
                  if (isCorrect) {
                    cardStyle =
                      'bg-emerald-500/20 border-emerald-500 text-emerald-300 ring-4 ring-emerald-500/40 shadow-2xl shadow-emerald-500/30 scale-[1.02]';
                  } else {
                    cardStyle = 'bg-neutral-950/40 border-neutral-900 text-neutral-600 opacity-50';
                  }
                }

                return (
                  <div
                    key={idx}
                    className={`p-5 rounded-2xl border flex items-center justify-between gap-4 transition-all duration-300 ${cardStyle}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl font-black text-base flex items-center justify-center shrink-0 ${
                          isRevealed && isCorrect ? 'bg-emerald-500 text-black' : 'bg-neutral-800 text-neutral-300'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-lg md:text-xl font-bold truncate">{option}</span>
                    </div>

                    {isRevealed && (
                      <span className="text-sm font-bold font-mono px-3 py-1 rounded-xl bg-neutral-800/80 shrink-0">
                        {votes} votes
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {triviaState.status === 'revealed' && triviaState.currentQuestion?.explanation && (
              <div className="p-4 rounded-2xl bg-neutral-900 border border-emerald-500/30 text-center text-sm md:text-base text-emerald-300 animate-fadeIn">
                ✨ <strong>Fact:</strong> {triviaState.currentQuestion.explanation}
              </div>
            )}
          </div>
        ) : currentSong ? (
          /* KARAOKE STAGE HIGHLIGHT VIEW */
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-500/20 border border-red-500/40 text-red-400 text-xs font-black tracking-widest uppercase animate-pulse">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              NOW ON CENTER STAGE
            </div>

            <div className="relative py-10 px-8 rounded-3xl bg-gradient-to-b from-neutral-900 via-neutral-900 to-fuchsia-950/40 border border-fuchsia-500/40 shadow-2xl">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-fuchsia-600 to-amber-500 mx-auto flex items-center justify-center shadow-2xl shadow-fuchsia-500/50 mb-4">
                <Mic2 className="w-10 h-10 text-white animate-bounce" />
              </div>

              <h2 className="text-3xl md:text-5xl font-black text-white font-display tracking-tight mb-2">
                {currentSong.songTitle}
              </h2>
              <p className="text-xl md:text-2xl text-neutral-300 font-medium mb-4">Original by {currentSong.artist}</p>

              <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-2xl bg-neutral-950/80 border border-neutral-800 text-fuchsia-300 text-base md:text-lg font-bold">
                <span>Performer: {currentSong.singerName}</span>
                {currentSong.keyShift !== 0 && (
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                    Key: {currentSong.keyShift > 0 ? `+${currentSong.keyShift}` : currentSong.keyShift}
                  </span>
                )}
              </div>

              {currentSong.notes && (
                <p className="mt-4 text-sm text-neutral-400 italic">“{currentSong.notes}”</p>
              )}
            </div>

            {/* Next 3 in queue banner */}
            {songQueue.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-neutral-400">
                <span className="uppercase font-bold text-neutral-500">Up Next:</span>
                {songQueue.slice(0, 3).map((song, i) => (
                  <span key={song.id} className="px-3 py-1 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-300">
                    #{i + 1} {song.songTitle} ({song.singerName})
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* STAGE STANDBY / JUKEBOX VISUALIZER */
          <div className="max-w-2xl mx-auto text-center space-y-6">
            <div className="w-24 h-24 rounded-3xl bg-neutral-900 border border-neutral-800 mx-auto flex items-center justify-center shadow-xl">
              <Radio className="w-12 h-12 text-fuchsia-400 animate-pulse" />
            </div>

            <h2 className="text-3xl md:text-4xl font-black text-white font-display">
              CROWDPILOT ARENA
            </h2>
            <p className="text-base text-neutral-400">
              Stage ready for live crowd polls, song performances, or trivia battles.
            </p>

            <div className="p-6 rounded-2xl bg-neutral-900/60 border border-neutral-800 inline-block text-left text-xs text-neutral-300">
              <p className="font-bold text-amber-400 mb-1">How Guests Participate:</p>
              <p>1. Open this URL on your phone or tablet</p>
              <p>2. Connect to Room #{roomCode}</p>
              <p>3. Vote live on audience polls, request songs, &amp; answer trivia!</p>
            </div>
          </div>
        )}
      </div>

      {/* STAGE FOOTER: LIVE LEADERBOARD PODIUM STRIP */}
      <div className="z-10 pt-6 border-t border-neutral-800/80">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-neutral-400">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Leaderboard Top Scorers:</span>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {sortedLeaderboard.slice(0, 4).map((player, idx) => (
              <div
                key={player.playerId}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 shrink-0"
              >
                <span
                  className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center ${
                    idx === 0
                      ? 'bg-amber-400 text-black'
                      : idx === 1
                      ? 'bg-neutral-300 text-black'
                      : idx === 2
                      ? 'bg-amber-700 text-white'
                      : 'bg-neutral-800 text-neutral-400'
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="text-xs font-bold text-white">{player.username}</span>
                <span className="text-xs font-mono font-extrabold text-amber-400">{player.score} pts</span>
                {player.streak > 1 && (
                  <span className="text-[10px] text-orange-400 flex items-center">
                    <Flame className="w-3 h-3 fill-current" /> {player.streak}x
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
