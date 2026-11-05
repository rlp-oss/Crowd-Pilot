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
  CompetitionStatus,
  CompetitionPrize,
  MonthlyPrize,
  Venue,
  VenuePromotion,
  VenueSinger,
  VenueSong,
  HostSubscriptionTier,
  HostSubscriptionStatus,
  BalloonPrize,
  SpeedTrapQuestionType,
  SpeedTrapSong,
  HostWebcamConfig,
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
import { VenueManagerModal } from './components/VenueManagerModal';
import { AiSystemExpertModal } from './components/AiSystemExpertModal';
import { SubscriptionModal } from './components/SubscriptionModal';
import { LicensingGuideModal } from './components/LicensingGuideModal';
import { ComplianceModal } from './components/ComplianceModal';
import { PromotionsReceiptModal } from './components/PromotionsReceiptModal';
import { HostSidebarMenu } from './components/HostSidebarMenu';
import { RackPresetId, PRESET_RACKS } from './types/rack';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { MUSIC_BINGO_THEMES } from './data/musicBingoCatalog';
import { TRIVIA_DATABASE } from './data/triviaPacks';
import { INITIAL_SPEED_TRAP_SONGS } from './data/speedTrapSongs';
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
    enabled: false,
    songsBeforeTrivia: 2,
    songsBeforeAd: 3,
    songsCompletedSinceTrivia: 0,
    songsCompletedSinceAd: 0,
    readyTimeoutSec: 60,
    pauseLimitMinutes: 10,
    backgroundMusicPlaying: false,
    backgroundGenre: 'lounge',
    activePlaylistName: '🔥 Peak Energy Party Starters',
    sidechainMicActive: false,
    talkoverDuckingActive: false,
    duckingAmountPercent: 80,
    fadeOutDurationSec: 4,
    statusMessage: 'Autopilot idle • Manual DJ control active',
    virtualHost: {
      enabled: false,
      voicePersona: 'hype_mc',
      voiceName: 'Puck',
      speakOnSingerCall: false,
      speakOnSongStart: false,
      speakOnSongEnd: false,
      speakOnTriviaStart: false,
      speakOnAdBreak: false,
      useLyriaStingers: false,
      lastAnnouncementText: 'Welcome to CrowdPilot Live.',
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
  monthlyChampionship: {
    currentMonth: 'October 2026',
    endsAt: Date.now() + 1000 * 3600 * 24 * 4,
    rulesSummary: 'Monthly points accumulate from Trivia rapid speed answers, streak combos, and Karaoke Competition rankings. Top 3 overall performers at midnight on the last day of each month receive official venue cash payouts, VIP awards, and permanent entry in the CrowdPilot Hall of Fame!',
    sponsorName: 'CrowdPilot Arena & Soundstage',
    lastUpdated: Date.now(),
    prizes: [
      {
        rank: 1,
        title: '👑 1st Place Monthly Grand Champion',
        reward: '$250 Cash Payout + 1-Year VIP Lounge Pass + Custom Gold Trophy Plaque',
        valueEstimate: '$450 Total Value',
        badge: 'Hall of Fame Champion',
        color: 'from-amber-400 via-yellow-500 to-amber-600',
        icon: '🏆',
        description: 'Cold cash payment at the DJ booth + permanent engraved plaque in the venue Hall of Fame',
      },
      {
        rank: 2,
        title: '🥈 2nd Place Silver Medalist',
        reward: '$100 Venue Tab Credit + Official CrowdPilot Embroidered Merch Pack',
        valueEstimate: '$180 Value',
        badge: 'Silver Headliner',
        color: 'from-slate-300 via-neutral-400 to-zinc-500',
        icon: '🥈',
        description: '$100 food & beverage tab valid any night + custom tournament hoodie',
      },
      {
        rank: 3,
        title: '🥉 3rd Place Bronze Star',
        reward: '$50 Venue Tab Credit + VIP Priority Queue Pass',
        valueEstimate: '$75 Value',
        badge: 'Bronze Performer',
        color: 'from-amber-700 via-amber-800 to-yellow-900',
        icon: '🥉',
        description: '$50 beverage tab + front-of-line skip pass for all karaoke nights next month',
      },
    ],
    monthlyLeaderboard: [
      { userId: 'player_alex', username: 'Alex River', avatarSeed: 'alex', role: 'player', monthlyPoints: 3480, triviaWins: 9, contestsWon: 2, rank: 1, isLeader: true, streakHigh: 6 },
      { userId: 'player_sam', username: 'Sam Parker', avatarSeed: 'sam', role: 'player', monthlyPoints: 2950, triviaWins: 7, contestsWon: 1, rank: 2, isLeader: false, streakHigh: 5 },
      { userId: 'player_jordan', username: 'Jordan Lee', avatarSeed: 'jordan', role: 'player', monthlyPoints: 2410, triviaWins: 5, contestsWon: 1, rank: 3, isLeader: false, streakHigh: 4 },
      { userId: 'player_taylor', username: 'Taylor M', avatarSeed: 'taylor', role: 'player', monthlyPoints: 1890, triviaWins: 3, contestsWon: 0, rank: 4, isLeader: false, streakHigh: 4 },
      { userId: 'player_casey', username: 'Casey Morgan', avatarSeed: 'casey', role: 'player', monthlyPoints: 1540, triviaWins: 2, contestsWon: 0, rank: 5, isLeader: false, streakHigh: 3 },
      { userId: 'player_riley', username: 'Riley Brooks', avatarSeed: 'riley', role: 'player', monthlyPoints: 1220, triviaWins: 1, contestsWon: 0, rank: 6, isLeader: false, streakHigh: 2 },
    ],
    pastChampions: [
      { month: 'September 2026', winnerName: 'Jordan Lee', winnerId: 'player_jordan', totalPoints: 8420, prizeAwarded: '$250 Cash + Hall of Fame Plaque', badge: 'Sept ’26 Champion' },
      { month: 'August 2026', winnerName: 'Alex River', winnerId: 'player_alex', totalPoints: 7950, prizeAwarded: '$250 Cash + Hall of Fame Plaque', badge: 'Aug ’26 Champion' },
      { month: 'July 2026', winnerName: 'Taylor M', winnerId: 'player_taylor', totalPoints: 7120, prizeAwarded: '$250 Cash + Hall of Fame Plaque', badge: 'July ’26 Champion' },
    ],
  },
  karaokeCompetition: {
    id: 'contest_autumn_2026',
    title: '🎤 CrowdPilot Live Vocal Showcase & Championship',
    status: 'idle',
    currentRoundIndex: 0,
    rounds: [
      {
        roundNumber: 1,
        name: 'Round 1: Open Auditions & Crowd Knockouts',
        vocalGenre: 'Pop & Dance Anthems',
        description: 'All 6 contestants perform 90-second showcases in the Pop & Dance genre. Top 4 advance based on 60% Judges + 40% Anonymous Crowd vote.',
        timeLimitSec: 90,
        advanceCount: 4,
        status: 'pending',
      },
      {
        roundNumber: 2,
        name: 'Round 2: Genre Showdown (Semi-Finals)',
        vocalGenre: '80s Rock & Power Ballads',
        description: '4 semi-finalists belt out classic rock power anthems. Top 2 advance to the Head-to-Head Finale.',
        timeLimitSec: 120,
        advanceCount: 2,
        status: 'pending',
      },
      {
        roundNumber: 3,
        name: 'Round 3: Grand Championship Finale',
        vocalGenre: 'R&B / Soul Anthems or Free Choice',
        description: 'Final 2 contestants perform full showstopper tracks. Crowd and Judges determine the Grand Vocal Champion of the night!',
        timeLimitSec: 180,
        advanceCount: 1,
        status: 'pending',
      },
    ],
    availableGenres: [
      'Pop & Dance Anthems',
      '80s Rock & Power Ballads',
      'R&B / Soul Anthems',
      'Country Classics',
      'Hip-Hop / Rap Flow',
      'Broadway & Showtunes',
      'Alternative & Indie Rock',
      'Open / Free Choice',
    ],
    contestants: [
      {
        id: 'c_alex',
        singerId: 'player_alex',
        singerName: 'Alex River',
        avatarSeed: 'alex',
        songTitle: 'Rolling in the Deep',
        artist: 'Adele',
        vocalGenre: 'Pop & Dance Anthems',
        roundNumber: 1,
        status: 'registered',
        crowdRatings: { voter_1: 9, voter_2: 8, voter_3: 9 },
        crowdScoreAverage: 8.7,
        crowdVotesCount: 3,
        judgeScores: {
          judge_1: { pitch: 9, tone: 9, stagePresence: 8, songChoice: 9, average: 8.8, comments: 'Powerful vibrato and control!', submittedAt: Date.now() - 600000 },
        },
        judgeScoreAverage: 8.8,
        finalCombinedScore: 87.6,
      },
      {
        id: 'c_sam',
        singerId: 'player_sam',
        singerName: 'Sam Parker',
        avatarSeed: 'sam',
        songTitle: 'I Want It That Way',
        artist: 'Backstreet Boys',
        vocalGenre: 'Pop & Dance Anthems',
        roundNumber: 1,
        status: 'registered',
        crowdRatings: { voter_1: 8, voter_2: 8 },
        crowdScoreAverage: 8.0,
        crowdVotesCount: 2,
        judgeScores: {
          judge_1: { pitch: 8, tone: 8, stagePresence: 9, songChoice: 8, average: 8.3, comments: 'Awesome crowd engagement!', submittedAt: Date.now() - 500000 },
        },
        judgeScoreAverage: 8.3,
        finalCombinedScore: 81.8,
      },
      {
        id: 'c_jordan',
        singerId: 'player_jordan',
        singerName: 'Jordan Lee',
        avatarSeed: 'jordan',
        songTitle: 'Cruel Summer',
        artist: 'Taylor Swift',
        vocalGenre: 'Pop & Dance Anthems',
        roundNumber: 1,
        status: 'registered',
        crowdRatings: { voter_1: 9, voter_2: 9 },
        crowdScoreAverage: 9.0,
        crowdVotesCount: 2,
        judgeScores: {
          judge_1: { pitch: 8, tone: 9, stagePresence: 9, songChoice: 9, average: 8.8, comments: 'Chorus was electric!', submittedAt: Date.now() - 400000 },
        },
        judgeScoreAverage: 8.8,
        finalCombinedScore: 88.8,
      },
    ],
    currentPerformerId: 'c_alex',
    judges: [
      { id: 'judge_1', judgeNumber: 1, name: 'DJ Maestro', title: 'Head Producer & DJ Host', isAssigned: true, assignedUsername: 'DJ Maestro' },
      { id: 'judge_2', judgeNumber: 2, name: 'Judge #2 (Vocal Coach)', title: 'Pitch & Harmonic Precision', isAssigned: false },
      { id: 'judge_3', judgeNumber: 3, name: 'Judge #3 (Stage Presence)', title: 'Showmanship & Crowd Energy', isAssigned: false },
      { id: 'judge_4', judgeNumber: 4, name: 'Judge #4 (Guest Celebrity)', title: 'Tone & Phrasing Style', isAssigned: false },
      { id: 'judge_5', judgeNumber: 5, name: 'Judge #5 (VIP Critic)', title: 'Song Choice & Originality', isAssigned: false },
    ],
    scoringWeight: {
      judgePercent: 60,
      crowdPercent: 40,
    },
    prizes: [
      { place: 1, title: '🏆 1st Place Grand Vocal Champion', reward: '$200 Cash Payout + Gold Micro Trophy + 1 Month VIP Queue Pass', valueEstimate: '$320 Value', icon: '🏆', color: 'from-amber-400 to-yellow-600' },
      { place: 2, title: '🥈 2nd Place Silver Vocalist', reward: '$80 Bar Tab + Official CrowdPilot Merch Hoodie', valueEstimate: '$140 Value', icon: '🥈', color: 'from-slate-300 to-neutral-400' },
      { place: 3, title: '🥉 3rd Place Bronze Star', reward: '$40 Bar Tab + Free Cocktail Pitcher', valueEstimate: '$65 Value', icon: '🥉', color: 'from-amber-700 to-amber-900' },
      { place: 4, title: '👑 Crowd Favorite Award', reward: '$50 Venue Credit (Determined by Highest Audience Rating)', valueEstimate: '$50 Value', icon: '⭐', color: 'from-cyan-400 to-blue-500' },
    ],
    rules: {
      text: `# 🏆 CROWDPILOT OFFICIAL VOCAL CHAMPIONSHIP RULES

1. **SCORING STRUCTURE (100-Point Scale):**
   - **60% Official Judges Score (Max 60 pts):** Up to 5 assigned judges evaluate pitch accuracy, vocal tone, stage presence, and song choice (1–10 rubric).
   - **40% Anonymous Crowd Poll (Max 40 pts):** All connected audience members rate 1–10 stars via their mobile consoles in real-time. Identities are strictly anonymous!

2. **TOURNAMENT ROUNDS & ADVANCEMENT:**
   - **Round 1 (Auditions):** Performers sing 90s showcases in the active vocal genre. Top 4 contestants advance.
   - **Round 2 (Semi-Finals):** 4 contestants showdown in genre-specific anthems. Top 2 advance.
   - **Round 3 (Championship Finale):** Head-to-head battle. Crowned winner receives 1st place cash payout!

3. **MONTHLY POINTS BONUS:**
   - Scores from tonight's competition feed directly into your **Monthly Championship Points**!

4. **VENUE CODE OF CONDUCT:**
   - All singers must be on deck when summoned by the DJ Host or Virtual MC. Have fun and bring the energy!`,
      lastGeneratedAt: Date.now(),
      sharedWithEntrants: true,
      version: 1,
    },
    lastUpdated: Date.now(),
  },
  balloonGameState: {
    id: 'balloon_game_active',
    status: 'idle',
    contestantId: null,
    contestantName: '',
    chosenBalloonId: null,
    tradedBalloonId: null,
    tradedBalloonPrize: null,
    currentPointOffer: 0,
    barterCount: 0,
    keepCount: 0,
    tradeCount: 0,
    maxBarters: 3,
    maxKeeps: 3,
    maxTrades: 1,
    finalPrize: null,
    finalPointsWon: null,
    acceptedOffer: false,
    crowdRevealedPrize: null,
    showAnswerKeyToHost: false,
    balloons: [
      { id: 'b_1', number: 1, colorId: 'red', colorName: 'Ruby Red', colorHex: '#EF4444', hexColor: '#EF4444', glowHex: '#EF444488', prizeName: 'Free House Cocktail / Craft Beer Ticket', prizeValueEstimate: '$10 Value', pointEquivalent: 200, points: 200, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_2', number: 2, colorId: 'blue', colorName: 'Electric Blue', colorHex: '#3B82F6', hexColor: '#3B82F6', glowHex: '#3B82F688', prizeName: 'Loaded Kitchen Appetizer Platter', prizeValueEstimate: '$18 Value', pointEquivalent: 350, points: 350, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_3', number: 3, colorId: 'gold', colorName: 'Sunburst Gold', colorHex: '#EAB308', hexColor: '#EAB308', glowHex: '#EAB30888', prizeName: '👑 $100 Venue Bar Tab & VIP Pass', prizeValueEstimate: '$120 Value', pointEquivalent: 2000, points: 2000, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_4', number: 4, colorId: 'green', colorName: 'Emerald Green', colorHex: '#10B981', hexColor: '#10B981', glowHex: '#10B98188', prizeName: 'VIP Priority Song Queue Pass', prizeValueEstimate: '$15 Value', pointEquivalent: 250, points: 250, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_5', number: 5, colorId: 'pink', colorName: 'Hot Pink', colorHex: '#EC4899', hexColor: '#EC4899', glowHex: '#EC489988', prizeName: 'CrowdPilot Official Live Performer Hoodie', prizeValueEstimate: '$40 Value', pointEquivalent: 600, points: 600, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_6', number: 6, colorId: 'purple', colorName: 'Royal Purple', colorHex: '#8B5CF6', hexColor: '#8B5CF6', glowHex: '#8B5CF688', prizeName: 'Guest DJ Sound FX Booth Takeover', prizeValueEstimate: '$30 Value', pointEquivalent: 500, points: 500, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_7', number: 7, colorId: 'teal', colorName: 'Cyan Teal', colorHex: '#06B6D4', hexColor: '#06B6D4', glowHex: '#06B6D488', prizeName: '$25 Venue Food & Drink Voucher', prizeValueEstimate: '$25 Value', pointEquivalent: 400, points: 400, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_8', number: 8, colorId: 'orange', colorName: 'Sunset Orange', colorHex: '#F97316', hexColor: '#F97316', glowHex: '#F9731688', prizeName: 'Two Free Shot Glasses & Glow Lanyard', prizeValueEstimate: '$12 Value', pointEquivalent: 150, points: 150, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_9', number: 9, colorId: 'lime', colorName: 'Neon Lime', colorHex: '#84CC16', hexColor: '#84CC16', glowHex: '#84CC1688', prizeName: 'Reserved VIP Table & Champagne Bucket', prizeValueEstimate: '$75 Value', pointEquivalent: 1200, points: 1200, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_10', number: 10, colorId: 'silver', colorName: 'Pearl Silver', colorHex: '#CBD5E1', hexColor: '#CBD5E1', glowHex: '#CBD5E188', prizeName: 'Double Points Multiplier for Entire Month', prizeValueEstimate: '$50 Value', pointEquivalent: 800, points: 800, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_11', number: 11, colorId: 'magenta', colorName: 'Electric Magenta', colorHex: '#D946EF', hexColor: '#D946EF', glowHex: '#D946EF88', prizeName: '$50 Cold Cash DJ Handshake Payout', prizeValueEstimate: '$50 Cash', pointEquivalent: 1500, points: 1500, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
      { id: 'b_12', number: 12, colorId: 'amber', colorName: 'Amber Bronze', colorHex: '#D97706', hexColor: '#D97706', glowHex: '#D9770688', prizeName: 'Mystery Venue Prize Box & Signed Mic', prizeValueEstimate: '$45 Value', pointEquivalent: 700, points: 700, isRevealedToCrowd: false, isPopped: false, isChosen: false, isTraded: false },
    ],
    lastActionMessage: 'Game ready to start! Choose a contestant to select their lucky balloon!',
    actionHistory: [],
    lastUpdated: Date.now(),
  },
  speedTrapState: {
    id: 'speed_trap_active',
    status: 'idle',
    roundNumber: 1,
    totalRounds: 4,
    isFinalRound: false,
    currentSongIndex: 0,
    currentSong: INITIAL_SPEED_TRAP_SONGS[0],
    currentQuestionType: 'song_title',
    currentQuestionOptions: INITIAL_SPEED_TRAP_SONGS[0].songTitleOptions,
    correctAnswer: INITIAL_SPEED_TRAP_SONGS[0].songTitle,
    startedAt: 0,
    endsAt: 0,
    durationSec: 10,
    startingPoints: 5000,
    decayPerSecond: 500,
    submissions: [],
    teams: [],
    playerScores: {},
    songCatalog: INITIAL_SPEED_TRAP_SONGS,
    lastUpdated: Date.now(),
  },
  musicBingoState: {
    id: 'music_bingo_active',
    status: 'idle',
    roundNumber: 1,
    totalRounds: 5,
    currentTheme: MUSIC_BINGO_THEMES[0],
    availableThemes: MUSIC_BINGO_THEMES,
    calledSongs: [],
    currentSong: null,
    extraCardCostPoints: 200,
    cards: {},
    claims: [],
    roundWinners: [],
    lastUpdated: Date.now(),
  },
  promotionsReceipts: [],
  hostWebcamConfig: {
    enabled: false,
    sourceType: 'usb_webcam',
    isMirrored: true,
    displayMode: 'pip_corner',
    pipPosition: 'bottom_right',
    pipSize: 'medium',
    opacity: 1.0,
    aspectRatio: '16:9',
    resolution: '720p',
    frameRate: 30,
    isObsDetected: false,
    activeFilter: 'none',
    audioMuted: true,
    broadcastToAudience: true,
    broadcastToGuests: true,
  },
};

export default function App() {
  const [isPopoutMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('popout') === 'true' || params.get('stage') === 'true';
    }
    return false;
  });

  const [currentView, setCurrentView] = useState<ClientConsoleView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlView = params.get('view');
      const isPopout = params.get('popout') === 'true' || params.get('stage') === 'true';
      if (urlView === 'stage' || isPopout || window.location.pathname === '/stage') {
        return 'stage';
      }
      if (urlView === 'landing') return 'landing';
      if (urlView === 'guest') return 'guest';
      if (urlView === 'social') return 'social';
      if (urlView === 'host') return 'host';
    }
    return 'host';
  });

  const [roomState, setRoomState] = useState<RoomState>(defaultRoomState);
  const [isConnected, setIsConnected] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Singer Profile Modal state
  const [activeSingerProfile, setActiveSingerProfile] = useState<SingerProfile | null>(null);
  const [isSingerModalOpen, setIsSingerModalOpen] = useState(false);

  // Venue Manager & AI Expert Modal state
  const [isVenueModalOpen, setIsVenueModalOpen] = useState(false);
  const [isAiExpertModalOpen, setIsAiExpertModalOpen] = useState(false);
  const [hostConsoleTab, setHostConsoleTab] = useState<string>('overview');

  // Host Subscription & Licensing state
  const [currentSubscription, setCurrentSubscription] = useState<HostSubscriptionStatus>({
    active: true,
    tier: 'pro_dj',
    tierName: 'Pro DJ & Karaoke Host',
    price: '$49.99',
    billingPeriod: 'per month',
    expiresAt: Date.now() + 1000 * 3600 * 24 * 30,
    startedAt: Date.now(),
    isTrial: true,
    stripeEmail: 'codygermain032@gmail.com',
  });
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [isLicensingModalOpen, setIsLicensingModalOpen] = useState(false);
  const [isPromotionsModalOpen, setIsPromotionsModalOpen] = useState(false);
  const [complianceModalTab, setComplianceModalTab] = useState<'terms' | 'privacy' | 'music_disclaimer' | 'cookies' | null>(null);

  // Persistent Host Sidebar & Preset State
  const [isHostSidebarVisible, setIsHostSidebarVisible] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('crowdpilot_host_sidebar_visible');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true; // Default visible for instant access
  });

  const handleToggleHostSidebar = () => {
    setIsHostSidebarVisible((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('crowdpilot_host_sidebar_visible', String(next));
      } catch {}
      return next;
    });
  };

  const [activeHostPreset, setActiveHostPreset] = useState<RackPresetId>(() => {
    try {
      const saved = localStorage.getItem('crowdpilot_rack_preset');
      if (saved && ['karaoke', 'karaoke_gameshow', 'dj', 'dj_gameshow', 'gameshow', 'custom'].includes(saved)) {
        return saved as RackPresetId;
      }
    } catch {}
    return 'karaoke';
  });

  // Host Console Audio & Game Modal States (connected with sidebar checkboxes)
  const [isAmbientModalOpen, setIsAmbientModalOpen] = useState(false);
  const [isAuditionModalOpen, setIsAuditionModalOpen] = useState(false);
  const [isMidiModalOpen, setIsMidiModalOpen] = useState(false);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isWishlistModalOpen, setIsWishlistModalOpen] = useState(false);
  const [isMonthlyModalOpen, setIsMonthlyModalOpen] = useState(false);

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

  // Fetch Host Subscription Status
  useEffect(() => {
    fetch('/api/stripe/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.subscription) {
          setCurrentSubscription(data.subscription);
        }
      })
      .catch(() => {});
  }, [currentUser]);

  const handleActivatePass = async (tier: HostSubscriptionTier, isTrial?: boolean) => {
    try {
      const res = await fetch('/api/stripe/activate-pass', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier, isTrial, userId: currentUser?.id }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.subscription) {
          setCurrentSubscription(data.subscription);
        }
      }
    } catch (err) {
      console.warn('Failed to activate host pass:', err);
    }
  };

  const handleApplyRetentionDiscount = (months: number = 3, discountPercent: number = 50) => {
    const discountedPrice = currentSubscription.tier === 'business_venue' ? '$74.50' : '$24.99';
    const now = Date.now();
    const durationMs = 1000 * 3600 * 24 * 30 * months;
    setCurrentSubscription((prev) => ({
      ...prev,
      active: true,
      price: discountedPrice,
      billingPeriod: `per month for ${months} months`,
      expiresAt: now + durationMs,
      discountApplied: true,
      discountPercent,
      discountMonthsRemaining: months,
      discountExpiresAt: now + durationMs,
      originalPrice: prev.price,
    }));
  };

  const handleClaimFreeMonth = (months: number, newExpiry?: number) => {
    const extensionMs = months * 1000 * 3600 * 24 * 30;
    setCurrentSubscription((prev) => {
      const now = Date.now();
      const base = prev.active && prev.expiresAt > now ? prev.expiresAt : now;
      const targetExpiry = newExpiry || (base + extensionMs);
      return {
        ...prev,
        active: true,
        tier: prev.tier === 'none' ? 'pro_dj' : prev.tier,
        tierName: prev.tier === 'none' ? 'Pro DJ (Referral Free Month)' : `${prev.tierName} (+${months} Free Month${months > 1 ? 's' : ''})`,
        price: '$0.00 (Referral Credit)',
        expiresAt: targetExpiry,
        freeMonthsClaimed: (prev.freeMonthsClaimed || 0) + months,
      };
    });
  };

  const handleUnsubscribe = (reasons: string[], feedback: string) => {
    setCurrentSubscription((prev) => ({
      ...prev,
      active: false,
      tier: 'none',
      tierName: 'Unsubscribed / Free Tier',
      price: '$0.00',
      cancelledAt: Date.now(),
      cancellationReason: reasons.join('; '),
    }));
  };

  // Check for Magic QR claim parameter: ?claim=CP-XXXX or referral code: ?ref=CODE
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const refCode = urlParams.get('ref');
    if (refCode) {
      localStorage.setItem('crowdpilot_referral_code', refCode.trim().toUpperCase());
    }
    const claimCode = urlParams.get('claim');
    if (claimCode) {
      fetch('/api/singers/claim-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: claimCode.trim().toUpperCase(),
          userId: guestPlayerId,
          guestName: guestUsername,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.profile) {
            localStorage.setItem('crowdpilot_linked_singer_code', data.profile.activationCode || claimCode.trim().toUpperCase());
            localStorage.setItem('pulsebeat_guest_name', data.profile.username);
            setGuestUsername(data.profile.username);
            setCurrentView('guest');
          }
        })
        .catch(console.error);
    }
  }, [guestPlayerId, guestUsername]);

  const handleSaveSingerProfiles = (updatedProfiles: Record<string, SingerProfile>) => {
    socketClient.send({
      type: 'MIGRATE_SINGER_PROFILES',
      payload: {
        records: Object.values(updatedProfiles).flatMap((p) =>
          p.performances.map((perf) => ({
            singerName: p.username,
            songTitle: perf.songTitle,
            artist: perf.artist,
            keyShift: perf.keyShift,
            location: perf.location || p.location,
            date: perf.performedAt,
          }))
        ),
        softwarePreset: 'compuhost',
        fallbackVenue: roomState.activeVenue?.name || 'Main Venue',
      },
    });
  };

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

  const handleStartWheelGame = (roundNumber?: number, isFinalRound?: boolean) => {
    const cleanRound = typeof roundNumber === 'number' ? roundNumber : undefined;
    const cleanFinal = typeof isFinalRound === 'boolean' ? isFinalRound : undefined;
    socketClient.send({
      type: 'START_WHEEL_GAME',
      payload: { roundNumber: cleanRound, isFinalRound: cleanFinal },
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

  // --- 12 VIRTUAL BALLOONS GAME HANDLERS ---
  const handleStartBalloonGame = (contestantId?: string, contestantName?: string) => {
    socketClient.send({
      type: 'START_BALLOON_GAME',
      payload: { contestantId, contestantName },
    });
  };

  const handleSelectBalloonContestant = (contestantId: string, contestantName: string) => {
    socketClient.send({
      type: 'SELECT_BALLOON_CONTESTANT',
      payload: { contestantId, contestantName },
    });
  };

  const handleChooseBalloon = (balloonId: string) => {
    socketClient.send({
      type: 'CHOOSE_BALLOON',
      payload: { balloonId },
    });
  };

  const handleOfferBalloonBarter = (points: number) => {
    socketClient.send({
      type: 'OFFER_BALLOON_BARTER',
      payload: { points },
    });
  };

  const handleAcceptBalloonBarter = () => {
    socketClient.send({
      type: 'ACCEPT_BALLOON_BARTER',
      payload: {},
    });
  };

  const handleKeepBalloon = () => {
    socketClient.send({
      type: 'KEEP_BALLOON',
      payload: {},
    });
  };

  const handleTradeBalloon = (newBalloonId: string) => {
    socketClient.send({
      type: 'TRADE_BALLOON',
      payload: { newBalloonId },
    });
  };

  const handleRevealFinalBalloon = () => {
    socketClient.send({
      type: 'REVEAL_FINAL_BALLOON',
      payload: {},
    });
  };

  const handleUpdateBalloonPrizes = (prizes: BalloonPrize[]) => {
    socketClient.send({
      type: 'UPDATE_BALLOON_PRIZES',
      payload: { prizes },
    });
  };

  const handleResetBalloonGame = () => {
    socketClient.send({
      type: 'RESET_BALLOON_GAME',
      payload: {},
    });
  };

  // --- SPEED TRAP GAME ENGINE DISPATCHERS ---
  const handleStartSpeedTrapRound = (roundNumber?: number, isFinalRound?: boolean, songId?: string) => {
    socketClient.send({
      type: 'START_SPEED_TRAP_ROUND',
      payload: { roundNumber, isFinalRound, songId },
    });
  };

  const handleStartSpeedTrapQuestion = (questionType: SpeedTrapQuestionType) => {
    socketClient.send({
      type: 'START_SPEED_TRAP_QUESTION',
      payload: { questionType },
    });
  };

  const handleSubmitSpeedTrapAnswer = (
    questionType: SpeedTrapQuestionType,
    selectedOption: string | number,
    timeElapsedMs: number
  ) => {
    socketClient.send({
      type: 'SUBMIT_SPEED_TRAP_ANSWER',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        username: currentUser?.username || guestUsername,
        questionType,
        selectedOption,
        timeElapsedMs,
      },
    });
  };

  const handleRevealSpeedTrapAnswer = () => {
    socketClient.send({
      type: 'REVEAL_SPEED_TRAP_ANSWER',
      payload: {},
    });
  };

  const handleNextSpeedTrapQuestion = () => {
    socketClient.send({
      type: 'NEXT_SPEED_TRAP_QUESTION',
      payload: {},
    });
  };

  const handleAdvanceSpeedTrapRound = (nextRoundNumber?: number, isFinalRound?: boolean) => {
    socketClient.send({
      type: 'ADVANCE_SPEED_TRAP_ROUND',
      payload: { nextRoundNumber, isFinalRound },
    });
  };

  const handleResetSpeedTrapGame = () => {
    socketClient.send({
      type: 'RESET_SPEED_TRAP_GAME',
      payload: {},
    });
  };

  const handleCreateSpeedTrapTeam = (teamName: string, tableNumber?: string) => {
    socketClient.send({
      type: 'CREATE_SPEED_TRAP_TEAM',
      payload: {
        creatorId: currentUser?.id || guestPlayerId,
        creatorName: currentUser?.username || guestUsername,
        username: currentUser?.username || guestUsername,
        teamName,
        tableNumber,
      },
    });
  };

  const handleJoinSpeedTrapTeam = (teamId: string) => {
    socketClient.send({
      type: 'JOIN_SPEED_TRAP_TEAM',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        username: currentUser?.username || guestUsername,
        teamId,
      },
    });
  };

  const handleLeaveSpeedTrapTeam = (teamId: string) => {
    socketClient.send({
      type: 'LEAVE_SPEED_TRAP_TEAM',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        teamId,
      },
    });
  };

  const handleAddSpeedTrapSong = (song: SpeedTrapSong) => {
    socketClient.send({
      type: 'ADD_SPEED_TRAP_SONG',
      payload: { song },
    });
  };

  // --- MUSIC BINGO & PROMOTIONS ACTIONS ---
  const handleStartBingoRound = (roundNumber?: number, themeId?: string) => {
    socketClient.send({
      type: 'START_BINGO_ROUND',
      payload: { roundNumber, themeId },
    });
  };

  const handleCallBingoSong = (songId: string, letter?: 'B' | 'I' | 'N' | 'G' | 'O') => {
    socketClient.send({
      type: 'CALL_BINGO_SONG',
      payload: { songId, letter },
    });
  };

  const handleGenerateBingoCard = (isExtraCard?: boolean) => {
    socketClient.send({
      type: 'GENERATE_BINGO_CARD',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        playerUsername: currentUser?.username || guestUsername,
        isExtraCard,
      },
    });
  };

  const handleDaubBingoCell = (cardId: string, cellId: string) => {
    socketClient.send({
      type: 'DAUB_BINGO_CELL',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        cardId,
        cellId,
      },
    });
  };

  const handleClaimBingo = (cardId: string) => {
    socketClient.send({
      type: 'CLAIM_BINGO',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        playerUsername: currentUser?.username || guestUsername,
        cardId,
      },
    });
  };

  const handleVerifyBingo = (claimId: string, approved: boolean, pointsAwarded?: number) => {
    socketClient.send({
      type: 'VERIFY_BINGO',
      payload: { claimId, approved, pointsAwarded },
    });
  };

  const handleAdvanceBingoRound = (nextThemeId?: string) => {
    socketClient.send({
      type: 'ADVANCE_BINGO_ROUND',
      payload: { nextThemeId },
    });
  };

  const handleResetBingoGame = () => {
    socketClient.send({
      type: 'RESET_BINGO_GAME',
      payload: {},
    });
  };

  const handleClaimMonthlyBonus = () => {
    socketClient.send({
      type: 'CLAIM_MONTHLY_BONUS_POINTS',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        username: currentUser?.username || guestUsername,
      },
    });
  };

  const handleRedeemDeal = (dealId: string, tableNumber?: string) => {
    socketClient.send({
      type: 'REDEEM_VENUE_POINTS_DEAL',
      payload: {
        playerId: currentUser?.id || guestPlayerId,
        username: currentUser?.username || guestUsername,
        dealId,
        tableNumber,
      },
    });
  };

  const handleMarkReceiptRedeemed = (receiptId: string) => {
    socketClient.send({
      type: 'MARK_RECEIPT_REDEEMED',
      payload: { receiptId },
    });
  };

  const handleClearReceipts = () => {
    socketClient.send({
      type: 'CLEAR_NIGHT_PROMOTIONS_RECEIPTS',
      payload: {},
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
    const cleanTopic = typeof topic === 'string' ? topic : undefined;
    const cleanEra = typeof era === 'string' ? era : undefined;
    const cleanQuestionId = typeof questionId === 'string' ? questionId : undefined;
    setHostAnswerIndex(undefined);
    socketClient.send({
      type: 'START_TRIVIA',
      payload: { topic: cleanTopic, era: cleanEra, questionId: cleanQuestionId },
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

  const handleSetMode = (mode: 'mixed' | 'karaoke' | 'trivia' | 'competition' | 'balloons' | 'speed_trap' | 'music_bingo') => {
    socketClient.send({
      type: 'SET_MODE',
      payload: { mode },
    });
  };

  const handleSelectHostPreset = (presetId: RackPresetId) => {
    setActiveHostPreset(presetId);
    try {
      localStorage.setItem('crowdpilot_rack_preset', presetId);
    } catch {}

    if (presetId === 'karaoke') {
      handleSetMode('karaoke');
      setHostConsoleTab('karaoke');
    } else if (presetId === 'karaoke_gameshow') {
      handleSetMode('mixed');
      setHostConsoleTab('karaoke');
    } else if (presetId === 'dj') {
      handleSetMode('mixed');
      setHostConsoleTab('dj_mixer');
    } else if (presetId === 'dj_gameshow') {
      handleSetMode('speed_trap');
      setHostConsoleTab('dj_mixer');
    } else if (presetId === 'gameshow') {
      handleSetMode('trivia');
      setHostConsoleTab('trivia');
    }
  };

  // --- KARAOKE COMPETITION & MONTHLY PRIZES DISPATCHERS ---
  const handleSubmitCrowdRating = (contestantId: string, rating: number) => {
    socketClient.send({
      type: 'SUBMIT_CROWD_RATING',
      payload: {
        contestantId,
        rating,
        voterId: currentUser?.id || guestPlayerId,
      },
    });
  };

  const handleSubmitJudgeScore = (
    contestantId: string,
    judgeId: string,
    pitch: number,
    tone: number,
    stagePresence: number,
    songChoice: number,
    comments?: string
  ) => {
    socketClient.send({
      type: 'SUBMIT_JUDGE_SCORE',
      payload: {
        contestantId,
        judgeId,
        pitch,
        tone,
        stagePresence,
        songChoice,
        comments,
      },
    });
  };

  const handleAssignCompetitionJudge = (
    judgeNumber: number,
    userId?: string,
    username?: string,
    title?: string
  ) => {
    socketClient.send({
      type: 'ASSIGN_COMPETITION_JUDGE',
      payload: { judgeNumber, userId, username, title },
    });
  };

  const handleSetCompetitionPerformer = (contestantId: string | null) => {
    socketClient.send({
      type: 'SET_COMPETITION_PERFORMER',
      payload: { contestantId },
    });
  };

  const handleUpdateCompetitionStatus = (status: CompetitionStatus) => {
    socketClient.send({
      type: 'UPDATE_COMPETITION_STATUS',
      payload: { status },
    });
  };

  const handleAdvanceCompetitionRound = (roundIndex: number, advancedContestantIds: string[]) => {
    socketClient.send({
      type: 'ADVANCE_COMPETITION_ROUND',
      payload: { roundIndex, advancedContestantIds },
    });
  };

  const handleUpdateCompetitionPrizes = (prizes: CompetitionPrize[]) => {
    socketClient.send({
      type: 'UPDATE_COMPETITION_PRIZES',
      payload: { prizes },
    });
  };

  const handleUpdateCompetitionRules = (text: string, shareWithEntrants?: boolean) => {
    socketClient.send({
      type: 'UPDATE_COMPETITION_RULES',
      payload: { text, shareWithEntrants },
    });
  };

  const handleGenerateCompetitionRules = (style?: 'tournament' | 'lounge' | 'battle') => {
    socketClient.send({
      type: 'GENERATE_COMPETITION_RULES',
      payload: { style },
    });
  };

  const handleAddCompetitionContestant = (
    singerId: string,
    singerName: string,
    songTitle: string,
    artist: string,
    vocalGenre: string
  ) => {
    socketClient.send({
      type: 'ADD_COMPETITION_CONTESTANT',
      payload: { singerId, singerName, songTitle, artist, vocalGenre },
    });
  };

  const handleUpdateMonthlyPrizes = (prizes: MonthlyPrize[]) => {
    socketClient.send({
      type: 'UPDATE_MONTHLY_PRIZES',
      payload: { prizes },
    });
  };

  const handleResetMonthlySeason = () => {
    socketClient.send({
      type: 'RESET_MONTHLY_SEASON',
      payload: {},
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

  // --- Multi-Venue Action Handlers ---
  const handleSelectVenue = (venueId: string) => {
    socketClient.send({
      type: 'SELECT_VENUE',
      payload: { venueId },
    });
  };

  const handleCreateVenue = (venueData: { name: string; code: string; address: string; city: string; themeColor: Venue['themeColor'] }) => {
    socketClient.send({
      type: 'CREATE_VENUE',
      payload: venueData,
    });
  };

  const handleUpdateVenue = (venueId: string, updates: Partial<Venue>) => {
    socketClient.send({
      type: 'UPDATE_VENUE',
      payload: { venueId, updates },
    });
  };

  const handleDeleteVenue = (venueId: string) => {
    socketClient.send({
      type: 'DELETE_VENUE',
      payload: { venueId },
    });
  };

  const handleAddVenuePromotion = (venueId: string, promo: Omit<VenuePromotion, 'id' | 'createdAt'>) => {
    socketClient.send({
      type: 'ADD_VENUE_PROMOTION',
      payload: { venueId, promotion: promo },
    });
  };

  const handleToggleVenuePromotion = (venueId: string, promoId: string, active: boolean) => {
    socketClient.send({
      type: 'TOGGLE_VENUE_PROMOTION',
      payload: { venueId, promotionId: promoId, active },
    });
  };

  const handleDeleteVenuePromotion = (venueId: string, promoId: string) => {
    socketClient.send({
      type: 'DELETE_VENUE_PROMOTION',
      payload: { venueId, promotionId: promoId },
    });
  };

  const handleAddVenueSong = (venueId: string, song: Omit<VenueSong, 'id'>) => {
    socketClient.send({
      type: 'ADD_VENUE_CATALOG_SONG',
      payload: { venueId, song },
    });
  };

  const handleRemoveVenueSong = (venueId: string, songId: string) => {
    socketClient.send({
      type: 'REMOVE_VENUE_CATALOG_SONG',
      payload: { venueId, songId },
    });
  };

  const handleAddVenueSinger = (venueId: string, singer: Omit<VenueSinger, 'id' | 'lastVisit'>) => {
    socketClient.send({
      type: 'ADD_VENUE_SINGER',
      payload: { venueId, singer },
    });
  };

  const handleUpdateHostWebcamConfig = (config: Partial<HostWebcamConfig>) => {
    socketClient.send({
      type: 'UPDATE_HOST_WEBCAM',
      payload: config,
    });
  };

  const handleAddSongToSingerProfile = (singerId: string, song: { songTitle: string; artist: string; keyShift?: number; genre?: string; location?: string }) => {
    socketClient.send({
      type: 'ADD_SONG_TO_SINGER_PROFILE',
      payload: { singerId, song },
    });
  };

  const handleRemoveSongFromSingerProfile = (singerId: string, performanceId: string) => {
    socketClient.send({
      type: 'REMOVE_SONG_FROM_SINGER_PROFILE',
      payload: { singerId, performanceId },
    });
  };

  if (isPopoutMode) {
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans p-4">
        <StageDisplay roomState={roomState} isPopoutWindow={true} />
        <VideoFxOverlay
          fx={roomState.activeVideoFx}
          onDismiss={handleDismissVideoFx}
          isHost={false}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-neutral-950 text-neutral-100">
      {/* Top Navigation */}
      <Navbar
        currentView={currentView}
        onChangeView={setCurrentView}
        isConnected={isConnected}
        currentUser={currentUser}
        activeVenue={roomState.activeVenue}
        currentSubscription={currentSubscription}
        isHostSidebarVisible={isHostSidebarVisible}
        onToggleHostSidebar={handleToggleHostSidebar}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        onOpenVenueManager={() => setIsVenueModalOpen(true)}
        onOpenAiExpert={() => setIsAiExpertModalOpen(true)}
        onOpenSubscriptionModal={() => setIsSubscriptionModalOpen(true)}
        onOpenLicensingGuide={() => setIsLicensingModalOpen(true)}
      />

      {/* Main Multi-Console Body */}
      <main className={`flex-1 w-full py-4 transition-all duration-200 ${
        currentView === 'host'
          ? 'max-w-[1920px] mx-auto px-3 sm:px-5 lg:px-6'
          : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'
      }`}>
        {currentView === 'landing' && (
          <LandingPage
            onSelectView={setCurrentView}
            currentUser={currentUser}
            currentSubscription={currentSubscription}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onGuestEnter={handleGuestEnter}
            onQuickDjLogin={handleQuickDjLogin}
            onOpenAiExpert={() => setIsAiExpertModalOpen(true)}
            onOpenSubscriptionModal={() => setIsSubscriptionModalOpen(true)}
            onOpenLicensingGuide={() => setIsLicensingModalOpen(true)}
            onOpenComplianceModal={(tab) => setComplianceModalTab(tab || 'terms')}
          />
        )}

        {currentView === 'host' && (
          <div className="w-full space-y-4">
            {/* GLOBAL RECLAIM SCREEN SPACE / SIDEBAR CONTROL BAR */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-900/90 border border-neutral-800 rounded-2xl px-4 py-2 text-xs shadow-md">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleHostSidebar}
                  className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-2 transition cursor-pointer shadow-sm ${
                    isHostSidebarVisible
                      ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700'
                      : 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white border border-fuchsia-400 shadow-md shadow-fuchsia-600/30 ring-2 ring-fuchsia-400/50'
                  }`}
                  title={isHostSidebarVisible ? 'Hide sidebar menu to reclaim full screen width for decks' : 'Show left-hand sidebar menu'}
                >
                  {isHostSidebarVisible ? (
                    <>
                      <PanelLeftClose className="w-4 h-4 text-cyan-400" />
                      <span>Hide Sidebar Menu (Reclaim Full Screen)</span>
                    </>
                  ) : (
                    <>
                      <PanelLeftOpen className="w-4 h-4 text-white" />
                      <span>Show Sidebar Menu</span>
                    </>
                  )}
                </button>

                <span className="text-neutral-400 text-[11px] hidden md:inline">
                  {isHostSidebarVisible
                    ? 'Sidebar active • Hide anytime to give full width to DJ Mixer & Decks'
                    : '⚡ Full-Screen Mode Active (Maximum Screen Space for Decks)'}
                </span>
              </div>

              <div className="flex items-center gap-2 text-neutral-400 text-[11px]">
                <span className="font-mono bg-neutral-950 px-2 py-0.5 rounded border border-neutral-800 text-amber-400 font-bold">
                  Preset: {activeHostPreset}
                </span>
                {!isHostSidebarVisible && (
                  <span className="font-mono bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800 text-emerald-300 font-bold">
                    Full Screen Active
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-row items-start w-full gap-5 relative">
              {/* PERMANENT LEFT SIDEBAR MENU (WHEN SHOWN) */}
              {isHostSidebarVisible && (
                <aside className="w-80 md:w-88 xl:w-96 shrink-0 sticky top-20 rounded-3xl overflow-hidden border border-neutral-800 bg-neutral-900 shadow-2xl z-20 self-start max-h-[calc(100vh-6rem)] flex flex-col">
                  <HostSidebarMenu
                    onHideMenu={handleToggleHostSidebar}
                    activePreset={activeHostPreset}
                    onSelectPreset={handleSelectHostPreset}
                    // Available Modals with Checkboxes to toggle visibility
                    isVenueModalOpen={isVenueModalOpen}
                    onToggleVenueModal={() => setIsVenueModalOpen((prev) => !prev)}
                    isAiExpertModalOpen={isAiExpertModalOpen}
                    onToggleAiExpertModal={() => setIsAiExpertModalOpen((prev) => !prev)}
                    isSubscriptionModalOpen={isSubscriptionModalOpen}
                    onToggleSubscriptionModal={() => setIsSubscriptionModalOpen((prev) => !prev)}
                    isLicensingModalOpen={isLicensingModalOpen}
                    onToggleLicensingModal={() => setIsLicensingModalOpen((prev) => !prev)}
                    isPromotionsModalOpen={isPromotionsModalOpen}
                    onTogglePromotionsModal={() => setIsPromotionsModalOpen((prev) => !prev)}
                    isComplianceModalOpen={complianceModalTab !== null}
                    onToggleComplianceModal={() => setComplianceModalTab((prev) => (prev ? null : 'terms'))}
                    isSingerModalOpen={isSingerModalOpen}
                    onToggleSingerModal={() => setIsSingerModalOpen((prev) => !prev)}
                    isAuthModalOpen={isAuthModalOpen}
                    onToggleAuthModal={() => setIsAuthModalOpen((prev) => !prev)}
                // Host Audio & Console Modals with Checkboxes
                isAmbientModalOpen={isAmbientModalOpen}
                onToggleAmbientModal={() => setIsAmbientModalOpen((prev) => !prev)}
                isAuditionModalOpen={isAuditionModalOpen}
                onToggleAuditionModal={() => setIsAuditionModalOpen((prev) => !prev)}
                isMidiModalOpen={isMidiModalOpen}
                onToggleMidiModal={() => setIsMidiModalOpen((prev) => !prev)}
                isRequestModalOpen={isRequestModalOpen}
                onToggleRequestModal={() => setIsRequestModalOpen((prev) => !prev)}
                isWishlistModalOpen={isWishlistModalOpen}
                onToggleWishlistModal={() => setIsWishlistModalOpen((prev) => !prev)}
                isMonthlyModalOpen={isMonthlyModalOpen}
                onToggleMonthlyModal={() => setIsMonthlyModalOpen((prev) => !prev)}
                // Metadata Badges
                activeVenueName={roomState.activeVenue?.name}
                subscriptionTierName={currentSubscription.tierName}
                promotionsCount={roomState.promotionsReceipts?.length || 0}
                currentUsername={currentUser?.username}
                activeDeckTab={hostConsoleTab}
                onSelectDeckTab={(tab) => setHostConsoleTab(tab)}
              />
            </aside>
          )}

            {/* MAIN HOST CONSOLE */}
            <div className="flex-1 min-w-0">
              <HostConsole
                initialTab={hostConsoleTab}
                activeRackPreset={activeHostPreset}
                onSelectRackPreset={handleSelectHostPreset}
                hideInternalSidebar={true}
                isAmbientModalOpen={isAmbientModalOpen}
                onSetAmbientModalOpen={setIsAmbientModalOpen}
                isAuditionModalOpen={isAuditionModalOpen}
                onSetAuditionModalOpen={setIsAuditionModalOpen}
                isMidiModalOpen={isMidiModalOpen}
                onSetMidiModalOpen={setIsMidiModalOpen}
                isRequestModalOpen={isRequestModalOpen}
                onSetRequestModalOpen={setIsRequestModalOpen}
                isWishlistModalOpen={isWishlistModalOpen}
                onSetWishlistModalOpen={setIsWishlistModalOpen}
                isMonthlyModalOpen={isMonthlyModalOpen}
                onSetMonthlyModalOpen={setIsMonthlyModalOpen}
                roomState={roomState}
                currentUser={currentUser}
                currentSubscription={currentSubscription}
                onOpenVenueManager={() => setIsVenueModalOpen(true)}
                onOpenAiExpert={() => setIsAiExpertModalOpen(true)}
                onOpenSubscriptionModal={() => setIsSubscriptionModalOpen(true)}
                onOpenLicensingGuide={() => setIsLicensingModalOpen(true)}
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
                onSetCompetitionPerformer={handleSetCompetitionPerformer}
                onUpdateCompetitionStatus={handleUpdateCompetitionStatus}
                onAssignCompetitionJudge={handleAssignCompetitionJudge}
                onAdvanceCompetitionRound={handleAdvanceCompetitionRound}
                onUpdateCompetitionPrizes={handleUpdateCompetitionPrizes}
                onUpdateCompetitionRules={handleUpdateCompetitionRules}
                onGenerateCompetitionRules={handleGenerateCompetitionRules}
                onAddCompetitionContestant={handleAddCompetitionContestant}
                onUpdateMonthlyPrizes={handleUpdateMonthlyPrizes}
                onResetMonthlySeason={handleResetMonthlySeason}
                onStartBalloonGame={handleStartBalloonGame}
                onSelectBalloonContestant={handleSelectBalloonContestant}
                onChooseBalloon={handleChooseBalloon}
                onOfferBalloonBarter={handleOfferBalloonBarter}
                onAcceptBalloonBarter={handleAcceptBalloonBarter}
                onKeepBalloon={handleKeepBalloon}
                onTradeBalloon={handleTradeBalloon}
                onRevealFinalBalloon={handleRevealFinalBalloon}
                onUpdateBalloonPrizes={handleUpdateBalloonPrizes}
                onResetBalloonGame={handleResetBalloonGame}
                onStartSpeedTrapRound={handleStartSpeedTrapRound}
                onStartSpeedTrapQuestion={handleStartSpeedTrapQuestion}
                onRevealSpeedTrapAnswer={handleRevealSpeedTrapAnswer}
                onNextSpeedTrapQuestion={handleNextSpeedTrapQuestion}
                onAdvanceSpeedTrapRound={handleAdvanceSpeedTrapRound}
                onResetSpeedTrapGame={handleResetSpeedTrapGame}
                onAddSpeedTrapSong={handleAddSpeedTrapSong}
                onStartBingoRound={handleStartBingoRound}
                onCallBingoSong={handleCallBingoSong}
                onVerifyBingo={handleVerifyBingo}
                onAdvanceBingoRound={handleAdvanceBingoRound}
                onResetBingoGame={handleResetBingoGame}
                onOpenPromotionsModal={() => setIsPromotionsModalOpen(true)}
                onSaveSingerProfiles={handleSaveSingerProfiles}
                onUpdateHostWebcamConfig={handleUpdateHostWebcamConfig}
              />
            </div>
          </div>

          {/* FLOATING RE-OPEN TRIGGER WHEN SIDEBAR IS HIDDEN */}
          {!isHostSidebarVisible && (
            <button
              type="button"
              onClick={handleToggleHostSidebar}
              className="fixed left-4 bottom-6 z-40 px-3.5 py-2.5 rounded-2xl bg-neutral-900/95 hover:bg-neutral-850 border border-cyan-500/80 text-cyan-300 hover:text-white font-extrabold text-xs shadow-2xl flex items-center gap-2 transition cursor-pointer backdrop-blur-md hover:scale-105 active:scale-95 ring-2 ring-cyan-500/30"
              title="Open Master Left Sidebar Menu"
            >
              <PanelLeftOpen className="w-4 h-4 text-cyan-400" />
              <span>Show Menu</span>
            </button>
          )}
        </div>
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
            onSubmitCrowdRating={handleSubmitCrowdRating}
            onSubmitJudgeScore={handleSubmitJudgeScore}
            onSubmitSpeedTrapAnswer={handleSubmitSpeedTrapAnswer}
            onCreateSpeedTrapTeam={handleCreateSpeedTrapTeam}
            onJoinSpeedTrapTeam={handleJoinSpeedTrapTeam}
            onLeaveSpeedTrapTeam={handleLeaveSpeedTrapTeam}
            onChooseBalloon={handleChooseBalloon}
            onAcceptBalloonBarter={handleAcceptBalloonBarter}
            onKeepBalloon={handleKeepBalloon}
            onTradeBalloon={handleTradeBalloon}
            onGenerateBingoCard={handleGenerateBingoCard}
            onDaubBingoCell={handleDaubBingoCell}
            onClaimBingo={handleClaimBingo}
            onOpenPromotionsModal={() => setIsPromotionsModalOpen(true)}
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
        onAddSongToSingerProfile={handleAddSongToSingerProfile}
        onRemoveSongFromSingerProfile={handleRemoveSongFromSingerProfile}
      />

      {/* Sign In / Sign Up Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />

      {/* Multi-Venue Manager Modal */}
      <VenueManagerModal
        isOpen={isVenueModalOpen}
        onClose={() => setIsVenueModalOpen(false)}
        venuesList={roomState.venuesList || []}
        activeVenue={roomState.activeVenue}
        activeVenueId={roomState.activeVenueId}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSelectVenue={handleSelectVenue}
        onCreateVenue={handleCreateVenue}
        onUpdateVenue={handleUpdateVenue}
        onDeleteVenue={handleDeleteVenue}
        onAddPromotion={handleAddVenuePromotion}
        onTogglePromotion={handleToggleVenuePromotion}
        onDeletePromotion={handleDeleteVenuePromotion}
        onAddSong={handleAddVenueSong}
        onRemoveSong={handleRemoveVenueSong}
        onAddSinger={handleAddVenueSinger}
        onBroadcastAnnouncement={(text, category) => handleSetAnnouncement(text, category)}
      />

      {/* AI System Expert & Operations Copilot Modal */}
      <AiSystemExpertModal
        isOpen={isAiExpertModalOpen}
        onClose={() => setIsAiExpertModalOpen(false)}
        roomState={roomState}
        onSelectVenue={handleSelectVenue}
        onCreateVenue={handleCreateVenue}
        onTriggerSound={(sound) => socketClient.send({ type: 'TRIGGER_SOUND', payload: { sound } })}
        onStartTrivia={(params) => handleStartTriviaQuestion(params?.topic as any, params?.era as any)}
        onStartWheelGame={(params) => handleStartWheelGame(params?.roundNumber)}
        onSpinWheel={() => handleSpinWheel('Host')}
        onSetAnnouncement={(text, category) => handleSetAnnouncement(text, category)}
        onSetAutopilot={(config) => handleSetAutopilotConfig(config as any)}
        onTriggerVirtualHostCue={(cueType) => handleTriggerVirtualHostCue(cueType)}
        onOpenTab={(tab) => {
          setIsAiExpertModalOpen(false);
          if (tab === 'venues' || tab === 'venue') {
            setIsVenueModalOpen(true);
            return;
          }
          let targetTab = 'overview';
          if (['media', 'library', 'vault', 'folders'].includes(tab)) targetTab = 'media';
          else if (['fx', 'soundboard', 'sfx', 'custom_fx'].includes(tab)) targetTab = 'custom_fx';
          else if (tab === 'migration') targetTab = 'migration';
          else if (tab === 'wishlist') targetTab = 'wishlist';
          else if (['games', 'competition'].includes(tab)) targetTab = 'competition';
          else if (['rack', 'rack_builder'].includes(tab)) targetTab = 'karaoke';
          else if (['trivia', 'wheel', 'speed_trap', 'balloons', 'music_bingo', 'webcam', 'dj_mixer', 'streaming', 'polls', 'players', 'monthly_prizes', 'karaoke'].includes(tab)) targetTab = tab;

          setHostConsoleTab(targetTab);
          setCurrentView('host');
        }}
      />

      {/* Host Subscription & Stripe Checkout Modal */}
      <SubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
        currentUser={currentUser}
        currentSubscription={currentSubscription}
        onActivatePass={handleActivatePass}
        onApplyDiscount={handleApplyRetentionDiscount}
        onUnsubscribe={handleUnsubscribe}
        onClaimFreeMonth={handleClaimFreeMonth}
        onOpenLicensingGuide={() => {
          setIsSubscriptionModalOpen(false);
          setIsLicensingModalOpen(true);
        }}
      />

      {/* Music Public Performance & Streaming Licensing Guide Modal */}
      <LicensingGuideModal
        isOpen={isLicensingModalOpen}
        onClose={() => setIsLicensingModalOpen(false)}
      />

      {/* Compliance & Legal Center Modal */}
      <ComplianceModal
        isOpen={complianceModalTab !== null}
        onClose={() => setComplianceModalTab(null)}
        initialTab={complianceModalTab || 'terms'}
      />

      {/* Venue Promotions, Monthly Bonus & Tax Audit Receipts Modal */}
      <PromotionsReceiptModal
        isOpen={isPromotionsModalOpen}
        onClose={() => setIsPromotionsModalOpen(false)}
        playerId={currentUser?.id || guestPlayerId}
        username={currentUser?.username || guestUsername}
        userRole={currentUser?.role || 'guest'}
        userPoints={
          currentUser?.stats?.triviaScore ||
          (roomState.leaderboard.find((p) => p.playerId === (currentUser?.id || guestPlayerId))?.score ?? 1000)
        }
        monthlyBonusClaimedMonth={currentUser?.monthlyBonusClaimedMonth}
        receipts={roomState.promotionsReceipts || []}
        onClaimMonthlyBonus={handleClaimMonthlyBonus}
        onRedeemDeal={handleRedeemDeal}
        onMarkReceiptRedeemed={handleMarkReceiptRedeemed}
        onClearReceipts={handleClearReceipts}
      />
    </div>
  );
}
