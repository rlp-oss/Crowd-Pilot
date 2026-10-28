/**
 * Type definitions for CrowdPilot Live
 */

export type UserRole = 'host' | 'player' | 'guest';

export type HostSubscriptionTier =
  | 'party_pass'
  | 'one_week'
  | 'creator_streamer'
  | 'pro_dj'
  | 'business_venue';

export interface HostSubscriptionStatus {
  active: boolean;
  tier: HostSubscriptionTier | 'none';
  tierName: string;
  price: string;
  billingPeriod: string;
  expiresAt: number;
  startedAt: number;
  isTrial?: boolean;
  stripeEmail?: string;
  stripeCustomerId?: string;
}

export interface SubscriptionPlan {
  id: HostSubscriptionTier;
  name: string;
  category: 'event' | 'creator' | 'pro' | 'business';
  tagline: string;
  price: string;
  priceNumeric: number;
  period: string;
  badge?: string;
  highlight?: boolean;
  targetAudience: string;
  description: string;
  features: string[];
  stripePriceId?: string;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt: number;
  stats: {
    triviaWins: number;
    triviaScore: number;
    songsSung: number;
    cheersReceived: number;
  };
  subscription?: HostSubscriptionStatus;
}

export type SongStatus = 'pending' | 'calling_singer' | 'playing' | 'completed' | 'skipped' | 'paused';

export interface SongRequest {
  id: string;
  songTitle: string;
  artist: string;
  genre: string;
  era?: string;
  singerName: string;
  singerId?: string;
  keyShift: number; // e.g. -2, 0, +2
  notes?: string;
  upvotes: number;
  upvotedBy: string[]; // user IDs or session IDs
  status: SongStatus;
  requestedAt: number;
  playedAt?: number;
  readyConfirmed?: boolean;
  readyDeadline?: number; // timestamp when the countdown window expires
  pausedAt?: number; // timestamp when song was moved to paused
  pauseExpiresAt?: number; // timestamp when song will be discarded (10 min)
  calledAt?: number;
}

export type TriviaTopic = 'music' | 'movies' | 'pop_trivia' | 'netflix_series' | 'tv_series' | 'eras';

export type EraTarget = 'all' | '70s_80s' | '90s_00s' | '2010s_2020s';

export interface TriviaQuestion {
  id: string;
  topic: TriviaTopic;
  era: EraTarget;
  difficulty: 'easy' | 'medium' | 'hard';
  question: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  points: number;
  timeLimitSec: number;
}

export type TriviaStatus = 'idle' | 'round_active' | 'revealed' | 'round_ended';

export interface TriviaState {
  currentQuestion: TriviaQuestion | null;
  status: TriviaStatus;
  roundNumber: number;
  totalRounds: number;
  startedAt: number;
  endsAt: number;
  durationSec: number;
  answersCount: number;
  answersDistribution: number[]; // count of answers per option index
}

export interface PlayerScore {
  playerId: string;
  username: string;
  score: number;
  streak: number;
  comboMultiplier?: number; // 1.0x, 1.5x, 2.0x, 2.5x, 3.0x max rapid streak combo
  consecutiveCorrect?: number;
  monthlyScore?: number; // month-to-date points accumulation
  lastAnswerIndex?: number;
  lastAnswerTimeMs?: number;
  isCorrect?: boolean;
  avatarSeed: string;
}

export interface SoundEffectTrigger {
  id: string;
  name: 'airhorn' | 'scratch' | 'cheer' | 'buzzer' | 'ding' | 'drumroll' | 'fanfare' | 'clock';
  label: string;
  timestamp: number;
}

export interface LiveReaction {
  id: string;
  emoji: string;
  sender: string;
  timestamp: number;
}

// --- MEDIA DATABASE, TRACKS & PLAYLIST TYPES ---
export type TrackFormat = 'mp3' | 'cdg+mp3' | 'zip' | 'mp4' | 'wav';
export type MediaSourceType = 'local' | 'gdrive' | 'youtube' | 'spotify' | 'karafun' | 'url';

