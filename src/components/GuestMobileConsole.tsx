import React, { useState } from 'react';
import { RoomState, User, SongStatus } from '../types';
import { SongQueueList } from './SongQueueList';
import { Leaderboard } from './Leaderboard';
import { RequestSongModal } from './RequestSongModal';
import { SongRequestSearchDrawer } from './SongRequestSearchDrawer';
import { SongWishlistModal } from './SongWishlistModal';
import { SongWishlistManager } from './SongWishlistManager';
import { SingerWheel } from './SingerWheel';
import { Trophy, HelpCircle, Flame, Sparkles, Send, Megaphone, Eye, Award, BarChart3, CheckCircle2 } from 'lucide-react';
import { soundEngine } from '../utils/audio';

interface GuestMobileConsoleProps {
  roomState: RoomState;
  currentUser: User | null;
  guestPlayerId: string;
  guestUsername: string;
  onSetGuestUsername: (name: string) => void;
  onSelectTriviaAnswer: (index: number, timeElapsedMs: number) => void;
  onUpvoteSong: (songId: string) => void;
  onSubmitSong: (song: Parameters<React.ComponentProps<typeof RequestSongModal>['onSubmitSong']>[0]) => void;
  onSendReaction: (emoji: string) => void;
  onViewSingerProfile?: (singerId: string, singerName: string) => void;
  onVotePoll?: (optionIndex: number) => void;
  onSubmitWishlist?: (item: {
    songTitle: string;
    artist: string;
    preferredFormat: 'karaoke' | 'music' | 'any';
    notes?: string;
  }) => void;
  onUpvoteWishlist?: (wishlistId: string) => void;
  onTriggerAiSearch?: (wishlistId: string) => void;
  onSingerConfirmReady?: (songId: string) => void;
  onResumePausedSong?: (songId: string) => void;
  onSkipCallingSinger?: (songId: string) => void;
  onSpinWheel?: (initiatedBy: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const POLL_ACCENT_COLORS = [
  'from-fuchsia-600/30 to-pink-600/20 border-fuchsia-500/40 text-fuchsia-300',
  'from-cyan-500/30 to-blue-600/20 border-cyan-500/40 text-cyan-300',
  'from-amber-500/30 to-orange-500/20 border-amber-500/40 text-amber-300',
  'from-emerald-500/30 to-teal-600/20 border-emerald-500/40 text-emerald-300',
];
const POLL_BAR_COLORS = [
  'bg-gradient-to-r from-fuchsia-600 to-pink-500',
  'bg-gradient-to-r from-cyan-500 to-blue-500',
  'bg-gradient-to-r from-amber-500 to-orange-500',
  'bg-gradient-to-r from-emerald-500 to-teal-500',
];

export const GuestMobileConsole: React.FC<GuestMobileConsoleProps> = ({
  roomState,
  currentUser,
  guestPlayerId,
  guestUsername,
  onSetGuestUsername,
  onSelectTriviaAnswer,
  onUpvoteSong,
  onSubmitSong,
  onSendReaction,
  onViewSingerProfile,
  onVotePoll,
  onSubmitWishlist,
  onUpvoteWishlist,
  onTriggerAiSearch,
  onSingerConfirmReady,
  onResumePausedSong,
  onSkipCallingSinger,
  onSpinWheel,
}) => {
  const [activeTab, setActiveTab] = useState<'trivia' | 'songs' | 'wheel' | 'wishlist' | 'cheers' | 'leaderboard'>('songs');
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isWishlistModalOpen, setIsWishlistModalOpen] = useState(false);
  const [wishlistDefaultTitle, setWishlistDefaultTitle] = useState('');
  const [selectedAnswerIndex, setSelectedAnswerIndex] = useState<number | undefined>(undefined);
  const [lastQuestionId, setLastQuestionId] = useState<string | null>(null);
  const [editName, setEditName] = useState(guestUsername);
  const [isEditingName, setIsEditingName] = useState(false);

  const { triviaState, currentSong, songQueue, leaderboard, activeAnnouncement, singerProfiles, activePoll, songWishlist = [] } = roomState;
  const currentQuestion = triviaState.currentQuestion;

  // Reset local answer selection when a new question arrives
  if (currentQuestion && currentQuestion.id !== lastQuestionId) {
    setLastQuestionId(currentQuestion.id);
    setSelectedAnswerIndex(undefined);
  }

  // Find own score in leaderboard
  const myPlayerScore = leaderboard.find((p) => p.playerId === guestPlayerId);
  const myProfile = singerProfiles[guestPlayerId];

  const handleSelectAnswer = (idx: number) => {
    if (selectedAnswerIndex !== undefined || triviaState.status === 'revealed') return;
    setSelectedAnswerIndex(idx);
    const elapsed = Math.max(0, Date.now() - (triviaState.startedAt || Date.now()));
    onSelectTriviaAnswer(idx, elapsed);
    soundEngine.play('ding');
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (editName.trim()) {
      onSetGuestUsername(editName.trim());
      setIsEditingName(false);
    }
  };

  const remainingSec =
    triviaState.status === 'round_active'
      ? Math.max(0, Math.ceil((triviaState.endsAt - Date.now()) / 1000))
      : triviaState.durationSec || 15;

  const isCalling = currentSong?.status === 'calling_singer';
  const callingSecondsLeft = currentSong?.readyDeadline
    ? Math.max(0, Math.ceil((currentSong.readyDeadline - Date.now()) / 1000))
    : 60;
  const isMySongCalling =
    currentSong &&
    (currentSong.singerId === guestPlayerId ||
      currentSong.singerName.toLowerCase() === guestUsername.toLowerCase());

  const myPausedSong = songQueue.find(
    (s) =>
      s.status === 'paused' &&
      (s.singerId === guestPlayerId || s.singerName.toLowerCase() === guestUsername.toLowerCase())
  );

  const wheelGame = roomState.wheelGameState;
  const isChosenWheelSpinner =
    wheelGame?.status === 'waiting_for_spin' &&
    (wheelGame.chosenSpinner?.singerId === guestPlayerId ||
      wheelGame.chosenSpinner?.singerName.toLowerCase() === guestUsername.toLowerCase());
  const isWheelSpinning = wheelGame?.status === 'spinning';
  const isWheelWinner =
    wheelGame?.status === 'winner_declared' &&
    (wheelGame.winningCandidate?.singerId === guestPlayerId ||
      wheelGame.winningCandidate?.singerName.toLowerCase() === guestUsername.toLowerCase());

  return (
    <div className="max-w-xl mx-auto w-full space-y-4 pb-20">
      {/* SINGER FORTUNE WHEEL SPINNER NOTIFICATION ALERT (VISUAL & AUDIO) */}
      {isChosenWheelSpinner && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-500/30 via-neutral-900 to-purple-600/30 border-2 border-amber-400 shadow-2xl shadow-amber-500/40 space-y-3 animate-bounce">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-black text-xs font-black uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
              <Sparkles className="w-3.5 h-3.5" /> YOU WERE CHOSEN TO SPIN!
            </span>
            <span className="text-xs font-mono text-amber-300 font-bold bg-black/60 px-2.5 py-1 rounded-xl border border-amber-500/40">
              Round {wheelGame.roundNumber} Prize
            </span>
          </div>

          <div>
            <h3 className="text-lg font-black text-white font-display">
              🎉 YOU'RE IN THE HOT SEAT!
            </h3>
            <p className="text-sm font-extrabold text-amber-300 mt-0.5">
              Prize on the Line: {wheelGame.currentPrize?.name} ({wheelGame.currentPrize?.valueEstimate})
            </p>
            <p className="text-xs text-neutral-300 mt-1">
              You were randomly chosen from the queue to spin the Fortune Wheel! Hit the button below to spin and claim tonight's prize!
            </p>
          </div>

          <button
            onClick={() => {
              if (onSpinWheel) onSpinWheel(guestPlayerId);
              soundEngine.play('drumroll');
            }}
            disabled={isWheelSpinning}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-yellow-300 hover:from-amber-300 hover:to-orange-400 text-black font-black text-base uppercase tracking-wider shadow-xl shadow-amber-500/30 active:scale-95 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <Flame className="w-6 h-6 animate-bounce" />
            PUSH TO SPIN THE WHEEL!
          </button>
        </div>
      )}

      {/* YOU WON WHEEL PRIZE BANNER */}
      {isWheelWinner && (
        <div className="p-4 rounded-3xl bg-gradient-to-r from-emerald-950 via-neutral-900 to-emerald-950 border-2 border-emerald-400 shadow-2xl text-center space-y-2 animate-fadeIn">
          <span className="px-3 py-1 rounded-full bg-emerald-500 text-black text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" /> YOU WON! CONGRATULATIONS!
          </span>
          <h3 className="text-xl font-black text-white">
            {wheelGame?.currentPrize?.name}
          </h3>
          <p className="text-xs text-emerald-300 font-bold">
            Value: {wheelGame?.currentPrize?.valueEstimate} • Show this screen to DJ Maestro at the booth to claim your reward!
          </p>
        </div>
      )}
      {/* AUTOPILOT SINGER CALLING & READY CONFIRMATION BANNER */}
      {isCalling && currentSong && (
        <div className="p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-500/25 via-neutral-900 to-fuchsia-600/25 border-2 border-amber-400 shadow-2xl shadow-amber-500/30 space-y-3 animate-pulse">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full bg-amber-500 text-black text-xs font-black uppercase tracking-wider animate-bounce">
              🚨 SINGER READY CHECK • ON CALL
            </span>
            <span className="font-mono text-sm font-black text-amber-300 bg-black/60 px-2.5 py-1 rounded-xl border border-amber-500/30">
              ⏱️ {callingSecondsLeft}s left
            </span>
          </div>

          <div>
            <h3 className="text-lg font-black text-white font-display">
              {isMySongCalling ? "YOU'RE UP NEXT ON STAGE!" : `Calling Singer: ${currentSong.singerName}`}
            </h3>
            <p className="text-xs text-amber-200 mt-0.5 font-semibold">
              "{currentSong.songTitle}" by {currentSong.artist}
            </p>
            <p className="text-[11px] text-neutral-300 mt-1">
              Press <strong>Ready to Sing</strong> to auto-start your karaoke track immediately. If no confirmation, your request pauses to the bottom of the queue (10m limit) while background beats keep playing!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              onClick={() => {
                if (onSingerConfirmReady) onSingerConfirmReady(currentSong.id);
                soundEngine.play('scratch');
              }}
              className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/30 active:scale-95 transition cursor-pointer"
            >
              <span>🎤</span> I'm Ready to Sing! (Auto-Start Track)
            </button>
            <button
              onClick={() => {
                if (onSkipCallingSinger) onSkipCallingSinger(currentSong.id);
              }}
              className="py-2.5 px-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold border border-neutral-700 transition cursor-pointer"
            >
              Pause 10m (At Bar)
            </button>
          </div>
        </div>
      )}

      {/* PAUSED SONG NOTIFICATION BANNER */}
      {myPausedSong && (
        <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 shadow-lg flex items-center justify-between gap-3 animate-fadeIn">
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-amber-400 block tracking-wider">
              ⏸️ REQUEST PAUSED (AT BOTTOM OF QUEUE)
            </span>
            <p className="text-xs font-bold text-white truncate">"{myPausedSong.songTitle}" by {myPausedSong.artist}</p>
            <span className="text-[10px] text-neutral-400">
              Auto-discards in {Math.max(0, Math.ceil(((myPausedSong.pauseExpiresAt || 0) - Date.now()) / 60000))}m • Tap to resume spot
            </span>
          </div>
          <button
            onClick={() => onResumePausedSong && onResumePausedSong(myPausedSong.id)}
            className="py-1.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider shrink-0 transition active:scale-95 cursor-pointer"
          >
            Resume Spot
          </button>
        </div>
      )}

      {/* HOST BROADCAST SPECIALS / ANNOUNCEMENT BANNER */}
      {activeAnnouncement && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 via-neutral-900 to-amber-500/20 border border-amber-500/50 shadow-lg flex items-center gap-3 animate-fadeIn">
          <div className="w-8 h-8 rounded-xl bg-amber-500 text-black flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4 animate-bounce" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold text-amber-400 block tracking-wider">
              {activeAnnouncement.category === 'specials' ? '🍸 VENUE SPECIAL' : '📢 HOST ANNOUNCEMENT'}
            </span>
            <p className="text-xs font-bold text-amber-100 leading-snug">{activeAnnouncement.text}</p>
          </div>
        </div>
      )}

