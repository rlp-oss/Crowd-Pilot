/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  RoomState,
  ClientConsoleView,
  User,
  SongStatus,
  TriviaTopic,
  EraTarget,
  SongRequest,
  SingerProfile,
  HostAnnouncement,
  CustomFX,
  SoundPadAssignment,
  VirtualHostConfig,
  WheelPrizeTier,
} from './types';
import { socketClient } from './services/socket';
import { Navbar } from './components/Navbar';
import { HostConsole } from './components/HostConsole';
import { StageDisplay } from './components/StageDisplay';
import { GuestMobileConsole } from './components/GuestMobileConsole';
import { AuthModal } from './components/AuthModal';
import { SingerProfileModal } from './components/SingerProfileModal';
import { VideoFxOverlay } from './components/VideoFxOverlay';
import { LandingPage } from './components/LandingPage';
import { SocialHub } from './components/SocialHub';
import { TRIVIA_DATABASE } from './data/triviaPacks';
import { auth, onAuthStateChanged, logOut } from './firebase/firebase';

const defaultRoomState: RoomState = {
  roomCode: 'PULSE',
  hostName: 'DJ Maestro',
  activeMode: 'mixed',
  currentSong: null,
  songQueue: [],
  triviaState: {
    currentQuestion: TRIVIA_DATABASE[0],
    status: 'idle',
    roundNumber: 1,
    totalRounds: 5,
    startedAt: 0,
    endsAt: 0,
    durationSec: 15,
    answersCount: 0,
    answersDistribution: [0, 0, 0, 0],
  },
  leaderboard: [],
  connectedClientsCount: 1,
  recentReactions: [],
  activeAnnouncement: null,
  singerProfiles: {},
  activeVideoFx: null,
  customFxList: [],
  activePoll: null,
  songWishlist: [],
  socialPosts: [],
  autopilotConfig: {
    enabled: true,
    songsBeforeTrivia: 2,
    songsBeforeAd: 3,
    songsCompletedSinceTrivia: 0,
    songsCompletedSinceAd: 0,
    readyTimeoutSec: 60,
    pauseLimitMinutes: 10,
    backgroundMusicPlaying: true,
    backgroundGenre: 'lounge',
    activePlaylistName: '🔥 Peak Energy Party Starters',
    sidechainMicActive: false,
    talkoverDuckingActive: false,
    duckingAmountPercent: 80,
    statusMessage: 'Autopilot active: Background filler playing • Ready for singer check-in',
    virtualHost: {
      enabled: true,
      voicePersona: 'hype_mc',
      voiceName: 'Puck',
      speakOnSingerCall: true,
      speakOnSongStart: true,
      speakOnSongEnd: true,
      speakOnTriviaStart: true,
      speakOnAdBreak: true,
      useLyriaStingers: true,
      lastAnnouncementText: 'Welcome to CrowdPilot Live! Autopilot & Virtual Host are locked in and ready.',
    },
  },
  soundPads: [
    { id: 'pad_1', label: 'Air Horn', icon: '🎺', color: 'from-amber-500 to-orange-600', description: 'DJ Reggaeton Drop', soundType: 'synth', synthSoundId: 'airhorn', assignedAt: Date.now() },
    { id: 'pad_2', label: 'Scratch', icon: '💿', color: 'from-fuchsia-600 to-pink-600', description: 'Vinyl Rewind', soundType: 'synth', synthSoundId: 'scratch', assignedAt: Date.now() },
    { id: 'pad_3', label: 'Crowd Roar', icon: '👏', color: 'from-emerald-500 to-teal-600', description: 'Applause Swell', soundType: 'synth', synthSoundId: 'cheer', assignedAt: Date.now() },
    { id: 'pad_4', label: 'Wrong Buzz', icon: '❌', color: 'from-red-600 to-rose-700', description: 'Game Buzzer', soundType: 'synth', synthSoundId: 'buzzer', assignedAt: Date.now() },
    { id: 'pad_5', label: 'Correct Ding', icon: '✨', color: 'from-cyan-500 to-blue-600', description: 'Trivia Point', soundType: 'synth', synthSoundId: 'ding', assignedAt: Date.now() },
    { id: 'pad_6', label: 'Drumroll', icon: '🥁', color: 'from-purple-600 to-indigo-600', description: 'Suspense Build', soundType: 'synth', synthSoundId: 'drumroll', assignedAt: Date.now() },
    { id: 'pad_7', label: 'Fanfare', icon: '🏆', color: 'from-yellow-400 to-amber-600', description: 'Winner Anthem', soundType: 'synth', synthSoundId: 'fanfare', assignedAt: Date.now() },
    { id: 'pad_8', label: 'Urgent Tick', icon: '⏱️', color: 'from-violet-600 to-purple-800', description: 'Countdown Beat', soundType: 'synth', synthSoundId: 'clock', assignedAt: Date.now() },
  ],
  wheelGameState: {
    status: 'idle',
    roundNumber: 1,
    totalRounds: 5,
    currentPrize: {
      tierNumber: 1,
      name: 'Free Signature Shot / Craft Draft Ticket',
      valueEstimate: '$8 Value',
      badge: 'Tier 1 • Opening Spin',
      color: 'from-amber-500 to-yellow-600',
      icon: '🍹',
      description: 'Complimentary craft draft beer or signature house cocktail at the main bar',
    },
    prizeLadder: [
      {
        tierNumber: 1,
        name: 'Free Signature Shot / Craft Draft Ticket',
        valueEstimate: '$8 Value',
        badge: 'Tier 1 • Opening Spin',
        color: 'from-amber-500 to-yellow-600',
        icon: '🍹',
        description: 'Complimentary craft draft beer or signature house cocktail at the main bar',
      },
      {
        tierNumber: 2,
        name: 'Loaded Party Nachos & Priority Queue Pass',
        valueEstimate: '$18 Value',
        badge: 'Tier 2 • Silver Stage',
        color: 'from-slate-400 to-zinc-500',
        icon: '🍟',
        description: 'Fresh kitchen appetizer platter + jump up 1 slot in the active karaoke rotation',
      },
      {
        tierNumber: 3,
        name: 'CrowdPilot Official VIP Performer Hoodie',
        valueEstimate: '$35 Value',
        badge: 'Tier 3 • Gold Performer',
        color: 'from-yellow-500 to-amber-600',
        icon: '👕',
        description: 'Limited-edition CrowdPilot Live embroidered hoodie & VIP glow lanyard',
      },
      {
        tierNumber: 4,
        name: 'Guest DJ Booth Co-Host Session + $50 Bar Tab',
        valueEstimate: '$60 Value',
        badge: 'Tier 4 • Platinum Star',
        color: 'from-fuchsia-500 to-purple-600',
        icon: '🎛️',
        description: 'Drop custom sound FX from the DJ console + $50 venue food & drink credit',
      },
      {
        tierNumber: 5,
        name: '👑 GRAND FINALE TOP PRIZE: $100 CASH & VIP CHAMPAGNE',
        valueEstimate: '$150+ Top Prize',
        badge: 'Top Prize • Grand Finale',
        color: 'from-amber-400 via-rose-500 to-yellow-300',
        icon: '🏆',
        description: 'The ultimate tonight reward! $100 cold cash payout + chilled bottle of VIP champagne',
      },
    ],
    chosenSpinner: null,
    candidates: [],
    targetSliceIndex: 0,
    winningCandidate: null,
    rotationDegrees: 0,
    spinDurationMs: 7500,
    nightWinners: [],
    lastUpdated: Date.now(),
  },
};