export interface MediaTrack {
  id: string;
  title: string;
  artist: string;
  format: TrackFormat;
  folderUrl: string;
  filePath: string;
  key?: string;
  bpm?: number;
  genre: string;
  era?: string;
  durationSec: number;
  source: MediaSourceType;
  databaseId: string;
  fileSizeBytes?: number;
  discId?: string;
  streamUrl?: string;
  youtubeId?: string;
  spotifyUri?: string;
  addedAt: number;
}

export interface MediaDatabase {
  id: string;
  name: string;
  folderUrl: string;
  source: MediaSourceType;
  trackCount: number;
  lastSynced: number;
  formatCounts: {
    mp3: number;
    'cdg+mp3': number;
    zip: number;
    mp4: number;
    wav: number;
  };
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: number;
  targetDurationMin?: number;
  tags?: string[];
}

// --- SINGER HISTORY, VISITS & BADGES ---
export interface SingerBadge {
  id: string;
  name: string;
  icon: string;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
  description: string;
  unlockedAt?: number;
}

export interface SingerPerformance {
  id: string;
  songTitle: string;
  artist: string;
  keyShift: number;
  performedAt: number;
  upvotes: number;
  genre?: string;
}

export interface SingerProfile {
  id: string;
  username: string;
  visitsCount: number;
  followersCount: number;
  followers: string[]; // playerIds of followers
  performances: SingerPerformance[];
  badges: SingerBadge[];
  avatarColor: string;
}

// --- HOST BROADCAST MESSAGING & SPECIALS ---
export interface HostAnnouncement {
  id: string;
  text: string;
  category: 'specials' | 'general' | 'karaoke' | 'trivia';
  active: boolean;
  timestamp: number;
}

// --- CUSTOM FX & MP4 VIDEO DROPS ---
export interface CustomFX {
  id: string;
  name: string;
  type: 'audio' | 'video';
  mediaUrl: string;
  format: 'mp3' | 'wav' | 'mp4';
  durationSec?: number;
  icon: string;
  addedBy: string;
  timestamp: number;
}

// --- SOUNDBOARD PADS & LYRIA AI SFX ASSIGNMENT ---
export interface SoundPadAssignment {
  id: string; // e.g. 'pad_1' through 'pad_8'
  label: string;
  icon: string;
  color: string;
  description: string;
  soundType: 'synth' | 'lyria' | 'custom';
  synthSoundId?: 'airhorn' | 'scratch' | 'cheer' | 'buzzer' | 'ding' | 'drumroll' | 'fanfare' | 'clock';
  audioUrl?: string; // base64 or audio data URL generated by Lyria or uploaded
  modelUsed?: 'lyria-3-clip-preview' | 'lyria-3-pro-preview';
  prompt?: string;
  durationSec?: number;
  assignedAt: number;
}

// --- REAL-TIME AUDIENCE POLLS ---
export interface LivePoll {
  id: string;
  question: string;
  options: string[];
  votes: number[]; // vote counts for each option index
  totalVotes: number;
  voters: Record<string, number>; // playerId -> optionIndex
  status: 'active' | 'closed';
  createdAt: number;
  closedAt?: number;
}

// --- SONG WISHLIST & 3-MONTH AI SEARCH AGENT ---
export interface AiSearchCheck {
  timestamp: number;
  source: string; // e.g. 'Karaoke Cloud Library', 'YouTube Karaoke Index', 'Drive Stems Vault'
  matchFound: boolean;
  matchTitle?: string;
  matchFormat?: 'cdg+mp3' | 'zip' | 'mp4' | 'mp3' | 'wav';
  statusNote: string;
  confidence: number; // 0 - 100
  downloadUrl?: string;
}