      {/* MOBILE GUEST PROFILE / STATUS BAR */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-3.5 shadow-xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => onViewSingerProfile && onViewSingerProfile(guestPlayerId, guestUsername)}
            className="w-10 h-10 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-amber-500 flex items-center justify-center font-black text-sm text-white shrink-0 shadow-md cursor-pointer hover:scale-105 transition"
            title="View My Badges & Profile Visits"
          >
            {guestUsername.slice(0, 2).toUpperCase()}
          </button>

          <div className="min-w-0">
            {isEditingName ? (
              <form onSubmit={handleSaveName} className="flex items-center gap-1">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="bg-neutral-950 border border-neutral-700 rounded-lg px-2 py-0.5 text-xs text-white"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded-lg bg-fuchsia-600 text-white text-[11px] font-bold"
                >
                  Save
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm text-white truncate">{guestUsername}</span>
                <button
                  onClick={() => setIsEditingName(true)}
                  className="text-[10px] text-neutral-400 hover:text-white underline"
                >
                  Edit
                </button>
              </div>
            )}
            <div className="flex items-center gap-2 text-[11px] text-neutral-400">
              <span className="text-amber-400 font-bold font-mono">
                {myPlayerScore ? myPlayerScore.score.toLocaleString() : 0} pts
              </span>
              {myPlayerScore && myPlayerScore.streak > 1 && (
                <span className="flex items-center gap-0.5 text-orange-400 font-semibold">
                  <Flame className="w-3 h-3 fill-current" /> {myPlayerScore.streak}x Streak
                </span>
              )}
            </div>
          </div>
        </div>