export default function App() {
  const [currentView, setCurrentView] = useState<ClientConsoleView>('landing');
  const [roomState, setRoomState] = useState<RoomState>(defaultRoomState);
  const [isConnected, setIsConnected] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Singer Profile Modal state
  const [activeSingerProfile, setActiveSingerProfile] = useState<SingerProfile | null>(null);
  const [isSingerModalOpen, setIsSingerModalOpen] = useState(false);

  // Host trivia answer tracking
  const [hostAnswerIndex, setHostAnswerIndex] = useState<number | undefined>(undefined);
  const [lastQuestionId, setLastQuestionId] = useState<string | null>(null);

  // Guest Player state
  const [guestPlayerId, setGuestPlayerId] = useState<string>(() => {
    const saved = localStorage.getItem('pulsebeat_guest_id');
    if (saved) return saved;
    const generated = 'guest_' + Math.floor(Math.random() * 9000 + 1000);
    localStorage.setItem('pulsebeat_guest_id', generated);
    return generated;
  });

  const [guestUsername, setGuestUsername] = useState<string>(() => {
    const saved = localStorage.getItem('pulsebeat_guest_name');
    if (saved) return saved;
    return `Player #${guestPlayerId.slice(-4)}`;
  });

  // Reset answer when question changes
  if (roomState.triviaState.currentQuestion && roomState.triviaState.currentQuestion.id !== lastQuestionId) {
    setLastQuestionId(roomState.triviaState.currentQuestion.id);
    setHostAnswerIndex(undefined);
  }

  // Verify JWT and Firebase Auth on initial load
  useEffect(() => {
    // 1. Check Firebase Auth State
    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const res = await fetch('/api/auth/firebase-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid: fbUser.uid,
              email: fbUser.email,
              displayName: fbUser.displayName,
              avatar: fbUser.photoURL,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            if (data && data.user) {
              setCurrentUser(data.user);
              setGuestUsername(data.user.username);
              setGuestPlayerId(data.user.id);
              localStorage.setItem('pulsebeat_token', data.token);
              return;
            }
          }
        } catch (err) {
          console.warn('Firebase session sync failed on boot:', err);
        }
      }

      // 2. Check standard JWT if no Firebase user or Firebase sync failed
      const token = localStorage.getItem('pulsebeat_token');
      if (token && token !== 'demo_guest_token') {
        fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data && data.user) {
              setCurrentUser(data.user);
              setGuestUsername(data.user.username);
              setGuestPlayerId(data.user.id);
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      unsubscribeAuth();
    };
  }, []);

  // Connect to WebSocket and subscribe to updates
  useEffect(() => {
    socketClient.connect('PULSE');

    const unsubscribeState = socketClient.onState((updatedState) => {
      setRoomState(updatedState);
      setIsConnected(true);

      // Keep active singer profile in sync if open
      if (activeSingerProfile && updatedState.singerProfiles[activeSingerProfile.id]) {
        setActiveSingerProfile(updatedState.singerProfiles[activeSingerProfile.id]);
      }
    });

    const checkInterval = setInterval(() => {
      setIsConnected(socketClient.isConnected);
    }, 1500);

    const activeId = currentUser?.id || guestPlayerId;
    const activeName = currentUser?.username || guestUsername;
    const activeRole = currentUser?.role || (currentView === 'host' ? 'host' : 'player');

    socketClient.send({
      type: 'JOIN_ROOM',
      payload: {
        roomCode: 'PULSE',
        playerId: activeId,
        username: activeName,
        role: activeRole,
      },
    });

    return () => {
      unsubscribeState();
      clearInterval(checkInterval);
    };
  }, [currentUser, guestPlayerId, guestUsername, currentView, activeSingerProfile]);

  const handleAuthSuccess = (user: User, _token: string) => {
    setCurrentUser(user);
    setGuestUsername(user.username);
    setGuestPlayerId(user.id);
    if (user.role === 'host') {
      setCurrentView('host');
    }
  };

  const handleLogout = async () => {
    try {
      await logOut();
    } catch {}
    localStorage.removeItem('pulsebeat_token');
    localStorage.removeItem('crowdpilot_auth_provider');
    setCurrentUser(null);
  };

  const handleSetGuestUsername = (name: string) => {
    setGuestUsername(name);
    localStorage.setItem('pulsebeat_guest_name', name);
    socketClient.send({
      type: 'JOIN_ROOM',
      payload: {
        roomCode: 'PULSE',
        playerId: currentUser?.id || guestPlayerId,
        username: name,
        role: 'player',
      },
    });
  };

  // --- SINGER PROFILE & BADGES ---
  const handleViewSingerProfile = (singerId: string, singerName: string) => {
    socketClient.send({
      type: 'RECORD_PROFILE_VISIT',
      payload: {
        singerId,
        visitorId: currentUser?.id || guestPlayerId,
      },
    });

    const profile = roomState.singerProfiles[singerId] || {
      id: singerId,
      username: singerName,
      visitsCount: 1,
      followersCount: 0,
      followers: [],
      avatarColor: 'from-fuchsia-600 to-amber-500',
      performances: [],
      badges: [
        { id: 'first_mic', name: 'First Mic', icon: '🎤', tier: 'bronze', description: 'Performed your first karaoke track' },
      ],
    };

    setActiveSingerProfile(profile);
    setIsSingerModalOpen(true);
  };

  const handleToggleFollowSinger = (singerId: string) => {
    socketClient.send({
      type: 'TOGGLE_FOLLOW_SINGER',
      payload: {
        singerId,
        followerId: currentUser?.id || guestPlayerId,
      },
    });
  };

  // --- HOST BROADCAST ANNOUNCEMENTS ---
  const handleSetAnnouncement = (text: string, category: HostAnnouncement['category']) => {
    socketClient.send({
      type: 'SET_ANNOUNCEMENT',
      payload: { text, category },
    });
  };

  const handleClearAnnouncement = () => {
    socketClient.send({
      type: 'CLEAR_ANNOUNCEMENT',
      payload: {},
    });
  };

  // --- CUSTOM FX & MP4 VIDEO DROPS ---
  const handleTriggerCustomFx = (fx: CustomFX) => {
    if (fx.type === 'video') {
      setRoomState((prev) => ({ ...prev, activeVideoFx: fx }));
    }
    socketClient.send({
      type: 'TRIGGER_CUSTOM_FX',
      payload: { fx },
    });
  };

  const handleDismissVideoFx = () => {
    setRoomState((prev) => ({ ...prev, activeVideoFx: null }));
    socketClient.send({
      type: 'DISMISS_VIDEO_FX',
      payload: {},
    });
  };

  const handleAddCustomFx = (fx: CustomFX) => {
    setRoomState((prev) => ({
      ...prev,
      customFxList: [...prev.customFxList, fx],
    }));
    socketClient.send({
      type: 'ADD_CUSTOM_FX',
      payload: { fx },
    });
  };

  const handleDeleteCustomFx = (fxId: string) => {
    setRoomState((prev) => ({
      ...prev,
      customFxList: prev.customFxList.filter((f) => f.id !== fxId),
    }));
    socketClient.send({
      type: 'DELETE_CUSTOM_FX',
      payload: { fxId },
    });
  };

  // --- REAL-TIME AUDIENCE POLL DISPATCHERS ---
  const handleStartPoll = (question: string, options: string[]) => {
    socketClient.send({
      type: 'START_POLL',
      payload: { question, options },
    });
  };

  const handleClosePoll = () => {
    socketClient.send({
      type: 'CLOSE_POLL',
      payload: {},
    });
  };

  const handleClearPoll = () => {
    socketClient.send({
      type: 'CLEAR_POLL',
      payload: {},
    });
  };

  const handleVotePoll = (optionIndex: number) => {
    socketClient.send({
      type: 'VOTE_POLL',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        optionIndex,
      },
    });
  };

  // --- SONG WISHLIST DISPATCHERS ---
  const handleWishlistSubmit = (item: {
    songTitle: string;
    artist: string;
    preferredFormat: 'karaoke' | 'music' | 'any';
    notes?: string;
  }) => {
    socketClient.send({
      type: 'SUBMIT_WISHLIST_REQUEST',
      payload: {
        ...item,
        requestedBy: currentUser?.username || guestUsername,
        requestedById: currentUser?.id || guestPlayerId,
        userRole: (currentUser?.role as any) || 'player',
      },
    });
  };

  const handleWishlistUpvote = (wishlistId: string) => {
    socketClient.send({
      type: 'UPVOTE_WISHLIST',
      payload: {
        wishlistId,
        playerId: currentUser?.id || guestPlayerId,
      },
    });
  };

  const handleTriggerAiWishlistSearch = (wishlistId: string) => {
    socketClient.send({
      type: 'TRIGGER_AI_WISHLIST_SEARCH',
      payload: { wishlistId },
    });
  };

  const handleAcquireWishlistTrack = (wishlistId: string) => {
    socketClient.send({
      type: 'ACQUIRE_WISHLIST_TRACK',
      payload: { wishlistId },
    });
  };

  // --- SOCIAL DISPATCHERS ---
  const handleSocialPost = (post: {
    authorId: string;
    authorName: string;
    authorHandle: string;
    authorRole: 'dj_host' | 'karaoke_performer' | 'fan';
    authorAvatarColor: string;
    content: string;
    type: 'shoutout' | 'set_announcement' | 'performance_clip' | 'song_request_hype';
    songTag?: string;
  }) => {
    socketClient.send({
      type: 'SUBMIT_SOCIAL_POST',
      payload: post,
    });
  };

  const handleLikeSocialPost = (postId: string) => {
    socketClient.send({
      type: 'LIKE_SOCIAL_POST',
      payload: {
        postId,
        userId: currentUser?.id || guestPlayerId,
      },
    });
  };

  // --- AUTOPILOT ENGINE DISPATCHERS ---
  const handleSetAutopilotConfig = (config: Partial<RoomState['autopilotConfig']>) => {
    socketClient.send({
      type: 'SET_AUTOPILOT_CONFIG',
      payload: config,
    });
  };

  const handleSingerConfirmReady = (songId: string) => {
    socketClient.send({
      type: 'SINGER_CONFIRM_READY',
      payload: { songId, playerId: currentUser?.id || guestPlayerId },
    });
  };

  const handleResumePausedSong = (songId: string) => {
    socketClient.send({
      type: 'RESUME_PAUSED_SONG',
      payload: { songId },
    });
  };

  const handleSkipCallingSinger = (songId: string) => {
    socketClient.send({
      type: 'SKIP_CALLING_SINGER',
      payload: { songId },
    });
  };

  const handleSetMicTalkover = (active: boolean) => {
    socketClient.send({
      type: 'SET_MIC_TALKOVER',
      payload: { active },
    });
  };

  const handleAssignSoundPad = (padId: string, assignment: Partial<SoundPadAssignment>) => {
    socketClient.send({
      type: 'ASSIGN_SOUND_PAD',
      payload: { padId, assignment },
    });
  };

  const handleResetSoundPads = () => {
    socketClient.send({
      type: 'RESET_SOUND_PADS',
      payload: {},
    });
  };

  const handleUpdateVirtualHostConfig = (config: Partial<VirtualHostConfig>) => {
    socketClient.send({
      type: 'SET_VIRTUAL_HOST_CONFIG',
      payload: config,
    });
  };

  const handleTriggerVirtualHostCue = (cueType: string, customText?: string) => {
    socketClient.send({
      type: 'TRIGGER_VIRTUAL_HOST_CUE',
      payload: { cueType, customText },
    });
  };

  const handleStartWheelGame = (roundNumber?: number) => {
    socketClient.send({
      type: 'START_WHEEL_GAME',
      payload: { roundNumber },
    });
  };

  const handleChooseWheelSpinner = (singerId?: string) => {
    socketClient.send({
      type: 'CHOOSE_WHEEL_SPINNER',
      payload: { singerId },
    });
  };

  const handleSpinWheel = (initiatedBy: string) => {
    socketClient.send({
      type: 'SPIN_WHEEL',
      payload: { initiatedBy },
    });
  };

  const handleResetWheelGame = (resetNightWinners?: boolean) => {
    socketClient.send({
      type: 'RESET_WHEEL_GAME',
      payload: { resetNightWinners },
    });
  };

  const handleUpdateWheelPrizes = (prizeLadder: WheelPrizeTier[]) => {
    socketClient.send({
      type: 'UPDATE_WHEEL_PRIZES',
      payload: { prizeLadder },
    });
  };

  const handleQuickDjLogin = () => {
    const demoDjUser: User = {
      id: 'user_host_1',
      username: 'DJ Maestro',
      email: 'dj@crowdpilot.live',
      role: 'host',
      createdAt: Date.now(),
      stats: { triviaWins: 12, triviaScore: 4850, songsSung: 8, cheersReceived: 340 },
    };
    setCurrentUser(demoDjUser);
    setGuestUsername('DJ Maestro');
    setGuestPlayerId('user_host_1');
    setCurrentView('host');
    socketClient.send({
      type: 'JOIN_ROOM',
      payload: {
        roomCode: 'PULSE',
        playerId: 'user_host_1',
        username: 'DJ Maestro',
        role: 'host',
      },
    });
  };

  const handleGuestEnter = (nickname: string) => {
    handleSetGuestUsername(nickname);
    setCurrentView('guest');
  };

  // --- ROOM ACTION DISPATCHERS ---
  const handleUpdateSongStatus = (songId: string, status: SongStatus) => {
    socketClient.send({
      type: 'UPDATE_SONG_STATUS',
      payload: { songId, status },
    });
  };

  const handleRemoveSong = (songId: string) => {
    socketClient.send({
      type: 'REMOVE_SONG',
      payload: { songId },
    });
  };

  const handleUpvoteSong = (songId: string) => {
    socketClient.send({
      type: 'UPVOTE_SONG',
      payload: {
        songId,
        playerId: currentUser?.id || guestPlayerId,
      },
    });
  };

  const handleSubmitSong = (
    song: Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'>
  ) => {
    socketClient.send({
      type: 'SUBMIT_SONG',
      payload: {
        ...song,
        singerId: currentUser?.id || guestPlayerId,
      },
    });
  };

  const handleStartTriviaQuestion = (topic?: TriviaTopic, era?: EraTarget, questionId?: string) => {
    setHostAnswerIndex(undefined);
    socketClient.send({
      type: 'START_TRIVIA',
      payload: { topic, era, questionId },
    });
  };

  const handleRevealTriviaAnswer = () => {
    socketClient.send({
      type: 'REVEAL_ANSWER',
      payload: {},
    });
  };

  const handleNextTriviaRound = () => {
    setHostAnswerIndex(undefined);
    socketClient.send({
      type: 'NEXT_ROUND',
      payload: {},
    });
  };

  const handleResetTrivia = () => {
    setHostAnswerIndex(undefined);
    socketClient.send({
      type: 'RESET_TRIVIA',
      payload: {},
    });
  };

  const handleSetMode = (mode: 'mixed' | 'karaoke' | 'trivia') => {
    socketClient.send({
      type: 'SET_MODE',
      payload: { mode },
    });
  };

  const handleSelectTriviaAnswer = (optionIndex: number, timeElapsedMs: number) => {
    if (!roomState.triviaState.currentQuestion) return;
    setHostAnswerIndex(optionIndex);
    socketClient.send({
      type: 'SUBMIT_ANSWER',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        username: currentUser?.username || guestUsername,
        questionId: roomState.triviaState.currentQuestion.id,
        optionIndex,
        timeElapsedMs,
      },
    });
  };

  const handleSendReaction = (emoji: string) => {
    socketClient.send({
      type: 'SEND_REACTION',
      payload: {
        emoji,
        sender: currentUser?.username || guestUsername,
      },
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-950 text-neutral-100">
      {/* Top Navigation */}
      <Navbar
        currentView={currentView}
        onChangeView={setCurrentView}
        isConnected={isConnected}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      {/* Main Multi-Console Body */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        {currentView === 'landing' && (
          <LandingPage
            onSelectView={setCurrentView}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onGuestEnter={handleGuestEnter}
            onQuickDjLogin={handleQuickDjLogin}
          />
        )}

        {currentView === 'host' && (
          <HostConsole
            roomState={roomState}
            currentUser={currentUser}
            onUpdateSongStatus={handleUpdateSongStatus}
            onRemoveSong={handleRemoveSong}
            onUpvoteSong={handleUpvoteSong}
            onSubmitSong={handleSubmitSong}
            onStartTriviaQuestion={handleStartTriviaQuestion}
            onRevealTriviaAnswer={handleRevealTriviaAnswer}
            onNextTriviaRound={handleNextTriviaRound}
            onResetTrivia={handleResetTrivia}
            onSetMode={handleSetMode}
            onSelectTriviaAnswer={handleSelectTriviaAnswer}
            hostAnswerIndex={hostAnswerIndex}
            onSetAnnouncement={handleSetAnnouncement}
            onClearAnnouncement={handleClearAnnouncement}
            onViewSingerProfile={handleViewSingerProfile}
            onTriggerCustomFx={handleTriggerCustomFx}
            onAddCustomFx={handleAddCustomFx}
            onDeleteCustomFx={handleDeleteCustomFx}
            onStartPoll={handleStartPoll}
            onClosePoll={handleClosePoll}
            onClearPoll={handleClearPoll}
            onUpvoteWishlist={handleWishlistUpvote}
            onTriggerAiWishlistSearch={handleTriggerAiWishlistSearch}
            onAcquireWishlistTrack={handleAcquireWishlistTrack}
            onSubmitWishlist={handleWishlistSubmit}
            onSetAutopilotConfig={handleSetAutopilotConfig}
            onSingerConfirmReady={handleSingerConfirmReady}
            onResumePausedSong={handleResumePausedSong}
            onSkipCallingSinger={handleSkipCallingSinger}
            onSetMicTalkover={handleSetMicTalkover}
            onAssignSoundPad={handleAssignSoundPad}
            onResetSoundPads={handleResetSoundPads}
            onUpdateVirtualHostConfig={handleUpdateVirtualHostConfig}
            onTriggerVirtualHostCue={handleTriggerVirtualHostCue}
            onStartWheelGame={handleStartWheelGame}
            onChooseWheelSpinner={handleChooseWheelSpinner}
            onSpinWheel={handleSpinWheel}
            onResetWheelGame={handleResetWheelGame}
            onUpdateWheelPrizes={handleUpdateWheelPrizes}
          />
        )}

        {currentView === 'stage' && (
          <StageDisplay
            roomState={roomState}
            onTriggerReaction={handleSendReaction}
          />
        )}

        {currentView === 'guest' && (
          <GuestMobileConsole
            roomState={roomState}
            currentUser={currentUser}
            guestPlayerId={currentUser?.id || guestPlayerId}
            guestUsername={currentUser?.username || guestUsername}
            onSetGuestUsername={handleSetGuestUsername}
            onSelectTriviaAnswer={handleSelectTriviaAnswer}
            onUpvoteSong={handleUpvoteSong}
            onSubmitSong={handleSubmitSong}
            onSendReaction={handleSendReaction}
            onViewSingerProfile={handleViewSingerProfile}
            onVotePoll={handleVotePoll}
            onSubmitWishlist={handleWishlistSubmit}
            onUpvoteWishlist={handleWishlistUpvote}
            onTriggerAiSearch={handleTriggerAiWishlistSearch}
            onSingerConfirmReady={handleSingerConfirmReady}
            onResumePausedSong={handleResumePausedSong}
            onSkipCallingSinger={handleSkipCallingSinger}
            onSpinWheel={handleSpinWheel}
          />
        )}

        {currentView === 'social' && (
          <SocialHub
            posts={roomState.socialPosts || []}
            currentUser={currentUser}
            currentUserId={currentUser?.id || guestPlayerId}
            currentUsername={currentUser?.username || guestUsername}
            onPostMessage={handleSocialPost}
            onLikePost={handleLikeSocialPost}
            onViewSingerProfile={handleViewSingerProfile}
          />
        )}
      </main>

      {/* VISUAL POP-UP SCREEN FOR MP4 VIDEO DROPS */}
      <VideoFxOverlay
        fx={roomState.activeVideoFx}
        onDismiss={handleDismissVideoFx}
        isHost={currentView === 'host'}
      />

      {/* Bottom Footer Information */}
      <footer className="border-t border-neutral-900 bg-neutral-950/70 py-4 text-xs text-neutral-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>CrowdPilot Live v3.2 • Dual-Deck DJ Mixer, Karaoke Stems, Video Drops &amp; Crowd Trivia</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-neutral-400">
            <span>🎬 MP4 Video Stinger Pop-ups</span>
            <span>🎵 Custom WAV &amp; MP3 Uploads</span>
            <span>🔒 AES-256-GCM Encrypted Storage</span>
          </div>
        </div>
      </footer>

      {/* Singer Profile & Badges Modal */}
      <SingerProfileModal
        isOpen={isSingerModalOpen}
        onClose={() => setIsSingerModalOpen(false)}
        profile={activeSingerProfile}
        currentUserId={currentUser?.id || guestPlayerId}
        onToggleFollow={handleToggleFollowSinger}
      />

      {/* Sign In / Sign Up Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