export interface SongWishlistRequest {
  id: string;
  songTitle: string;
  artist: string;
  preferredFormat: 'karaoke' | 'music' | 'any';
  notes?: string;
  requestedBy: string;
  requestedById: string;
  userRole: 'host' | 'player' | 'guest';
  requestedAt: number;
  status: 'pending' | 'searching' | 'available' | 'acquired';
  aiSearchHistory: AiSearchCheck[];
  lastSearchAt?: number;
  nextScheduledSearchAt: number; // runs once every 2 weeks
  expiresAt: number; // 3 months duration
  searchScheduleNote: string; // "Searching every 2 weeks for 3 months"
  upvotes: number;
  upvotedBy: string[];
  acquiredTrackId?: string;
}

// --- SOCIAL PAGE: CONNECTING DJS/HOSTS & FANS/PERFORMERS ---
export interface SocialProfile {
  id: string;
  name: string;
  handle: string;
  role: 'dj_host' | 'karaoke_performer' | 'fan';
  bio: string;
  avatarColor: string;
  verified?: boolean;
  location?: string;
  genres: string[];
  followersCount: number;
  followingCount: number;
  followers: string[]; // user IDs
  badges?: string[];
  topSongs?: string[];
  upcomingEvents?: string[];
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorRole: 'dj_host' | 'karaoke_performer' | 'fan';
  authorAvatarColor: string;
  content: string;
  timestamp: number;
  likes: number;
  likedBy: string[];
  type: 'shoutout' | 'set_announcement' | 'performance_clip' | 'song_request_hype';
  songTag?: string;
  badgeAwarded?: string;
}

// --- AUTOPILOT ENGINE & ROTATION INTERSTITIALS ---
export type BackgroundFillerGenre = 'lofi' | 'lounge' | 'club_energy' | 'funk_groove';

// --- VIRTUAL HOST & AUDIBLE ANNOUNCEMENTS ENGINE ---
export interface VirtualHostConfig {
  enabled: boolean;
  voicePersona: 'hype_mc' | 'smooth_lounge' | 'radio_dj' | 'rock_announcer';
  voiceName: string; // 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr'
  speakOnSingerCall: boolean; // announce when calling a singer to mic
  speakOnSongStart: boolean; // announce when song starts
  speakOnSongEnd: boolean; // hype reaction when song completes
  speakOnTriviaStart: boolean; // announce trivia battle round
  speakOnAdBreak: boolean; // announce venue specials
  useLyriaStingers: boolean; // play Lyria musical stings alongside host announcements
  lastAnnouncementAudioUrl?: string;
  lastAnnouncementText?: string;
  lastAnnouncedAt?: number;
}

export interface AutopilotConfig {
  enabled: boolean;
  songsBeforeTrivia: number; // e.g. 1, 2, 3, 5, 0 (disabled)
  songsBeforeAd: number; // e.g. 2, 4, 6, 0 (disabled)
  songsCompletedSinceTrivia: number;
  songsCompletedSinceAd: number;
  readyTimeoutSec: number; // default 60s
  pauseLimitMinutes: number; // default 10 minutes
  backgroundMusicPlaying: boolean;
  backgroundGenre: BackgroundFillerGenre;
  activePlaylistName: string;
  sidechainMicActive: boolean;
  talkoverDuckingActive: boolean;
  duckingAmountPercent: number; // default 80% (0-100)
  fadeOutDurationSec: number; // selectable fade out range from 8 seconds to 1 second
  statusMessage: string;
  virtualHost: VirtualHostConfig;
}

// --- SINGER FORTUNE WHEEL GAME TYPES ---
export interface WheelPrizeTier {
  tierNumber: number; // 1 to 5
  name: string;
  valueEstimate: string;
  badge: string; // e.g. "Bronze", "Silver", "Gold", "Platinum", "Grand Finale"
  color: string;
  icon: string;
  description: string;
}

export interface WheelWinner {
  id: string;
  roundNumber: number;
  singerId: string;
  singerName: string;
  prizeTier: number;
  prizeName: string;
  prizeValue: string;
  prizeIcon: string;
  wonAt: number;
}