        {/* My Badges & Room Code */}
        <div className="text-right shrink-0 flex items-center gap-2">
          {onViewSingerProfile && (
            <button
              onClick={() => onViewSingerProfile(guestPlayerId, guestUsername)}
              className="py-1 px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-amber-300 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer"
            >
              <Award className="w-3 h-3" /> Badges ({myProfile?.badges?.length || 1})
            </button>
          )}

          <div className="bg-neutral-950 px-2 py-1 rounded-xl border border-neutral-800">
            <span className="text-[9px] uppercase font-bold text-neutral-500 block">Room</span>
            <span className="text-xs font-mono font-black text-fuchsia-400">#{roomState.roomCode}</span>
          </div>
        </div>
      </div>

      {/* REAL-TIME AUDIENCE POLL INTERACTIVE CARD */}
      {activePoll && (
        <div className="bg-neutral-900 border-2 border-fuchsia-500/60 rounded-3xl p-5 shadow-2xl space-y-4 animate-fadeIn">
          {/* Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${activePoll.status === 'active' ? 'bg-emerald-400 animate-ping' : 'bg-red-400'}`} />
              <span className="text-xs font-black uppercase tracking-wider text-fuchsia-400 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4" /> Live Audience Poll
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-bold text-neutral-400 font-mono">
                {activePoll.totalVotes} {activePoll.totalVotes === 1 ? 'Vote' : 'Votes'}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  activePoll.status === 'active'
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-red-500/20 text-red-400 border border-red-500/40'
                }`}
              >
                {activePoll.status === 'active' ? 'Voting Open' : 'Voting Closed'}
              </span>
            </div>
          </div>

          {/* Question */}
          <h3 className="text-base sm:text-lg font-black text-white leading-tight font-display">
            {activePoll.question}
          </h3>

          {/* Options with real-time percentages and vote tap */}
          <div className="space-y-2.5 pt-1">
            {activePoll.options.map((option, idx) => {
              const myVoteIndex = activePoll.voters ? activePoll.voters[guestPlayerId] : undefined;
              const isSelected = myVoteIndex === idx;
              const votes = activePoll.votes[idx] || 0;
              const percent = activePoll.totalVotes > 0 ? Math.round((votes / activePoll.totalVotes) * 100) : 0;
              const maxVotes = Math.max(...activePoll.votes);
              const isLeading = maxVotes > 0 && votes === maxVotes;
              const isClosed = activePoll.status === 'closed';

              return (
                <button
                  key={idx}
                  disabled={isClosed}
                  onClick={() => {
                    if (!isClosed && onVotePoll) {
                      onVotePoll(idx);
                      soundEngine.play('ding');
                    }
                  }}
                  className={`relative w-full overflow-hidden p-3.5 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'border-fuchsia-400 bg-neutral-950/80 ring-2 ring-fuchsia-500/70 shadow-lg'
                      : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
                  } ${isClosed ? 'cursor-default' : 'cursor-pointer active:scale-98'}`}
                >
                  {/* Real-time background percentage fill */}
                  <div
                    className={`absolute top-0 left-0 bottom-0 transition-all duration-500 opacity-20 ${
                      POLL_BAR_COLORS[idx % POLL_BAR_COLORS.length]
                    }`}
                    style={{ width: `${percent}%` }}
                  />

                  <div className="relative flex items-center justify-between gap-3 z-10">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                          isSelected
                            ? 'bg-fuchsia-500 text-white shadow-md'
                            : 'bg-neutral-800 text-neutral-300'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className={`text-sm font-bold truncate ${isSelected ? 'text-white' : 'text-neutral-200'}`}>
                        {option}
                      </span>
                      {isSelected && (
                        <span className="shrink-0 flex items-center gap-0.5 text-[10px] font-bold text-fuchsia-300 bg-fuchsia-500/30 px-1.5 py-0.5 rounded-full border border-fuchsia-400/40">
                          <CheckCircle2 className="w-3 h-3" /> You
                        </span>
                      )}
                      {isClosed && isLeading && (
                        <span className="shrink-0 text-[10px] font-bold text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded-full border border-amber-400/30">
                          🏆 Winner
                        </span>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-sm font-mono font-black text-white">{percent}%</span>
                      <span className="block text-[10px] text-neutral-400 font-mono">
                        {votes} {votes === 1 ? 'vote' : 'votes'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {activePoll.status === 'active' && (
            <p className="text-[11px] text-neutral-400 text-center">
              Tap any option to cast or change your vote • Live results display on stage!
            </p>
          )}
        </div>
      )}

      {/* MOBILE TABS NAVIGATION */}
      <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-neutral-900 border border-neutral-800 text-xs font-bold">
        <button
          onClick={() => setActiveTab('trivia')}
          className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
            activeTab === 'trivia'
              ? 'bg-fuchsia-600 text-white shadow-md'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🎯</span>
          <span className="text-[10px] sm:text-xs">Trivia</span>
        </button>
        <button
          onClick={() => setActiveTab('songs')}
          className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
            activeTab === 'songs'
              ? 'bg-fuchsia-600 text-white shadow-md'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🎤</span>
          <span className="text-[10px] sm:text-xs">Songs</span>
        </button>
        <button
          onClick={() => setActiveTab('wheel')}
          className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer relative ${
            activeTab === 'wheel'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold shadow-md'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🎡</span>
          <span className="text-[10px] sm:text-xs">Wheel</span>
          {wheelGame?.status === 'waiting_for_spin' && (
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
          )}
        </button>
        <button
          onClick={() => setActiveTab('wishlist')}
          className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer relative ${
            activeTab === 'wishlist'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow-md'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>✨</span>
          <span className="text-[10px] sm:text-xs">Wishlist</span>
          {songWishlist.length > 0 && (
            <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-amber-400 text-black text-[9px] font-black">
              {songWishlist.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('cheers')}
          className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
            activeTab === 'cheers'
              ? 'bg-fuchsia-600 text-white shadow-md'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🔥</span>
          <span className="text-[10px] sm:text-xs">Hype</span>
        </button>
        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
            activeTab === 'leaderboard'
              ? 'bg-fuchsia-600 text-white shadow-md'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span>🏆</span>
          <span className="text-[10px] sm:text-xs">Scores</span>
        </button>
      </div>

      {/* TAB 1: INTERACTIVE TRIVIA PAD */}
      {activeTab === 'trivia' && (
        <div className="space-y-4">
          {currentQuestion ? (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-lg bg-fuchsia-500/20 text-fuchsia-300 text-xs font-bold">
                  Round {triviaState.roundNumber} • {currentQuestion.topic.replace('_', ' ')}
                </span>
                <span
                  className={`px-3 py-1 rounded-xl font-mono text-sm font-black border ${
                    remainingSec <= 5 && triviaState.status === 'round_active'
                      ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse'
                      : 'bg-neutral-800 border-neutral-700 text-white'
                  }`}
                >
                  ⏱️ {triviaState.status === 'round_active' ? `${remainingSec}s` : triviaState.status === 'revealed' ? 'Done' : 'Tap to Answer'}
                </span>
              </div>

              <h3 className="text-base font-bold text-white leading-snug">{currentQuestion.question}</h3>

              {/* 4 Huge Tap Buttons optimized for mobile thumbs */}
              <div className="grid grid-cols-1 gap-2.5 pt-2">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = selectedAnswerIndex === idx;
                  const isRevealed = triviaState.status === 'revealed';
                  const isCorrect = idx === currentQuestion.correctAnswerIndex;

                  let btnStyle = 'border-neutral-800 bg-neutral-950 hover:border-neutral-700 text-neutral-200 cursor-pointer';

                  if (isRevealed) {
                    if (isCorrect) {
                      btnStyle = 'border-emerald-500 bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-500 cursor-default';
                    } else if (isSelected && !isCorrect) {
                      btnStyle = 'border-red-500 bg-red-500/20 text-red-300 cursor-default';
                    } else {
                      btnStyle = 'border-neutral-800/60 bg-neutral-950/40 text-neutral-500 cursor-default';
                    }
                  } else if (isSelected) {
                    btnStyle = 'border-fuchsia-500 bg-fuchsia-500/30 text-white ring-2 ring-fuchsia-500 cursor-default';
                  }

                  return (
                    <button
                      key={idx}
                      disabled={selectedAnswerIndex !== undefined || isRevealed}
                      onClick={() => handleSelectAnswer(idx)}
                      className={`w-full p-4 rounded-2xl border text-left font-bold text-sm flex items-center gap-3 transition-all active:scale-98 ${btnStyle}`}
                    >
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                          isRevealed && isCorrect
                            ? 'bg-emerald-500 text-black'
                            : isSelected
                            ? 'bg-fuchsia-500 text-white'
                            : 'bg-neutral-800 text-neutral-300'
                        }`}
                      >
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="truncate">{option}</span>
                    </button>
                  );
                })}
              </div>

              {selectedAnswerIndex !== undefined && triviaState.status !== 'revealed' && (
                <div className="p-3 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/30 text-center text-xs font-bold text-fuchsia-300">
                  ✨ Option {OPTION_LETTERS[selectedAnswerIndex]} locked in! Speed bonus calculated.
                </div>
              )}

              {triviaState.status === 'revealed' && (
                <div className="p-3 rounded-xl bg-neutral-950 border border-emerald-500/30 text-xs text-neutral-300 text-center space-y-1">
                  <p className="font-bold text-emerald-400">
                    Correct Answer: {currentQuestion.options[currentQuestion.correctAnswerIndex]}
                  </p>
                  <p className="text-neutral-400 italic text-[11px]">{currentQuestion.explanation}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="p-8 rounded-3xl bg-neutral-900 border border-dashed border-neutral-800 text-center space-y-2">
              <HelpCircle className="w-10 h-10 mx-auto text-neutral-600" />
              <h3 className="text-sm font-bold text-white">Trivia Standby</h3>
              <p className="text-xs text-neutral-400">
                Waiting for the DJ Host to launch the next round...
              </p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SONGS & LIVE REQUEST QUEUE */}
      {activeTab === 'songs' && (
        <div className="space-y-4">
          {/* SEARCH BAR & AUTO-SUGGEST & FULL CATALOG LINK */}
          <SongRequestSearchDrawer
            onSelectSong={(song) => {
              onSubmitSong({
                songTitle: song.songTitle,
                artist: song.artist,
                genre: song.genre,
                era: song.era,
                singerName: guestUsername,
                singerId: guestPlayerId,
                keyShift: 0,
              });
              soundEngine.play('cheer');
            }}
            onRequestMissingSong={(term) => {
              setWishlistDefaultTitle(term || '');
              setIsWishlistModalOpen(true);
            }}
          />

          <SongQueueList
            currentSong={currentSong}
            queue={songQueue}
            isHost={false}
            currentPlayerId={guestPlayerId}
            onUpvote={onUpvoteSong}
            onOpenRequestModal={() => setIsRequestModalOpen(true)}
            onViewSingerProfile={onViewSingerProfile}
            onSingerConfirmReady={onSingerConfirmReady}
            onResumePausedSong={onResumePausedSong}
            onSkipCallingSinger={onSkipCallingSinger}
          />
        </div>
      )}

      {/* TAB: SINGER FORTUNE WHEEL */}
      {activeTab === 'wheel' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 shadow-2xl flex flex-col items-center">
            <div className="w-full flex items-center justify-between pb-3 mb-2 border-b border-neutral-800">
              <span className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" /> Singer Fortune Wheel
              </span>
              <span className="text-[10px] font-mono text-neutral-400 uppercase">
                1 Win Per Person Tonight
              </span>
            </div>

            <SingerWheel
              wheelState={wheelGame}
              onSpin={() => onSpinWheel && onSpinWheel(guestPlayerId)}
              canSpin={isChosenWheelSpinner}
              size="md"
              showPrizeBanner={true}
            />

            {/* Spinner Instruction */}
            <div className="w-full mt-4 p-3 rounded-2xl bg-neutral-950 border border-neutral-800 text-center">
              {isChosenWheelSpinner ? (
                <div className="space-y-2">
                  <p className="text-xs font-black text-amber-300 uppercase tracking-wider">
                    👉 IT'S YOUR TURN TO SPIN!
                  </p>
                  <button
                    onClick={() => onSpinWheel && onSpinWheel(guestPlayerId)}
                    disabled={isWheelSpinning}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-black text-xs uppercase tracking-wider shadow-lg active:scale-95 transition cursor-pointer"
                  >
                    PUSH TO SPIN NOW!
                  </button>
                </div>
              ) : (
                <p className="text-xs text-neutral-400">
                  {wheelGame?.chosenSpinner
                    ? `Currently spinning: ${wheelGame.chosenSpinner.singerName}`
                    : 'The DJ host randomly selects registered singers from the cue to spin!'}
                </p>
              )}
            </div>
          </div>

          {/* PROGRESSIVE PRIZE LADDER ON MOBILE */}
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-4 shadow-xl">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-300 mb-2 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" /> Progressive Prize Ladder (Values Climb)
            </h4>
            <div className="space-y-2">
              {wheelGame?.prizeLadder?.map((tier) => (
                <div
                  key={tier.tierNumber}
                  className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                    tier.tierNumber === wheelGame.roundNumber
                      ? 'bg-amber-500/20 border-amber-500 text-amber-200 font-bold'
                      : tier.tierNumber === wheelGame.totalRounds
                      ? 'bg-purple-950/40 border-purple-500/50 text-purple-200'
                      : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span>{tier.icon}</span>
                    <span className="truncate">R{tier.tierNumber}: {tier.name}</span>
                  </div>
                  <span className="font-mono text-amber-400 font-bold shrink-0">{tier.valueEstimate}</span>
                </div>
              ))}
            </div>
          </div>

          {/* TONIGHT'S WINNERS */}
          {wheelGame?.nightWinners?.length > 0 && (
            <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-4 shadow-xl">
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 mb-2 flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" /> Tonight's Wheel Winners
              </h4>
              <div className="space-y-1.5">
                {wheelGame.nightWinners.map((winner, i) => (
                  <div key={winner.id || i} className="p-2 rounded-xl bg-neutral-950 border border-neutral-800 text-xs flex items-center justify-between">
                    <span className="font-bold text-white">{winner.singerName}</span>
                    <span className="text-[11px] text-emerald-400">{winner.prizeName} ({winner.prizeValue})</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 3-MONTH AI SONG WISHLIST */}
      {activeTab === 'wishlist' && (
        <SongWishlistManager
          wishlist={songWishlist}
          isHost={false}
          currentPlayerId={guestPlayerId}
          onUpvote={onUpvoteWishlist || (() => {})}
          onOpenWishlistModal={() => {
            setWishlistDefaultTitle('');
            setIsWishlistModalOpen(true);
          }}
        />
      )}

      {/* TAB 4: LIVE HYPE & CHEER PAD */}
      {activeTab === 'cheers' && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 shadow-2xl space-y-4">
          <div className="text-center">
            <h3 className="text-base font-bold text-white font-display">Live Stage Hype Pad</h3>
            <p className="text-xs text-neutral-400">
              Tap reactions to float emojis across the Big Screen and cheer for performers!
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
            {[
              { emoji: '🔥', label: 'Pure Fire', sound: 'airhorn' },
              { emoji: '🎤', label: 'Mic Drop', sound: 'cheer' },
              { emoji: '👏', label: 'Applause', sound: 'cheer' },
              { emoji: '🌟', label: 'Superstar', sound: 'fanfare' },
              { emoji: '❤️', label: 'Big Love', sound: 'ding' },
              { emoji: '🕺', label: 'Dance Time', sound: 'scratch' },
            ].map((item) => (
              <button
                key={item.emoji}
                onClick={() => {
                  onSendReaction(item.emoji);
                  soundEngine.play(item.sound);
                }}
                className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-fuchsia-500 active:scale-95 transition flex flex-col items-center justify-center gap-1 shadow-md cursor-pointer"
              >
                <span className="text-3xl animate-bounce">{item.emoji}</span>
                <span className="text-xs font-bold text-neutral-300">{item.label}</span>
              </button>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-neutral-950 text-center text-[11px] text-neutral-400 border border-neutral-800/80">
            🎉 Every reaction is broadcast in real-time to the Stage Screen and Host Desk!
          </div>
        </div>
      )}

      {/* TAB 5: LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <Leaderboard players={leaderboard} currentPlayerId={guestPlayerId} />
      )}

      {/* Request Song Modal */}
      <RequestSongModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSubmitSong={onSubmitSong}
        defaultSingerName={guestUsername}
        defaultSingerId={guestPlayerId}
      />

      {/* Song Wishlist Modal */}
      <SongWishlistModal
        isOpen={isWishlistModalOpen}
        onClose={() => setIsWishlistModalOpen(false)}
        onSubmitWishlist={(item) => {
          if (onSubmitWishlist) {
            onSubmitWishlist(item);
          }
        }}
        defaultTitle={wishlistDefaultTitle}
      />
    </div>
  );
};