export interface WheelCandidate {
  singerId: string;
  singerName: string;
  avatarColor?: string;
  songTitle?: string;
  hasWonTonight: boolean;
}

export type WheelGameStatus = 'idle' | 'selecting_spinner' | 'waiting_for_spin' | 'spinning' | 'landed' | 'winner_declared';

export interface WheelGameState {
  status: WheelGameStatus;
  roundNumber: number; // current round (1 to totalRounds)
  totalRounds: number;
  currentPrize: WheelPrizeTier;
  prizeLadder: WheelPrizeTier[];
  chosenSpinner: {
    singerId: string;
    singerName: string;
    chosenAt: number;
  } | null;
  candidates: WheelCandidate[];
  targetSliceIndex: number;
  winningCandidate: WheelCandidate | null;
  rotationDegrees: number;
  spinDurationMs: number;
  startedSpinAt?: number;
  nightWinners: WheelWinner[];
  isFinalRound?: boolean; // When true, wheel contains all previous round winners and is spun by the Host
  finalGrandChampion?: WheelWinner | null;
  lastUpdated: number;
}

// --- MONTHLY CHAMPIONSHIP & PRIZE SYSTEM ---
export interface MonthlyPrize {
  rank: number; // 1, 2, 3
  title: string;
  reward: string;
  valueEstimate: string;
  badge: string;
  color: string;
  icon: string;
  description: string;
}

export interface MonthlyPlayerEntry {
  userId: string;
  username: string;
  avatarSeed: string;
  role: UserRole;
  monthlyPoints: number;
  triviaWins: number;
  contestsWon: number;
  rank: number;
  isLeader: boolean;
  streakHigh: number;
}

export interface PastMonthlyChampion {
  month: string;
  winnerName: string;
  winnerId: string;
  totalPoints: number;
  prizeAwarded: string;
  badge: string;
}

export interface MonthlyChampionshipState {
  currentMonth: string;
  endsAt: number;
  prizes: MonthlyPrize[];
  monthlyLeaderboard: MonthlyPlayerEntry[];
  pastChampions: PastMonthlyChampion[];
  rulesSummary: string;
  sponsorName?: string;
  lastUpdated: number;
}

// --- KARAOKE COMPETITION ENGINE TYPES ---
export interface CompetitionJudge {
  id: string; // 'judge_1'..'judge_5'
  judgeNumber: number; // 1 to 5
  name: string;
  title: string;
  assignedUserId?: string; // Player ID of assigned signed-in user or client
  assignedUsername?: string;
  isAssigned: boolean;
  avatar?: string;
}

export interface CompetitionRound {
  roundNumber: number;
  name: string;
  vocalGenre: string;
  description: string;
  timeLimitSec: number;
  advanceCount: number;
  status: 'pending' | 'in_progress' | 'completed';
}

export interface ContestantJudgeScore {
  pitch: number; // 1-10
  tone: number; // 1-10
  stagePresence: number; // 1-10
  songChoice: number; // 1-10
  average: number; // 1-10
  comments?: string;
  submittedAt: number;
}

export interface ContestantEntry {
  id: string;
  singerId: string;
  singerName: string;
  avatarSeed: string;
  songTitle: string;
  artist: string;
  vocalGenre: string;
  roundNumber: number;
  status: 'registered' | 'on_deck' | 'performing' | 'judged' | 'advanced' | 'eliminated' | 'champion';
  crowdRatings: Record<string, number>; // anonymous voterId -> rating (1-10)
  crowdScoreAverage: number; // 1.0 - 10.0
  crowdVotesCount: number;
  judgeScores: Record<string, ContestantJudgeScore>; // judgeId -> score
  judgeScoreAverage: number; // 1.0 - 10.0
  finalCombinedScore: number; // 0 - 100 scaled (e.g. 60% Judge + 40% Crowd)
  stageNotes?: string;
}

export interface CompetitionPrize {
  place: number;
  title: string;
  reward: string;
  valueEstimate: string;
  icon: string;
  color: string;
}

export interface CompetitionRules {
  text: string;
  lastGeneratedAt: number;
  sharedWithEntrants: boolean;
  version: number;
}

export type CompetitionStatus = 'idle' | 'round_active' | 'performer_live' | 'judging_open' | 'round_recap' | 'completed';

export interface KaraokeCompetition {
  id: string;
  title: string;
  status: CompetitionStatus;
  currentRoundIndex: number;
  rounds: CompetitionRound[];
  availableGenres: string[];
  contestants: ContestantEntry[];
  currentPerformerId: string | null;
  judges: CompetitionJudge[]; // Up to 5 judges
  scoringWeight: {
    judgePercent: number; // default 60
    crowdPercent: number; // default 40
  };
  prizes: CompetitionPrize[];
  rules: CompetitionRules;
  lastUpdated: number;
}

// --- VENUE MANAGEMENT, DEDICATED SONGS, SINGERS & PROMOTIONS ---
export interface VenuePromotion {
  id: string;
  title: string;
  description: string;
  category: 'drinks' | 'food' | 'vip' | 'event' | 'specials';
  discountCode?: string;
  badgeTag: string; // e.g. "Happy Hour", "Performer Perk", "VIP Night"
  active: boolean;
  createdAt: number;
}

export interface VenueSinger {
  id: string;
  username: string;
  avatarColor?: string;
  visitCount: number;
  topGenre?: string;
  favoriteSongs: string[];
  badge: string;
  lastVisit: number;
}

export interface VenueSong {
  id: string;
  title: string;
  artist: string;
  genre: string;
  isHouseFavorite?: boolean;
  popularityScore?: number;
}

export interface Venue {
  id: string;
  name: string;
  code: string; // Room code e.g. "PULSE", "NEON", "ROOF"
  address: string;
  city?: string;
  themeColor: 'purple' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
  ownerId: string;
  ownerName: string;
  songList: SongRequest[]; // Active queue dedicated to this venue
  catalogTracks: VenueSong[]; // Dedicated catalog tracks / favorites for this venue
  singerList: VenueSinger[]; // Dedicated regular singers at this venue
  promotions: VenuePromotion[]; // Dedicated specials/promotions for this venue
  createdAt: number;
  updatedAt: number;
}

export interface RoomState {
  roomCode: string;
  hostName: string;
  activeMode: 'mixed' | 'karaoke' | 'trivia' | 'competition';
  currentSong: SongRequest | null;
  songQueue: SongRequest[];
  triviaState: TriviaState;
  leaderboard: PlayerScore[];
  connectedClientsCount: number;
  recentReactions: LiveReaction[];
  activeAnnouncement: HostAnnouncement | null;
  singerProfiles: Record<string, SingerProfile>;
  activeVideoFx: CustomFX | null;
  customFxList: CustomFX[];
  activePoll: LivePoll | null;
  songWishlist: SongWishlistRequest[];
  socialPosts: SocialPost[];
  autopilotConfig: AutopilotConfig;
  soundPads: SoundPadAssignment[];
  wheelGameState: WheelGameState;
  monthlyChampionship: MonthlyChampionshipState;
  karaokeCompetition: KaraokeCompetition;
  activeVenueId?: string;
  activeVenue?: Venue;
  venuesList?: Venue[];
}

export type ClientConsoleView = 'landing' | 'host' | 'stage' | 'guest' | 'social';

// WebSocket message payloads
export type WsMessage =
  | { type: 'ROOM_STATE'; payload: RoomState }
  | { type: 'JOIN_ROOM'; payload: { roomCode: string; username: string; role: UserRole; playerId: string } }
  | { type: 'SUBMIT_SONG'; payload: Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'> }
  | { type: 'UPDATE_SONG_STATUS'; payload: { songId: string; status: SongStatus } }
  | { type: 'UPVOTE_SONG'; payload: { songId: string; playerId: string } }
  | { type: 'REMOVE_SONG'; payload: { songId: string } }
  | { type: 'START_TRIVIA'; payload: { topic?: TriviaTopic; era?: EraTarget; questionId?: string } }
  | { type: 'SUBMIT_ANSWER'; payload: { playerId: string; username: string; questionId: string; optionIndex: number; timeElapsedMs: number } }
  | { type: 'REVEAL_ANSWER'; payload: {} }
  | { type: 'NEXT_ROUND'; payload: {} }
  | { type: 'RESET_TRIVIA'; payload: {} }
  | { type: 'TRIGGER_SOUND'; payload: { sound: SoundEffectTrigger['name'] } }
  | { type: 'TRIGGER_SOUND_PAD'; payload: { padId: string; audioUrl?: string; label?: string; synthSoundId?: SoundEffectTrigger['name']; sound?: SoundEffectTrigger['name'] } }
  | { type: 'ASSIGN_SOUND_PAD'; payload: { padId: string; assignment: Partial<SoundPadAssignment> } }
  | { type: 'RESET_SOUND_PADS'; payload: {} }
  | { type: 'SEND_REACTION'; payload: { emoji: string; sender: string } }
  | { type: 'SET_MODE'; payload: { mode: 'mixed' | 'karaoke' | 'trivia' | 'competition' } }
  | { type: 'SET_ANNOUNCEMENT'; payload: { text: string; category: HostAnnouncement['category'] } }
  | { type: 'CLEAR_ANNOUNCEMENT'; payload: {} }
  | { type: 'RECORD_PROFILE_VISIT'; payload: { singerId: string; visitorId: string } }
  | { type: 'TOGGLE_FOLLOW_SINGER'; payload: { singerId: string; followerId: string } }
  | { type: 'TRIGGER_CUSTOM_FX'; payload: { fx: CustomFX } }
  | { type: 'DISMISS_VIDEO_FX'; payload: {} }
  | { type: 'ADD_CUSTOM_FX'; payload: { fx: CustomFX } }
  | { type: 'DELETE_CUSTOM_FX'; payload: { fxId: string } }
  | { type: 'START_POLL'; payload: { question: string; options: string[] } }
  | { type: 'VOTE_POLL'; payload: { playerId: string; optionIndex: number } }
  | { type: 'CLOSE_POLL'; payload: {} }
  | { type: 'CLEAR_POLL'; payload: {} }
  | { type: 'SUBMIT_WISHLIST_REQUEST'; payload: { songTitle: string; artist: string; preferredFormat: 'karaoke' | 'music' | 'any'; notes?: string; requestedBy: string; requestedById: string; userRole: 'host' | 'player' | 'guest' } }
  | { type: 'UPVOTE_WISHLIST'; payload: { wishlistId: string; playerId: string } }
  | { type: 'TRIGGER_AI_WISHLIST_SEARCH'; payload: { wishlistId: string } }
  | { type: 'ACQUIRE_WISHLIST_TRACK'; payload: { wishlistId: string } }
  | { type: 'SUBMIT_SOCIAL_POST'; payload: { authorId: string; authorName: string; authorHandle: string; authorRole: 'dj_host' | 'karaoke_performer' | 'fan'; authorAvatarColor: string; content: string; type: SocialPost['type']; songTag?: string } }
  | { type: 'LIKE_SOCIAL_POST'; payload: { postId: string; userId: string } }
  | { type: 'SET_AUTOPILOT_CONFIG'; payload: Partial<AutopilotConfig> }
  | { type: 'SINGER_CONFIRM_READY'; payload: { songId: string; playerId?: string } }
  | { type: 'RESUME_PAUSED_SONG'; payload: { songId: string } }
  | { type: 'SKIP_CALLING_SINGER'; payload: { songId: string } }
  | { type: 'SET_MIC_TALKOVER'; payload: { active: boolean } }
  | { type: 'VIRTUAL_HOST_SPEAK'; payload: { text: string; audioUrl?: string; cueType: string; timestamp: number } }
  | { type: 'SET_VIRTUAL_HOST_CONFIG'; payload: Partial<VirtualHostConfig> }
  | { type: 'TRIGGER_VIRTUAL_HOST_CUE'; payload: { cueType: string; customText?: string } }
  | { type: 'START_WHEEL_GAME'; payload: { roundNumber?: number; isFinalRound?: boolean } }
  | { type: 'CHOOSE_WHEEL_SPINNER'; payload: { singerId?: string } }
  | { type: 'SPIN_WHEEL'; payload: { initiatedBy: string } }
  | { type: 'RESET_WHEEL_GAME'; payload: { resetNightWinners?: boolean } }
  | { type: 'UPDATE_WHEEL_PRIZES'; payload: { prizeLadder: WheelPrizeTier[] } }
  | { type: 'SUBMIT_CROWD_RATING'; payload: { contestantId: string; rating: number; voterId: string } }
  | { type: 'SUBMIT_JUDGE_SCORE'; payload: { contestantId: string; judgeId: string; pitch: number; tone: number; stagePresence: number; songChoice: number; comments?: string } }
  | { type: 'ASSIGN_COMPETITION_JUDGE'; payload: { judgeNumber: number; userId?: string; username?: string; title?: string } }
  | { type: 'SET_COMPETITION_PERFORMER'; payload: { contestantId: string | null } }
  | { type: 'UPDATE_COMPETITION_STATUS'; payload: { status: CompetitionStatus } }
  | { type: 'ADVANCE_COMPETITION_ROUND'; payload: { roundIndex: number; advancedContestantIds: string[] } }
  | { type: 'UPDATE_COMPETITION_PRIZES'; payload: { prizes: CompetitionPrize[] } }
  | { type: 'UPDATE_COMPETITION_RULES'; payload: { text: string; shareWithEntrants?: boolean } }
  | { type: 'GENERATE_COMPETITION_RULES'; payload: { style?: 'tournament' | 'lounge' | 'battle' } }
  | { type: 'ADD_COMPETITION_CONTESTANT'; payload: { singerId: string; singerName: string; songTitle: string; artist: string; vocalGenre: string } }
  | { type: 'UPDATE_MONTHLY_PRIZES'; payload: { prizes: MonthlyPrize[] } }
  | { type: 'RESET_MONTHLY_SEASON'; payload: {} }
  | { type: 'CREATE_VENUE'; payload: { name: string; code: string; address?: string; city?: string; themeColor?: Venue['themeColor']; ownerId?: string; ownerName?: string } }
  | { type: 'SELECT_VENUE'; payload: { venueId: string } }
  | { type: 'UPDATE_VENUE'; payload: { venueId: string; updates: Partial<Venue> } }
  | { type: 'DELETE_VENUE'; payload: { venueId: string } }
  | { type: 'ADD_VENUE_PROMOTION'; payload: { venueId: string; promotion: Omit<VenuePromotion, 'id' | 'createdAt'> } }
  | { type: 'TOGGLE_VENUE_PROMOTION'; payload: { venueId: string; promotionId: string; active: boolean } }
  | { type: 'DELETE_VENUE_PROMOTION'; payload: { venueId: string; promotionId: string } }
  | { type: 'ADD_VENUE_CATALOG_SONG'; payload: { venueId: string; song: Omit<VenueSong, 'id'> } }
  | { type: 'REMOVE_VENUE_CATALOG_SONG'; payload: { venueId: string; songId: string } }
  | { type: 'ADD_VENUE_SINGER'; payload: { venueId: string; singer: Omit<VenueSinger, 'id' | 'lastVisit'> } }
  | { type: 'PING'; payload: {} }
  | { type: 'PONG'; payload: {} };
