import express, { Request, Response } from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { TRIVIA_DATABASE } from './src/data/triviaPacks.js';
import { KARAOKE_CATALOG } from './src/data/karaokeCatalog.js';
import { GoogleGenAI } from '@google/genai';
import {
  RoomState,
  SongRequest,
  WsMessage,
  User,
  LiveReaction,
  MediaDatabase,
  MediaTrack,
  Playlist,
  SingerProfile,
  SingerBadge,
  HostAnnouncement,
  CustomFX,
  SoundPadAssignment,
  LivePoll,
  SongWishlistRequest,
  AiSearchCheck,
  SocialProfile,
  SocialPost,
  WheelPrizeTier,
  WheelWinner,
  WheelCandidate,
  WheelGameState,
} from './src/types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'pulsebeat_dj_secret_jwt_key_999818';
const ENCRYPTION_KEY = crypto.scryptSync(process.env.STORAGE_ENCRYPTION_SECRET || 'pulsebeat-storage-key-salt', 'pulsebeat-salt', 32);

// --- SECURE AES-256-GCM ENCRYPTED STORAGE ENGINE ---
interface EncryptedEnvelope {
  iv: string;
  authTag: string;
  data: string;
}

function encryptData(plainText: string): EncryptedEnvelope {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(plainText, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return {
    iv: iv.toString('hex'),
    authTag,
    data: encrypted,
  };
}

function decryptData(envelope: EncryptedEnvelope): string {
  const iv = Buffer.from(envelope.iv, 'hex');
  const authTag = Buffer.from(envelope.authTag, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  decipher.setAuthTag(authTag);
  let decrypted = decipher.update(envelope.data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// Persistent Document Store with Encrypted Records
interface StoredUserRecord {
  id: string;
  emailHash: string;
  username: string;
  passwordHash: string;
  role: 'host' | 'player' | 'guest';
  encryptedProfile: EncryptedEnvelope;
  createdAt: number;
}

const usersDb = new Map<string, StoredUserRecord>();
const emailIndex = new Map<string, string>();
const USERS_STORAGE_FILE = path.join(__dirname, '.users_db.json');

function loadPersistedUsers() {
  try {
    if (fs.existsSync(USERS_STORAGE_FILE)) {
      const raw = fs.readFileSync(USERS_STORAGE_FILE, 'utf-8');
      const records: StoredUserRecord[] = JSON.parse(raw);
      if (Array.isArray(records)) {
        for (const rec of records) {
          usersDb.set(rec.id, rec);
          emailIndex.set(rec.emailHash, rec.id);
        }
      }
    }
  } catch (err) {
    console.error('Failed to load persisted users:', err);
  }
}

function savePersistedUsers() {
  try {
    const list = Array.from(usersDb.values());
    fs.writeFileSync(USERS_STORAGE_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save persisted users:', err);
  }
}

// Load existing persisted users on startup
loadPersistedUsers();

// Seed a default demo DJ Host account for instant testing if not already present
(async () => {
  const hostEmails = ['dj@crowdpilot.live', 'dj@pulsebeat.live'];
  for (const defaultHostEmail of hostEmails) {
    const emailHash = crypto.createHash('sha256').update(defaultHostEmail.toLowerCase()).digest('hex');
    if (!emailIndex.has(emailHash)) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash('djpass123', salt);

      const defaultUser: User = {
        id: defaultHostEmail === 'dj@crowdpilot.live' ? 'user_host_1' : 'user_host_legacy',
        username: 'DJ Maestro',
        email: defaultHostEmail,
        role: 'host',
        createdAt: Date.now(),
        stats: { triviaWins: 12, triviaScore: 4850, songsSung: 8, cheersReceived: 340 },
      };

      const encryptedProfile = encryptData(JSON.stringify(defaultUser));
      usersDb.set(defaultUser.id, {
        id: defaultUser.id,
        emailHash,
        username: defaultUser.username,
        passwordHash,
        role: defaultUser.role,
        encryptedProfile,
        createdAt: defaultUser.createdAt,
      });
      emailIndex.set(emailHash, defaultUser.id);
      savePersistedUsers();
    }
  }
})();

// --- SINGER PROFILES & BADGES REPOSITORY ---
const INITIAL_BADGES: Record<string, SingerBadge> = {
  first_mic: { id: 'first_mic', name: 'First Mic', icon: '🎤', tier: 'bronze', description: 'Performed your first karaoke track' },
  crowd_fav: { id: 'crowd_fav', name: 'Crowd Magnet', icon: '👏', tier: 'silver', description: 'Accumulated 10+ crowd upvotes' },
  stage_vet: { id: 'stage_vet', name: 'Stage Veteran', icon: '⭐', tier: 'gold', description: 'Completed 5+ live performances' },
  headliner: { id: 'headliner', name: 'CrowdPilot Royalty', icon: '👑', tier: 'platinum', description: '10+ profile visits & VIP crowd status' },
  on_fire: { id: 'on_fire', name: 'Fire Performer', icon: '🔥', tier: 'gold', description: 'Sung 3+ hot tracks in a session' },
};

const initialSingerProfiles: Record<string, SingerProfile> = {
  player_alex: {
    id: 'player_alex',
    username: 'Alex River',
    visitsCount: 14,
    followersCount: 8,
    followers: ['player_sam', 'player_jordan'],
    avatarColor: 'from-fuchsia-600 to-amber-500',
    performances: [
      { id: 'perf_1', songTitle: 'Don’t Stop Believin’', artist: 'Journey', keyShift: 0, performedAt: Date.now() - 3600000 * 2, upvotes: 9, genre: 'Classic Rock' },
      { id: 'perf_2', songTitle: 'Bohemian Rhapsody', artist: 'Queen', keyShift: 0, performedAt: Date.now() - 3600000 * 24, upvotes: 14, genre: 'Rock' },
      { id: 'perf_3', songTitle: 'Livin’ on a Prayer', artist: 'Bon Jovi', keyShift: 1, performedAt: Date.now() - 3600000 * 48, upvotes: 11, genre: 'Rock' },
    ],
    badges: [INITIAL_BADGES.first_mic, INITIAL_BADGES.crowd_fav, INITIAL_BADGES.stage_vet, INITIAL_BADGES.headliner],
  },
  player_sam: {
    id: 'player_sam',
    username: 'Sam Parker',
    visitsCount: 6,
    followersCount: 4,
    followers: ['player_alex'],
    avatarColor: 'from-cyan-500 to-blue-600',
    performances: [
      { id: 'perf_4', songTitle: 'I Want It That Way', artist: 'Backstreet Boys', keyShift: 1, performedAt: Date.now() - 3600000 * 5, upvotes: 6, genre: 'Pop' },
      { id: 'perf_5', songTitle: 'Mr. Brightside', artist: 'The Killers', keyShift: 0, performedAt: Date.now() - 3600000 * 30, upvotes: 8, genre: 'Indie Rock' },
    ],
    badges: [INITIAL_BADGES.first_mic, INITIAL_BADGES.crowd_fav],
  },
};

// --- MEDIA DATABASES & TRACKS STORAGE ---
const mediaDatabases: MediaDatabase[] = [
  {
    id: 'db_local_1',
    name: 'Main Karaoke Vault (Local Drive)',
    folderUrl: 'C:/Karaoke/MasterCollection/2026',
    source: 'local',
    trackCount: 12,
    lastSynced: Date.now() - 1000 * 60 * 60,
    formatCounts: { mp3: 4, 'cdg+mp3': 4, mp4: 3, wav: 1 },
  },
  {
    id: 'db_gdrive_1',
    name: 'Google Drive Cloud Archive',
    folderUrl: 'https://drive.google.com/drive/folders/1pUlsE_88_DriveKaraokeCloud',
    source: 'gdrive',
    trackCount: 8,
    lastSynced: Date.now() - 1000 * 60 * 120,
    formatCounts: { mp3: 2, 'cdg+mp3': 4, mp4: 1, wav: 1 },
  },
];

const mediaTracks: MediaTrack[] = [
  {
    id: 'track_1',
    title: 'Don’t Stop Believin’',
    artist: 'Journey',
    format: 'cdg+mp3',
    folderUrl: 'C:/Karaoke/MasterCollection/2026',
    filePath: 'Journey - Dont Stop Believin.cdg',
    key: 'E Maj',
    bpm: 119,
    genre: 'Classic Rock',
    era: '80s',
    durationSec: 251,
    source: 'local',
    databaseId: 'db_local_1',
    addedAt: Date.now() - 1000 * 3600 * 4,
  },
  {
    id: 'track_2',
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    format: 'mp4',
    folderUrl: 'C:/Karaoke/MasterCollection/2026',
    filePath: 'Queen - Bohemian Rhapsody (Karaoke Video 1080p).mp4',
    key: 'Bb Maj',
    bpm: 72,
    genre: 'Rock',
    era: '70s',
    durationSec: 354,
    source: 'local',
    databaseId: 'db_local_1',
    addedAt: Date.now() - 1000 * 3600 * 4,
  },
  {
    id: 'track_3',
    title: 'I Want It That Way',
    artist: 'Backstreet Boys',
    format: 'cdg+mp3',
    folderUrl: 'C:/Karaoke/MasterCollection/2026',
    filePath: 'Backstreet Boys - I Want It That Way.cdg',
    key: 'A Maj',
    bpm: 99,
    genre: 'Pop',
    era: '90s',
    durationSec: 213,
    source: 'local',
    databaseId: 'db_local_1',
    addedAt: Date.now() - 1000 * 3600 * 4,
  },
  {
    id: 'track_4',
    title: 'Mr. Brightside',
    artist: 'The Killers',
    format: 'mp3',
    folderUrl: 'C:/Karaoke/MasterCollection/2026',
    filePath: 'The Killers - Mr Brightside (Instrumental).mp3',
    key: 'Db Maj',
    bpm: 148,
    genre: 'Indie Rock',
    era: '2000s',
    durationSec: 222,
    source: 'local',
    databaseId: 'db_local_1',
    addedAt: Date.now() - 1000 * 3600 * 4,
  },
  {
    id: 'track_5',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    format: 'mp4',
    folderUrl: 'https://drive.google.com/drive/folders/1pUlsE_88_DriveKaraokeCloud',
    filePath: 'The Weeknd - Blinding Lights (Subtitled Karaoke).mp4',
    key: 'F Min',
    bpm: 171,
    genre: 'Synth-Pop',
    era: '2020s',
    durationSec: 200,
    source: 'gdrive',
    databaseId: 'db_gdrive_1',
    addedAt: Date.now() - 1000 * 3600 * 2,
  },
  {
    id: 'track_6',
    title: 'Flowers',
    artist: 'Miley Cyrus',
    format: 'cdg+mp3',
    folderUrl: 'https://drive.google.com/drive/folders/1pUlsE_88_DriveKaraokeCloud',
    filePath: 'Miley Cyrus - Flowers.cdg',
    key: 'A Min',
    bpm: 118,
    genre: 'Pop Anthem',
    era: '2020s',
    durationSec: 200,
    source: 'gdrive',
    databaseId: 'db_gdrive_1',
    addedAt: Date.now() - 1000 * 3600 * 2,
  },
  {
    id: 'track_7',
    title: 'Livin’ on a Prayer',
    artist: 'Bon Jovi',
    format: 'wav',
    folderUrl: 'C:/Karaoke/MasterCollection/2026',
    filePath: 'Bon Jovi - Livin On A Prayer (Studio Multitrack).wav',
    key: 'E Min',
    bpm: 123,
    genre: 'Classic Rock',
    era: '80s',
    durationSec: 248,
    source: 'local',
    databaseId: 'db_local_1',
    addedAt: Date.now() - 1000 * 3600 * 3,
  },
  {
    id: 'track_8',
    title: 'Espresso',
    artist: 'Sabrina Carpenter',
    format: 'mp3',
    folderUrl: 'https://drive.google.com/drive/folders/1pUlsE_88_DriveKaraokeCloud',
    filePath: 'Sabrina Carpenter - Espresso (HQ Karaoke).mp3',
    key: 'C Maj',
    bpm: 104,
    genre: 'Pop',
    era: '2020s',
    durationSec: 175,
    source: 'gdrive',
    databaseId: 'db_gdrive_1',
    addedAt: Date.now() - 1000 * 3600 * 2,
  },
];

const playlists: Playlist[] = [
  {
    id: 'pl_1',
    name: '🔥 Peak Energy Party Starters',
    description: 'Guaranteed dancefloor sing-alongs and crowd anthems',
    trackIds: ['track_1', 'track_3', 'track_4', 'track_5'],
    createdAt: Date.now() - 86400000,
    targetDurationMin: 15,
    tags: ['Party', 'Singalong', '80s-2000s'],
  },
  {
    id: 'pl_2',
    name: '🎸 Rock & Power Ballads',
    description: 'High vocal range crowd screamers and stadium classics',
    trackIds: ['track_1', 'track_2', 'track_7'],
    createdAt: Date.now() - 43200000,
    targetDurationMin: 14,
    tags: ['Rock', 'Guitar'],
  },
];

// --- SONG WISHLIST & 3-MONTH AI SEARCH REPOSITORY ---
const initialWishlist: SongWishlistRequest[] = [
  {
    id: 'wish_1',
    songTitle: 'Lose Yourself',
    artist: 'Eminem',
    preferredFormat: 'karaoke',
    notes: 'Need this for the 2000s rap battle!',
    requestedBy: 'Taylor M',
    requestedById: 'player_taylor',
    userRole: 'player',
    requestedAt: Date.now() - 1000 * 3600 * 36,
    status: 'searching',
    lastSearchAt: Date.now() - 1000 * 3600 * 12,
    nextScheduledSearchAt: Date.now() + 1000 * 3600 * 24 * 13,
    expiresAt: Date.now() + 1000 * 3600 * 24 * 76,
    searchScheduleNote: 'Searching global catalogs every 2 weeks for 3 months',
    upvotes: 7,
    upvotedBy: ['player_taylor', 'player_alex', 'player_sam'],
    aiSearchHistory: [
      {
        timestamp: Date.now() - 1000 * 3600 * 36,
        source: 'Karaoke Cloud Library',
        matchFound: false,
        confidence: 48,
        statusNote: 'Initial catalog scan: No licensed CDG file found. Scheduled bi-weekly scan cycle.',
      },
      {
        timestamp: Date.now() - 1000 * 3600 * 12,
        source: 'YouTube Karaoke Stems Engine',
        matchFound: true,
        matchTitle: 'Eminem - Lose Yourself (High-Def MP4 Instrumental + Synced Lyrics)',
        matchFormat: 'mp4',
        confidence: 92,
        statusNote: 'Track match verified with 92% confidence! Ready for DJ review & import.',
      },
    ],
  },
  {
    id: 'wish_2',
    songTitle: 'Cruel Summer',
    artist: 'Taylor Swift',
    preferredFormat: 'karaoke',
    notes: 'Crowd would go wild if the host gets this!',
    requestedBy: 'Jordan Lee',
    requestedById: 'player_jordan',
    userRole: 'player',
    requestedAt: Date.now() - 1000 * 3600 * 14,
    status: 'available',
    lastSearchAt: Date.now() - 1000 * 3600 * 2,
    nextScheduledSearchAt: Date.now() + 1000 * 3600 * 24 * 14,
    expiresAt: Date.now() + 1000 * 3600 * 24 * 89,
    searchScheduleNote: 'Searching global catalogs every 2 weeks for 3 months',
    upvotes: 11,
    upvotedBy: ['player_jordan', 'player_sam', 'player_alex', 'player_taylor'],
    aiSearchHistory: [
      {
        timestamp: Date.now() - 1000 * 3600 * 2,
        source: 'Digital Record Pool Archive',
        matchFound: true,
        matchTitle: 'Taylor Swift - Cruel Summer (Official CDG+MP3 Master Karaoke Stems)',
        matchFormat: 'cdg+mp3',
        confidence: 98,
        statusNote: 'Pristine CDG+MP3 package located with full vocal removal. 1-click importable into DJ vault!',
      },
    ],
  },
  {
    id: 'wish_3',
    songTitle: 'Midnight City',
    artist: 'M83',
    preferredFormat: 'music',
    notes: 'Epic synth drop for the dancefloor break',
    requestedBy: 'Sam Parker',
    requestedById: 'player_sam',
    userRole: 'player',
    requestedAt: Date.now() - 1000 * 3600 * 6,
    status: 'searching',
    lastSearchAt: Date.now() - 1000 * 3600 * 6,
    nextScheduledSearchAt: Date.now() + 1000 * 3600 * 24 * 14,
    expiresAt: Date.now() + 1000 * 3600 * 24 * 89,
    searchScheduleNote: 'Searching global catalogs every 2 weeks for 3 months',
    upvotes: 4,
    upvotedBy: ['player_sam', 'player_taylor'],
    aiSearchHistory: [
      {
        timestamp: Date.now() - 1000 * 3600 * 6,
        source: 'Google Drive Stems Pool',
        matchFound: true,
        matchTitle: 'M83 - Midnight City (320kbps MP3 / WAV Master)',
        matchFormat: 'mp3',
        confidence: 89,
        statusNote: 'High-bitrate DJ music track located. Next scheduled check in 14 days.',
      },
    ],
  },
];

// --- SOCIAL PROFILES & COMMUNITY FEED ---
export const socialProfiles: SocialProfile[] = [
  {
    id: 'user_host_1',
    name: 'DJ Maestro',
    handle: '@djmaestro',
    role: 'dj_host',
    bio: 'Resident DJ & Trivia Master at CrowdPilot Live. Spinning 80s Rock, Nu-Disco, and crowd singalong bangers.',
    avatarColor: 'from-fuchsia-600 via-pink-600 to-amber-500',
    verified: true,
    location: 'Metro Club Circuit',
    genres: ['Classic Rock', 'Pop Anthems', 'Nu-Disco', 'Karaoke Stems'],
    followersCount: 342,
    followingCount: 48,
    followers: ['player_alex', 'player_sam', 'player_jordan'],
    badges: ['👑 Headliner Host', '🎧 Master of Ceremonies', '⚡ Crowd Igniter'],
    topSongs: ['Don’t Stop Believin’', 'Mr. Brightside', 'Levels'],
    upcomingEvents: ['Friday Night Live Karaoke Bash', 'Sunday 90s Pop Retro Battle'],
  },
  {
    id: 'user_dj_neon',
    name: 'DJ NeonPulse',
    handle: '@neonpulse_official',
    role: 'dj_host',
    bio: 'Touring guest DJ specializing in 80s Synthwave, Electro Funk, and high-energy interactive trivia countdowns.',
    avatarColor: 'from-cyan-500 to-indigo-600',
    verified: true,
    location: 'West Coast Beats',
    genres: ['Synthwave', 'EDM', 'Retro Hits'],
    followersCount: 215,
    followingCount: 30,
    followers: ['player_alex', 'player_taylor'],
    badges: ['🎛️ Guest Resident', '🔥 Soundboard Sorcerer'],
    topSongs: ['Blinding Lights', 'One More Time', 'Midnight City'],
    upcomingEvents: ['Retro Synth & Karaoke Special - Next Saturday'],
  },
  {
    id: 'player_alex',
    name: 'Alex River',
    handle: '@alex_vocals',
    role: 'karaoke_performer',
    bio: 'Classic Rock vocalist & 3-time CrowdPilot Trivia Champion. Always ready for a Journey or Queen mic duel!',
    avatarColor: 'from-fuchsia-600 to-amber-500',
    verified: false,
    location: 'CrowdPilot Live Lounge',
    genres: ['Classic Rock', 'Power Ballads', 'Pop Rock'],
    followersCount: 18,
    followingCount: 12,
    followers: ['player_sam', 'player_jordan', 'user_host_1'],
    badges: ['🎤 First Mic', '👏 Crowd Magnet', '⭐ Stage Veteran', '👑 CrowdPilot Royalty'],
    topSongs: ['Don’t Stop Believin’', 'Bohemian Rhapsody', 'Livin’ on a Prayer'],
  },
  {
    id: 'player_sam',
    name: 'Sam Parker',
    handle: '@sam_singalong',
    role: 'karaoke_performer',
    bio: '90s boyband enthusiast & pop karaoke singer. Catch me on stage harmonizing with the crowd!',
    avatarColor: 'from-cyan-500 to-blue-600',
    verified: false,
    location: 'Lounge Floor',
    genres: ['90s Pop', 'R&B', 'Singalongs'],
    followersCount: 11,
    followingCount: 8,
    followers: ['player_alex', 'player_taylor'],
    badges: ['🎤 First Mic', '👏 Crowd Magnet'],
    topSongs: ['I Want It That Way', 'Mr. Brightside'],
  },
  {
    id: 'player_jordan',
    name: 'Jordan Lee',
    handle: '@jordan_hype',
    role: 'fan',
    bio: 'Biggest fan of live DJ karaoke battles & trivia buff. Upvoting everyone who takes the stage!',
    avatarColor: 'from-emerald-500 to-teal-600',
    verified: false,
    location: 'VIP Table #4',
    genres: ['Pop Anthems', 'Country Pop', 'Alternative'],
    followersCount: 7,
    followingCount: 19,
    followers: ['player_sam'],
    badges: ['🔥 Hype Generator', '🏆 Trivia Enthusiast'],
  },
];

const initialSocialPosts: SocialPost[] = [
  {
    id: 'post_1',
    authorId: 'user_host_1',
    authorName: 'DJ Maestro',
    authorHandle: '@djmaestro',
    authorRole: 'dj_host',
    authorAvatarColor: 'from-fuchsia-600 via-pink-600 to-amber-500',
    content: '🎉 Tonight’s live room is officially ROCKING! 2-for-1 draft specials at the main bar. Be sure to check the new Song Wishlist if your track isn’t in our vault yet—our AI scanner will track it down for you!',
    timestamp: Date.now() - 1000 * 60 * 45,
    likes: 18,
    likedBy: ['player_alex', 'player_sam', 'player_jordan'],
    type: 'set_announcement',
  },
  {
    id: 'post_2',
    authorId: 'player_alex',
    authorName: 'Alex River',
    authorHandle: '@alex_vocals',
    authorRole: 'karaoke_performer',
    authorAvatarColor: 'from-fuchsia-600 to-amber-500',
    content: 'Huge love to everyone who sang along during "Don’t Stop Believin’"! The crowd harmonies in the bridge gave me goosebumps! 🎤🔥',
    timestamp: Date.now() - 1000 * 60 * 20,
    likes: 14,
    likedBy: ['user_host_1', 'player_sam', 'player_jordan', 'player_taylor'],
    type: 'performance_clip',
    songTag: 'Journey - Don’t Stop Believin’',
    badgeAwarded: '👑 CrowdPilot Royalty',
  },
  {
    id: 'post_3',
    authorId: 'player_sam',
    authorName: 'Sam Parker',
    authorHandle: '@sam_singalong',
    authorRole: 'karaoke_performer',
    authorAvatarColor: 'from-cyan-500 to-blue-600',
    content: 'Just put in my request for "I Want It That Way"! Anyone else ready to hit that key change with me? Let’s go! 👏',
    timestamp: Date.now() - 1000 * 60 * 8,
    likes: 9,
    likedBy: ['player_alex', 'player_jordan'],
    type: 'song_request_hype',
    songTag: 'Backstreet Boys - I Want It That Way',
  },
  {
    id: 'post_4',
    authorId: 'player_jordan',
    authorName: 'Jordan Lee',
    authorHandle: '@jordan_hype',
    authorRole: 'fan',
    authorAvatarColor: 'from-emerald-500 to-teal-600',
    content: 'Shoutout to DJ Maestro for spinning the crowd trivia between karaoke rounds! Scored 210 pts on the 80s movie music round! 🏆',
    timestamp: Date.now() - 1000 * 60 * 2,
    likes: 6,
    likedBy: ['user_host_1', 'player_alex'],
    type: 'shoutout',
  },
];

// --- AI SEARCH SIMULATOR ENGINE ---
function executeAiCatalogScan(songTitle: string, artist: string, preferredFormat: 'karaoke' | 'music' | 'any'): AiSearchCheck {
  const sources = [
    'Karaoke Cloud Master Library',
    'YouTube Karaoke Stems Engine',
    'Digital Record Pool CDG Archive',
    'Google Drive Audio Vault',
    'Global Stem Separation Model',
  ];
  const chosenSource = sources[Math.floor(Math.random() * sources.length)];
  const confidence = Math.floor(Math.random() * 16) + 84; // 84% - 99%

  const isKaraoke = preferredFormat === 'karaoke' || (preferredFormat === 'any' && Math.random() > 0.3);
  const matchFormat = isKaraoke ? (Math.random() > 0.5 ? 'cdg+mp3' : 'mp4') : (Math.random() > 0.5 ? 'mp3' : 'wav');

  return {
    timestamp: Date.now(),
    source: chosenSource,
    matchFound: true,
    matchTitle: `${artist} - ${songTitle} (${isKaraoke ? 'Full Karaoke Stems + Synced Lyrics' : 'Master Audio Track'})`,
    matchFormat,
    statusNote: `Automated AI Agent found high-fidelity match (${confidence}% confidence) on ${chosenSource}. Formatted as ${matchFormat.toUpperCase()}.`,
    confidence,
    downloadUrl: `https://pulsebeat-vault.internal/tracks/preview_${encodeURIComponent(songTitle.toLowerCase().replace(/\s+/g, '_'))}`,
  };
}

// --- ROOM STATE ---
const initialRoomState: RoomState = {
  roomCode: 'PULSE',
  hostName: 'DJ Maestro',
  activeMode: 'mixed',
  currentSong: {
    id: 'song_init_1',
    songTitle: 'Don’t Stop Believin’',
    artist: 'Journey',
    genre: 'Classic Rock',
    era: '80s',
    singerName: 'Alex River',
    singerId: 'player_alex',
    keyShift: 0,
    notes: 'Bring the crowd energy for the chorus!',
    upvotes: 6,
    upvotedBy: ['player_1', 'player_2', 'player_3'],
    status: 'playing',
    requestedAt: Date.now() - 1000 * 60 * 3,
    playedAt: Date.now() - 1000 * 30,
  },
  songQueue: [
    {
      id: 'song_init_2',
      songTitle: 'I Want It That Way',
      artist: 'Backstreet Boys',
      genre: 'Pop',
      era: '90s',
      singerName: 'Sam Parker',
      singerId: 'player_sam',
      keyShift: 1,
      notes: 'Harmonies ready',
      upvotes: 4,
      upvotedBy: ['player_4', 'player_5'],
      status: 'pending',
      requestedAt: Date.now() - 1000 * 60 * 2,
    },
    {
      id: 'song_init_3',
      songTitle: 'Mr. Brightside',
      artist: 'The Killers',
      genre: 'Indie Rock',
      era: '2000s',
      singerName: 'Taylor M',
      keyShift: 0,
      notes: 'Crowd jumping anticipated!',
      upvotes: 3,
      upvotedBy: ['player_6'],
      status: 'pending',
      requestedAt: Date.now() - 1000 * 45,
    },
  ],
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
  leaderboard: [
    { playerId: 'player_alex', username: 'Alex River', score: 320, streak: 3, avatarSeed: 'alex' },
    { playerId: 'player_sam', username: 'Sam Parker', score: 250, streak: 2, avatarSeed: 'sam' },
    { playerId: 'player_jordan', username: 'Jordan Lee', score: 210, streak: 1, avatarSeed: 'jordan' },
    { playerId: 'player_taylor', username: 'Taylor M', score: 180, streak: 1, avatarSeed: 'taylor' },
  ],
  connectedClientsCount: 1,
  recentReactions: [],
  activeAnnouncement: {
    id: 'ann_init',
    text: '🍹 Happy Hour Special: 2-for-1 draft beers & signature cocktails at the main bar until 10 PM!',
    category: 'specials',
    active: true,
    timestamp: Date.now(),
  },
  singerProfiles: initialSingerProfiles,
  activeVideoFx: null,
  customFxList: [],
  activePoll: null,
  songWishlist: initialWishlist,
  socialPosts: initialSocialPosts,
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

let currentRoomState: RoomState = { ...initialRoomState };

// --- SINGER FORTUNE WHEEL CANDIDATES & QUEUE EXTRACTOR ---
function getWheelCandidates(): WheelCandidate[] {
  const candidatesMap = new Map<string, WheelCandidate>();

  // 1. From current singing performer
  if (currentRoomState.currentSong && currentRoomState.currentSong.singerId) {
    const sId = currentRoomState.currentSong.singerId;
    const hasWon = (currentRoomState.wheelGameState?.nightWinners || []).some((w) => w.singerId === sId);
    candidatesMap.set(sId, {
      singerId: sId,
      singerName: currentRoomState.currentSong.singerName,
      songTitle: currentRoomState.currentSong.songTitle,
      avatarColor: 'from-fuchsia-600 to-amber-500',
      hasWonTonight: hasWon,
    });
  }

  // 2. From active karaoke song queue
  (currentRoomState.songQueue || []).forEach((item) => {
    if (item.singerId && !candidatesMap.has(item.singerId)) {
      const hasWon = (currentRoomState.wheelGameState?.nightWinners || []).some((w) => w.singerId === item.singerId);
      candidatesMap.set(item.singerId, {
        singerId: item.singerId,
        singerName: item.singerName,
        songTitle: item.songTitle,
        avatarColor: 'from-cyan-500 to-blue-600',
        hasWonTonight: hasWon,
      });
    }
  });

  // 3. From registered singer profiles
  Object.values(currentRoomState.singerProfiles || {}).forEach((profile) => {
    if (!candidatesMap.has(profile.id)) {
      const hasWon = (currentRoomState.wheelGameState?.nightWinners || []).some((w) => w.singerId === profile.id);
      candidatesMap.set(profile.id, {
        singerId: profile.id,
        singerName: profile.username,
        avatarColor: profile.avatarColor || 'from-emerald-500 to-teal-600',
        hasWonTonight: hasWon,
      });
    }
  });

  // Ensure minimum demo singers for vibrant multi-slice wheel visuals
  const fallbackSingers = [
    { singerId: 'player_alex', singerName: 'Alex River', avatarColor: 'from-fuchsia-600 to-amber-500', songTitle: 'Don’t Stop Believin’' },
    { singerId: 'player_sam', singerName: 'Sam Parker', avatarColor: 'from-cyan-500 to-blue-600', songTitle: 'I Want It That Way' },
    { singerId: 'player_jordan', singerName: 'Jordan Lee', avatarColor: 'from-emerald-500 to-teal-600', songTitle: 'Sweet Caroline' },
    { singerId: 'player_taylor', singerName: 'Taylor M', avatarColor: 'from-violet-500 to-purple-600', songTitle: 'Cruel Summer' },
    { singerId: 'player_casey', singerName: 'Casey Morgan', avatarColor: 'from-rose-500 to-pink-600', songTitle: 'Rolling in the Deep' },
    { singerId: 'player_riley', singerName: 'Riley Brooks', avatarColor: 'from-amber-500 to-orange-600', songTitle: 'Livin’ on a Prayer' },
  ];

  fallbackSingers.forEach((fs) => {
    if (candidatesMap.size < 6 && !candidatesMap.has(fs.singerId)) {
      const hasWon = (currentRoomState.wheelGameState?.nightWinners || []).some((w) => w.singerId === fs.singerId);
      candidatesMap.set(fs.singerId, {
        ...fs,
        hasWonTonight: hasWon,
      });
    }
  });

  return Array.from(candidatesMap.values());
}
const customFxDb = new Map<string, CustomFX>();

// Track player answers for current question: playerId -> optionIndex
const playerAnswersMap = new Map<string, { optionIndex: number; answeredAt: number }>();
let triviaTimerInterval: NodeJS.Timeout | null = null;

// --- HTTP SERVER SETUP ---
const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const server = createServer(app);
const wss = new WebSocketServer({ server });

interface ExtendedWebSocket extends WebSocket {
  isAlive: boolean;
  playerId?: string;
  username?: string;
  role?: string;
}

const connectedSockets = new Set<ExtendedWebSocket>();

function broadcast(msg: WsMessage) {
  const json = JSON.stringify(msg);
  connectedSockets.forEach((ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(json);
    }
  });
}

function broadcastRoomState() {
  currentRoomState.connectedClientsCount = connectedSockets.size;
  broadcast({
    type: 'ROOM_STATE',
    payload: currentRoomState,
  });
}

// REST Authentication Endpoints
app.post('/api/auth/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, email, password, role = 'player' } = req.body;
    if (!username || !email || !password) {
      res.status(400).json({ error: 'Username, email, and password are required' });
      return;
    }

    const emailHash = crypto.createHash('sha256').update(email.toLowerCase().trim()).digest('hex');
    if (emailIndex.has(emailHash)) {
      res.status(400).json({ error: 'An account with this email already exists' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const userId = 'usr_' + crypto.randomUUID().slice(0, 8);

    const newUser: User = {
      id: userId,
      username: username.trim(),
      email: email.trim(),
      role: role as 'host' | 'player' | 'guest',
      createdAt: Date.now(),
      stats: { triviaWins: 0, triviaScore: 0, songsSung: 0, cheersReceived: 0 },
    };

    const encryptedProfile = encryptData(JSON.stringify(newUser));

    usersDb.set(userId, {
      id: userId,
      emailHash,
      username: newUser.username,
      passwordHash,
      role: newUser.role,
      encryptedProfile,
      createdAt: newUser.createdAt,
    });
    emailIndex.set(emailHash, userId);
    savePersistedUsers();

    const token = jwt.sign({ id: userId, username: newUser.username, role: newUser.role }, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({ token, user: newUser });
  } catch (err: unknown) {
    console.error('Registration error', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Firebase Auth & Google Account Sync Endpoint
app.post('/api/auth/firebase-sync', async (req: Request, res: Response): Promise<void> => {
  try {
    const { uid, email, displayName, role = 'player', avatar } = req.body;
    if (!uid) {
      res.status(400).json({ error: 'UID is required' });
      return;
    }

    const normalizedEmail = (email || `${uid}@firebase.crowdpilot.live`).toLowerCase().trim();
    const emailHash = crypto.createHash('sha256').update(normalizedEmail).digest('hex');
    let userId = emailIndex.get(emailHash) || `usr_fb_${uid.slice(0, 10)}`;
    let user: User;

    if (usersDb.has(userId)) {
      const record = usersDb.get(userId)!;
      try {
        const decryptedJson = decryptData(record.encryptedProfile);
        user = JSON.parse(decryptedJson);
        if (displayName && user.username !== displayName) {
          user.username = displayName;
        }
      } catch {
        user = {
          id: userId,
          username: displayName || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          role: role as 'host' | 'player' | 'guest',
          createdAt: Date.now(),
          stats: { triviaWins: 0, triviaScore: 0, songsSung: 0, cheersReceived: 0 },
        };
      }
    } else {
      user = {
        id: userId,
        username: displayName || normalizedEmail.split('@')[0] || 'CrowdPilot Star',
        email: normalizedEmail,
        role: role as 'host' | 'player' | 'guest',
        createdAt: Date.now(),
        stats: { triviaWins: 0, triviaScore: 0, songsSung: 0, cheersReceived: 0 },
      };

      const encryptedProfile = encryptData(JSON.stringify(user));
      usersDb.set(userId, {
        id: userId,
        emailHash,
        username: user.username,
        passwordHash: 'FIREBASE_AUTH_MANAGED',
        role: user.role,
        encryptedProfile,
        createdAt: user.createdAt,
      });
      emailIndex.set(emailHash, userId);
      savePersistedUsers();
    }

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({ token, user });
  } catch (err: unknown) {
    console.error('Firebase sync error', err);
    res.status(500).json({ error: 'Failed to sync Firebase session' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const emailHash = crypto.createHash('sha256').update(email.toLowerCase().trim()).digest('hex');
    const userId = emailIndex.get(emailHash);
    if (!userId) {
      res.status(401).json({ error: 'No account found with this email. Please check spelling or switch to Sign Up.' });
      return;
    }

    const record = usersDb.get(userId);
    if (!record) {
      res.status(401).json({ error: 'User record not found in database' });
      return;
    }

    const isMatch = await bcrypt.compare(password, record.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Incorrect password. Please verify your credentials or try Google Sign-In.' });
      return;
    }

    const decryptedJson = decryptData(record.encryptedProfile);
    const user: User = JSON.parse(decryptedJson);

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, {
      expiresIn: '7d',
    });

    res.json({ token, user });
  } catch (err: unknown) {
    console.error('Login error', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

app.get('/api/auth/me', (req: Request, res: Response): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'No token provided' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
    const record = usersDb.get(decoded.id);
    if (!record) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const user: User = JSON.parse(decryptData(record.encryptedProfile));
    res.json({ user });
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
});

// Song Catalog Endpoint
app.get('/api/songs/catalog', (_req: Request, res: Response) => {
  res.json({ catalog: KARAOKE_CATALOG });
});

// Trivia Packs Endpoint
app.get('/api/trivia/questions', (req: Request, res: Response) => {
  const { topic, era } = req.query;
  let questions = TRIVIA_DATABASE;
  if (topic && topic !== 'all') {
    questions = questions.filter((q) => q.topic === topic);
  }
  if (era && era !== 'all') {
    questions = questions.filter((q) => q.era === era || q.era === 'all');
  }
  res.json({ questions });
});

// Current Room State Endpoint
app.get('/api/room/state', (_req: Request, res: Response) => {
  currentRoomState.connectedClientsCount = connectedSockets.size;
  res.json({ roomState: currentRoomState });
});

// --- MEDIA DATABASES & TRACKS API ---
app.get('/api/media/databases', (_req: Request, res: Response) => {
  res.json({ databases: mediaDatabases });
});

app.post('/api/media/databases', (req: Request, res: Response) => {
  const { name, folderUrl, source = 'local' } = req.body;
  if (!name || !folderUrl) {
    res.status(400).json({ error: 'Database name and folder URL are required' });
    return;
  }

  const newDb: MediaDatabase = {
    id: 'db_' + crypto.randomUUID().slice(0, 8),
    name: name.trim(),
    folderUrl: folderUrl.trim(),
    source,
    trackCount: 0,
    lastSynced: Date.now(),
    formatCounts: { mp3: 0, 'cdg+mp3': 0, mp4: 0, wav: 0 },
  };

  mediaDatabases.push(newDb);
  res.json({ database: newDb });
});

app.get('/api/media/tracks', (req: Request, res: Response) => {
  const { databaseId, format, query } = req.query;
  let filtered = [...mediaTracks];

  if (databaseId) {
    filtered = filtered.filter((t) => t.databaseId === databaseId);
  }
  if (format && format !== 'all') {
    filtered = filtered.filter((t) => t.format === format);
  }
  if (query) {
    const q = String(query).toLowerCase();
    filtered = filtered.filter(
      (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || t.genre.toLowerCase().includes(q)
    );
  }

  res.json({ tracks: filtered });
});

app.post('/api/media/scan-folder', (req: Request, res: Response) => {
  const { databaseId, tracks } = req.body;
  const db = mediaDatabases.find((d) => d.id === databaseId);
  if (!db) {
    res.status(404).json({ error: 'Database not found' });
    return;
  }

  if (Array.isArray(tracks) && tracks.length > 0) {
    tracks.forEach((t: Partial<MediaTrack>) => {
      const newTrack: MediaTrack = {
        id: 'track_' + crypto.randomUUID().slice(0, 8),
        title: t.title || 'Untitled Track',
        artist: t.artist || 'Unknown Artist',
        format: t.format || 'mp3',
        folderUrl: db.folderUrl,
        filePath: t.filePath || `${t.artist || 'Track'} - ${t.title || 'Song'}.${t.format || 'mp3'}`,
        key: t.key || 'C Maj',
        bpm: t.bpm || 120,
        genre: t.genre || 'General',
        era: t.era || '2000s',
        durationSec: t.durationSec || 210,
        source: db.source,
        databaseId: db.id,
        addedAt: Date.now(),
      };
      mediaTracks.push(newTrack);
    });
  }

  // Recalculate counts
  const dbTracks = mediaTracks.filter((t) => t.databaseId === db.id);
  db.trackCount = dbTracks.length;
  db.lastSynced = Date.now();
  db.formatCounts = {
    mp3: dbTracks.filter((t) => t.format === 'mp3').length,
    'cdg+mp3': dbTracks.filter((t) => t.format === 'cdg+mp3').length,
    mp4: dbTracks.filter((t) => t.format === 'mp4').length,
    wav: dbTracks.filter((t) => t.format === 'wav').length,
  };

  res.json({ database: db, addedCount: tracks?.length || 0 });
});

// Playlists API
app.get('/api/playlists', (_req: Request, res: Response) => {
  res.json({ playlists });
});

app.post('/api/playlists', (req: Request, res: Response) => {
  const { name, description, trackIds, targetDurationMin, tags } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Playlist name is required' });
    return;
  }

  const newPlaylist: Playlist = {
    id: 'pl_' + crypto.randomUUID().slice(0, 8),
    name: name.trim(),
    description: description?.trim() || '',
    trackIds: trackIds || [],
    createdAt: Date.now(),
    targetDurationMin,
    tags,
  };

  playlists.push(newPlaylist);
  res.json({ playlist: newPlaylist });
});

app.post('/api/playlists/generate', (req: Request, res: Response) => {
  const { era, format, energyLevel, count = 5 } = req.body;
  let pool = [...mediaTracks];

  if (era && era !== 'all') {
    pool = pool.filter((t) => t.era === era);
  }
  if (format && format !== 'all') {
    pool = pool.filter((t) => t.format === format);
  }
  if (pool.length === 0) pool = [...mediaTracks];

  // Shuffle and pick
  const shuffled = pool.sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, count);

  const genName = `Generated ${era ? era.toUpperCase() : 'Party'} Mix (${selected.length} tracks)`;
  const newPlaylist: Playlist = {
    id: 'pl_' + crypto.randomUUID().slice(0, 8),
    name: genName,
    description: `Auto-generated set for ${energyLevel || 'party energy'} focusing on ${format || 'all formats'}.`,
    trackIds: selected.map((t) => t.id),
    createdAt: Date.now(),
    targetDurationMin: Math.round(selected.reduce((acc, t) => acc + t.durationSec, 0) / 60),
    tags: [era || 'All Eras', format || 'Multi-Format'],
  };

  playlists.unshift(newPlaylist);
  res.json({ playlist: newPlaylist });
});

// Custom FX Endpoints
app.get('/api/fx', (_req: Request, res: Response) => {
  res.json({ customFx: Array.from(customFxDb.values()) });
});

app.post('/api/fx/upload', (req: Request, res: Response) => {
  const fx: CustomFX = req.body;
  if (!fx || !fx.name) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }
  customFxDb.set(fx.id, fx);
  if (!currentRoomState.customFxList.some((f) => f.id === fx.id)) {
    currentRoomState.customFxList.push(fx);
  }
  broadcastRoomState();
  res.json({ fx });
});

// ============================================================================
// LYRIA AI MUSIC & SOUND FX GENERATOR (lyria-3-clip-preview / lyria-3-pro-preview)
// ============================================================================
app.post('/api/lyria/generate-sfx', async (req: Request, res: Response): Promise<void> => {
  try {
    const { prompt, model = 'lyria-3-clip-preview', name, padId, icon = '✨' } = req.body;
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Sound prompt description is required' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(403).json({
        error: 'GEMINI_API_KEY is not configured. Lyria music generation requires an active paid API key.',
        needsKey: true,
      });
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const selectedModel = model === 'lyria-3-pro-preview' ? 'lyria-3-pro-preview' : 'lyria-3-clip-preview';

    // Call Lyria music generation using generateContentStream
    const responseStream = await ai.models.generateContentStream({
      model: selectedModel,
      contents: `High-impact DJ sound effect or music sting: ${prompt.trim()}. Dynamic, punchy audio suitable for live crowd performance on a DJ soundboard.`,
    });

    let audioBase64 = '';
    let mimeType = 'audio/wav';
    let lyrics = '';

    for await (const chunk of responseStream) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;

      for (const part of parts) {
        if (part.inlineData?.data) {
          if (!audioBase64 && part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          audioBase64 += part.inlineData.data;
        }
        if (part.text && !lyrics) {
          lyrics = part.text;
        }
      }
    }

    if (!audioBase64) {
      res.status(502).json({ error: 'Lyria model returned empty audio stream. Please try a different descriptive prompt.' });
      return;
    }

    const audioUrl = `data:${mimeType};base64,${audioBase64}`;
    const generatedFx: CustomFX = {
      id: 'lyria_' + crypto.randomUUID().slice(0, 8),
      name: name || prompt.slice(0, 30),
      type: 'audio',
      format: mimeType.includes('mp3') ? 'mp3' : 'wav',
      mediaUrl: audioUrl,
      durationSec: selectedModel === 'lyria-3-clip-preview' ? 8 : 30,
      icon: icon || '✨',
      addedBy: 'Lyria AI Engine',
      timestamp: Date.now(),
    };

    // Auto-assign to requested pad button if specified
    if (padId) {
      const idx = (currentRoomState.soundPads || []).findIndex((p) => p.id === padId);
      if (idx !== -1) {
        currentRoomState.soundPads[idx] = {
          ...currentRoomState.soundPads[idx],
          label: name || prompt.slice(0, 16),
          icon: icon || '✨',
          soundType: 'lyria',
          audioUrl,
          modelUsed: selectedModel,
          prompt,
          assignedAt: Date.now(),
        };
        broadcastRoomState();
      }
    }

    // Add to custom FX bank for DJ library
    if (!currentRoomState.customFxList.some((f) => f.id === generatedFx.id)) {
      currentRoomState.customFxList.unshift(generatedFx);
      customFxDb.set(generatedFx.id, generatedFx);
      broadcastRoomState();
    }

    res.json({
      success: true,
      audioUrl,
      fx: generatedFx,
      modelUsed: selectedModel,
      prompt,
      lyrics,
    });
  } catch (err: unknown) {
    console.error('Lyria generation failure:', err);
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: `Lyria generation error: ${msg}` });
  }
});

// Soundboard Pads Assignment Endpoints
app.get('/api/soundpads', (_req: Request, res: Response) => {
  res.json({ soundPads: currentRoomState.soundPads || [] });
});

app.post('/api/soundpads/assign', (req: Request, res: Response) => {
  const { padId, assignment } = req.body;
  if (!padId || !assignment) {
    res.status(400).json({ error: 'padId and assignment are required' });
    return;
  }
  const idx = (currentRoomState.soundPads || []).findIndex((p) => p.id === padId);
  if (idx !== -1) {
    currentRoomState.soundPads[idx] = {
      ...currentRoomState.soundPads[idx],
      ...assignment,
      assignedAt: Date.now(),
    };
    broadcastRoomState();
    res.json({ success: true, pad: currentRoomState.soundPads[idx] });
  } else {
    res.status(404).json({ error: 'Sound pad not found' });
  }
});

app.post('/api/soundpads/reset', (_req: Request, res: Response) => {
  currentRoomState.soundPads = [
    { id: 'pad_1', label: 'Air Horn', icon: '🎺', color: 'from-amber-500 to-orange-600', description: 'DJ Reggaeton Drop', soundType: 'synth', synthSoundId: 'airhorn', assignedAt: Date.now() },
    { id: 'pad_2', label: 'Scratch', icon: '💿', color: 'from-fuchsia-600 to-pink-600', description: 'Vinyl Rewind', soundType: 'synth', synthSoundId: 'scratch', assignedAt: Date.now() },
    { id: 'pad_3', label: 'Crowd Roar', icon: '👏', color: 'from-emerald-500 to-teal-600', description: 'Applause Swell', soundType: 'synth', synthSoundId: 'cheer', assignedAt: Date.now() },
    { id: 'pad_4', label: 'Wrong Buzz', icon: '❌', color: 'from-red-600 to-rose-700', description: 'Game Buzzer', soundType: 'synth', synthSoundId: 'buzzer', assignedAt: Date.now() },
    { id: 'pad_5', label: 'Correct Ding', icon: '✨', color: 'from-cyan-500 to-blue-600', description: 'Trivia Point', soundType: 'synth', synthSoundId: 'ding', assignedAt: Date.now() },
    { id: 'pad_6', label: 'Drumroll', icon: '🥁', color: 'from-purple-600 to-indigo-600', description: 'Suspense Build', soundType: 'synth', synthSoundId: 'drumroll', assignedAt: Date.now() },
    { id: 'pad_7', label: 'Fanfare', icon: '🏆', color: 'from-yellow-400 to-amber-600', description: 'Winner Anthem', soundType: 'synth', synthSoundId: 'fanfare', assignedAt: Date.now() },
    { id: 'pad_8', label: 'Urgent Tick', icon: '⏱️', color: 'from-violet-600 to-purple-800', description: 'Countdown Beat', soundType: 'synth', synthSoundId: 'clock', assignedAt: Date.now() },
  ];
  broadcastRoomState();
  res.json({ success: true, soundPads: currentRoomState.soundPads });
});

// --- SINGER FORTUNE WHEEL REST ENDPOINTS ---
app.get('/api/wheel/state', (_req: Request, res: Response) => {
  res.json({ wheelGameState: currentRoomState.wheelGameState });
});

app.post('/api/wheel/start', (req: Request, res: Response) => {
  const { roundNumber } = req.body;
  const candidates = getWheelCandidates();
  const rNum = roundNumber || currentRoomState.wheelGameState.roundNumber || 1;
  const ladder = currentRoomState.wheelGameState.prizeLadder;
  const currentPrize = ladder[Math.min(rNum - 1, ladder.length - 1)];

  const cueSingers = candidates.filter((c) => {
    const inQueue = currentRoomState.songQueue.some((q) => q.singerId === c.singerId);
    const isCurrent = currentRoomState.currentSong?.singerId === c.singerId;
    return inQueue || isCurrent;
  });
  const eligibleFromCue = cueSingers.filter((c) => !c.hasWonTonight);
  const eligibleAny = candidates.filter((c) => !c.hasWonTonight);
  const pool = eligibleFromCue.length > 0 ? eligibleFromCue : (eligibleAny.length > 0 ? eligibleAny : candidates);
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  currentRoomState.wheelGameState = {
    ...currentRoomState.wheelGameState,
    status: 'waiting_for_spin',
    roundNumber: rNum,
    currentPrize,
    candidates,
    chosenSpinner: {
      singerId: chosen.singerId,
      singerName: chosen.singerName,
      chosenAt: Date.now(),
    },
    winningCandidate: null,
    targetSliceIndex: 0,
    lastUpdated: Date.now(),
  };

  broadcastRoomState();
  broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'fanfare' } });
  res.json({ success: true, wheelGameState: currentRoomState.wheelGameState });
});

// --- VIRTUAL HOST AUDIBLE ANNOUNCEMENTS REST ENDPOINTS ---
app.get('/api/virtual-host/config', (_req: Request, res: Response) => {
  res.json({ virtualHost: currentRoomState.autopilotConfig?.virtualHost });
});

app.post('/api/virtual-host/config', (req: Request, res: Response) => {
  const { config } = req.body;
  if (!config) {
    res.status(400).json({ error: 'Config is required' });
    return;
  }
  const prevEnabled = currentRoomState.autopilotConfig?.virtualHost?.enabled;
  currentRoomState.autopilotConfig.virtualHost = {
    ...currentRoomState.autopilotConfig.virtualHost,
    ...config,
  };
  const nextEnabled = currentRoomState.autopilotConfig.virtualHost.enabled;
  broadcastRoomState();
  if (!prevEnabled && nextEnabled) {
    triggerVirtualHostSpeech('Virtual Host is now active! Ready to introduce all singers and crowd events.', 'virtual_host_toggled', { force: true });
  }
  res.json({ success: true, virtualHost: currentRoomState.autopilotConfig.virtualHost });
});

app.post('/api/virtual-host/speak', async (req: Request, res: Response) => {
  const { text, cueType = 'custom', force = true } = req.body;
  if (!text) {
    res.status(400).json({ error: 'Announcement text is required' });
    return;
  }
  await triggerVirtualHostSpeech(text, cueType, { force });
  res.json({ success: true, text, cueType });
});

// --- SONG WISHLIST REST ENDPOINTS ---
app.get('/api/wishlist', (_req: Request, res: Response) => {
  res.json({ wishlist: currentRoomState.songWishlist || [] });
});

app.post('/api/wishlist/search-now', (req: Request, res: Response) => {
  const { songTitle, artist, preferredFormat } = req.body;
  if (!songTitle || !artist) {
    res.status(400).json({ error: 'Song title and artist are required' });
    return;
  }
  const scanResult = executeAiCatalogScan(songTitle, artist, preferredFormat || 'any');
  res.json({ result: scanResult });
});

// --- SOCIAL COMMUNITY REST ENDPOINTS ---
app.get('/api/social/profiles', (_req: Request, res: Response) => {
  res.json({ profiles: socialProfiles });
});

app.get('/api/social/posts', (_req: Request, res: Response) => {
  res.json({ posts: currentRoomState.socialPosts || [] });
});

// --- WEBSOCKET EVENT HANDLING ---
wss.on('connection', (ws: ExtendedWebSocket) => {
  ws.isAlive = true;
  connectedSockets.add(ws);

  currentRoomState.connectedClientsCount = connectedSockets.size;
  ws.send(JSON.stringify({ type: 'ROOM_STATE', payload: currentRoomState }));

  ws.on('pong', () => {
    ws.isAlive = true;
  });

  ws.on('message', (data: string) => {
    try {
      const msg: WsMessage = JSON.parse(data.toString());
      handleWsMessage(ws, msg);
    } catch (e) {
      console.error('Failed to parse WS message', e);
    }
  });

  ws.on('close', () => {
    connectedSockets.delete(ws);
    broadcastRoomState();
  });
});

const pingInterval = setInterval(() => {
  wss.clients.forEach((ws) => {
    const extWs = ws as ExtendedWebSocket;
    if (!extWs.isAlive) {
      connectedSockets.delete(extWs);
      return extWs.terminate();
    }
    extWs.isAlive = false;
    extWs.ping();
  });
}, 25000);

wss.on('close', () => {
  clearInterval(pingInterval);
  if (triviaTimerInterval) clearInterval(triviaTimerInterval);
});

function evaluateSingerBadges(profile: SingerProfile) {
  const currentBadgeIds = new Set(profile.badges.map((b) => b.id));

  if (profile.performances.length >= 1 && !currentBadgeIds.has('first_mic')) {
    profile.badges.push(INITIAL_BADGES.first_mic);
  }
  const totalUpvotes = profile.performances.reduce((acc, p) => acc + p.upvotes, 0);
  if (totalUpvotes >= 10 && !currentBadgeIds.has('crowd_fav')) {
    profile.badges.push(INITIAL_BADGES.crowd_fav);
  }
  if (profile.performances.length >= 5 && !currentBadgeIds.has('stage_vet')) {
    profile.badges.push(INITIAL_BADGES.stage_vet);
  }
  if (profile.visitsCount >= 10 && !currentBadgeIds.has('headliner')) {
    profile.badges.push(INITIAL_BADGES.headliner);
  }
  if (profile.performances.length >= 3 && !currentBadgeIds.has('on_fire')) {
    profile.badges.push(INITIAL_BADGES.on_fire);
  }
}

function handleWsMessage(ws: ExtendedWebSocket, msg: WsMessage) {
  switch (msg.type) {
    case 'JOIN_ROOM': {
      const { playerId, username, role } = msg.payload;
      ws.playerId = playerId;
      ws.username = username;
      ws.role = role;

      if (!currentRoomState.leaderboard.some((p) => p.playerId === playerId)) {
        currentRoomState.leaderboard.push({
          playerId,
          username,
          score: 0,
          streak: 0,
          avatarSeed: username.toLowerCase().replace(/[^a-z0-9]/g, ''),
        });
      }

      // Ensure singer profile exists
      if (!currentRoomState.singerProfiles[playerId]) {
        currentRoomState.singerProfiles[playerId] = {
          id: playerId,
          username,
          visitsCount: 1,
          followersCount: 0,
          followers: [],
          avatarColor: 'from-fuchsia-600 to-amber-500',
          performances: [],
          badges: [],
        };
      }

      broadcastRoomState();
      break;
    }

    case 'SUBMIT_SONG': {
      const newSong: SongRequest = {
        ...msg.payload,
        id: 'song_' + crypto.randomUUID().slice(0, 8),
        upvotes: 1,
        upvotedBy: [msg.payload.singerId || 'guest'],
        status: 'pending',
        requestedAt: Date.now(),
      };
      currentRoomState.songQueue.push(newSong);

      // Create / update singer profile
      const singerId = msg.payload.singerId || 'guest';
      if (!currentRoomState.singerProfiles[singerId]) {
        currentRoomState.singerProfiles[singerId] = {
          id: singerId,
          username: msg.payload.singerName || 'Singer',
          visitsCount: 1,
          followersCount: 0,
          followers: [],
          avatarColor: 'from-pink-600 to-rose-500',
          performances: [],
          badges: [INITIAL_BADGES.first_mic],
        };
      }

      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });
      break;
    }

    case 'UPVOTE_SONG': {
      const { songId, playerId } = msg.payload;
      const song = currentRoomState.songQueue.find((s) => s.id === songId);
      if (song) {
        if (song.upvotedBy.includes(playerId)) {
          song.upvotedBy = song.upvotedBy.filter((id) => id !== playerId);
        } else {
          song.upvotedBy.push(playerId);
        }
        song.upvotes = song.upvotedBy.length;
        currentRoomState.songQueue.sort((a, b) => {
          if (b.upvotes !== a.upvotes) return b.upvotes - a.upvotes;
          return a.requestedAt - b.requestedAt;
        });
        broadcastRoomState();
      }
      break;
    }

    case 'UPDATE_SONG_STATUS': {
      const { songId, status } = msg.payload;
      if (status === 'playing') {
        const foundIndex = currentRoomState.songQueue.findIndex((s) => s.id === songId);
        if (foundIndex !== -1) {
          const [playingSong] = currentRoomState.songQueue.splice(foundIndex, 1);
          playingSong.status = 'playing';
          playingSong.playedAt = Date.now();
          currentRoomState.currentSong = playingSong;
          broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'scratch' } });
        }
      } else if (status === 'completed' || status === 'skipped') {
        let finishedSong: SongRequest | null = null;
        if (currentRoomState.currentSong && currentRoomState.currentSong.id === songId) {
          finishedSong = currentRoomState.currentSong;
          currentRoomState.currentSong = null;
        } else {
          const idx = currentRoomState.songQueue.findIndex((s) => s.id === songId);
          if (idx !== -1) {
            finishedSong = currentRoomState.songQueue.splice(idx, 1)[0];
          }
        }

        // Record performance in Singer History & evaluate Badges
        if (status === 'completed' && finishedSong && finishedSong.singerId) {
          const singerProfile = currentRoomState.singerProfiles[finishedSong.singerId];
          if (singerProfile) {
            singerProfile.performances.unshift({
              id: 'perf_' + crypto.randomUUID().slice(0, 6),
              songTitle: finishedSong.songTitle,
              artist: finishedSong.artist,
              keyShift: finishedSong.keyShift,
              performedAt: Date.now(),
              upvotes: finishedSong.upvotes,
              genre: finishedSong.genre,
            });
            evaluateSingerBadges(singerProfile);
          }
          broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'cheer' } });
          triggerVirtualHostSpeech(
            `Give it up for ${finishedSong.singerName}! Fantastic rendition of "${finishedSong.songTitle}"! Keep those cheers and upvotes coming!`,
            'song_outro'
          );
        }

        // --- AUTOPILOT ROTATION INTERSTITIALS (TRIVIA & AD SPECIALS) ---
        if (status === 'completed' && currentRoomState.autopilotConfig?.enabled) {
          currentRoomState.autopilotConfig.songsCompletedSinceTrivia++;
          currentRoomState.autopilotConfig.songsCompletedSinceAd++;

          const { songsBeforeTrivia, songsBeforeAd, songsCompletedSinceTrivia, songsCompletedSinceAd } =
            currentRoomState.autopilotConfig;

          if (songsBeforeTrivia > 0 && songsCompletedSinceTrivia >= songsBeforeTrivia) {
            currentRoomState.autopilotConfig.songsCompletedSinceTrivia = 0;
            setTimeout(() => {
              triggerAutopilotTriviaRound();
            }, 1800);
          } else if (songsBeforeAd > 0 && songsCompletedSinceAd >= songsBeforeAd) {
            currentRoomState.autopilotConfig.songsCompletedSinceAd = 0;
            triggerAutopilotVenueAd();
          }
        }
      }
      broadcastRoomState();
      break;
    }

    case 'REMOVE_SONG': {
      const { songId } = msg.payload;
      currentRoomState.songQueue = currentRoomState.songQueue.filter((s) => s.id !== songId);
      broadcastRoomState();
      break;
    }

    case 'START_TRIVIA': {
      const { topic, era, questionId } = msg.payload;
      let question = TRIVIA_DATABASE.find((q) => q.id === questionId);
      if (!question) {
        let pool = TRIVIA_DATABASE;
        if (topic) pool = pool.filter((q) => q.topic === topic);
        if (era && era !== 'all') pool = pool.filter((q) => q.era === era);
        if (pool.length === 0) pool = TRIVIA_DATABASE;
        question = pool[Math.floor(Math.random() * pool.length)];
      }

      playerAnswersMap.clear();
      if (triviaTimerInterval) clearInterval(triviaTimerInterval);

      const durationSec = question.timeLimitSec || 15;
      const startedAt = Date.now();
      const endsAt = startedAt + durationSec * 1000;

      currentRoomState.triviaState = {
        currentQuestion: question,
        status: 'round_active',
        roundNumber: currentRoomState.triviaState.roundNumber,
        totalRounds: currentRoomState.triviaState.totalRounds,
        startedAt,
        endsAt,
        durationSec,
        answersCount: 0,
        answersDistribution: [0, 0, 0, 0],
      };

      currentRoomState.leaderboard.forEach((p) => {
        p.lastAnswerIndex = undefined;
        p.lastAnswerTimeMs = undefined;
        p.isCorrect = undefined;
      });

      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'drumroll' } });

      triviaTimerInterval = setInterval(() => {
        const remaining = Math.max(0, endsAt - Date.now());
        if (remaining <= 0) {
          if (triviaTimerInterval) clearInterval(triviaTimerInterval);
          revealActiveTrivia();
        }
      }, 500);

      break;
    }

    case 'SUBMIT_ANSWER': {
      const { playerId, username, questionId, optionIndex, timeElapsedMs } = msg.payload;
      let { currentQuestion, status } = currentRoomState.triviaState;

      if (!currentQuestion) {
        currentQuestion = TRIVIA_DATABASE[0];
        currentRoomState.triviaState.currentQuestion = currentQuestion;
      }

      // If trivia was idle when someone selects an answer, auto-activate round!
      if (status === 'idle') {
        const durationSec = currentQuestion.timeLimitSec || 15;
        const startedAt = Date.now();
        const endsAt = startedAt + durationSec * 1000;
        currentRoomState.triviaState.status = 'round_active';
        currentRoomState.triviaState.startedAt = startedAt;
        currentRoomState.triviaState.endsAt = endsAt;
        currentRoomState.triviaState.durationSec = durationSec;
        status = 'round_active';

        // Start countdown
        if (triviaTimerInterval) clearInterval(triviaTimerInterval);
        triviaTimerInterval = setInterval(() => {
          const remaining = Math.max(0, endsAt - Date.now());
          if (remaining <= 0) {
            if (triviaTimerInterval) clearInterval(triviaTimerInterval);
            revealActiveTrivia();
          }
        }, 500);
      }

      // Already answered this question?
      if (playerAnswersMap.has(playerId)) return;

      playerAnswersMap.set(playerId, { optionIndex, answeredAt: Date.now() });

      if (optionIndex >= 0 && optionIndex < 4) {
        currentRoomState.triviaState.answersDistribution[optionIndex] =
          (currentRoomState.triviaState.answersDistribution[optionIndex] || 0) + 1;
      }
      currentRoomState.triviaState.answersCount = playerAnswersMap.size;

      const isCorrect = optionIndex === currentQuestion.correctAnswerIndex;

      let playerEntry = currentRoomState.leaderboard.find((p) => p.playerId === playerId);
      if (!playerEntry) {
        playerEntry = {
          playerId,
          username: username || 'Player',
          score: 0,
          streak: 0,
          avatarSeed: playerId,
        };
        currentRoomState.leaderboard.push(playerEntry);
      }

      playerEntry.lastAnswerIndex = optionIndex;
      playerEntry.lastAnswerTimeMs = timeElapsedMs;
      playerEntry.isCorrect = isCorrect;

      if (isCorrect) {
        const maxTimeMs = currentQuestion.timeLimitSec * 1000;
        const timeFraction = Math.max(0, 1 - timeElapsedMs / maxTimeMs);
        const speedBonus = Math.round(50 * timeFraction);
        const streakBonus = playerEntry.streak * 10;
        const pointsEarned = currentQuestion.points + speedBonus + streakBonus;

        playerEntry.score += pointsEarned;
        playerEntry.streak += 1;
      } else {
        playerEntry.streak = 0;
      }

      currentRoomState.leaderboard.sort((a, b) => b.score - a.score);

      broadcastRoomState();
      break;
    }

    case 'REVEAL_ANSWER': {
      if (triviaTimerInterval) clearInterval(triviaTimerInterval);
      revealActiveTrivia();
      break;
    }

    case 'NEXT_ROUND': {
      currentRoomState.triviaState.roundNumber += 1;
      currentRoomState.triviaState.status = 'idle';
      playerAnswersMap.clear();
      broadcastRoomState();
      break;
    }

    case 'RESET_TRIVIA': {
      if (triviaTimerInterval) clearInterval(triviaTimerInterval);
      currentRoomState.triviaState.roundNumber = 1;
      currentRoomState.triviaState.status = 'idle';
      playerAnswersMap.clear();
      currentRoomState.leaderboard.forEach((p) => {
        p.score = 0;
        p.streak = 0;
        p.lastAnswerIndex = undefined;
        p.isCorrect = undefined;
      });
      broadcastRoomState();
      break;
    }

    case 'SET_ANNOUNCEMENT': {
      const announcement: HostAnnouncement = {
        id: 'ann_' + crypto.randomUUID().slice(0, 8),
        text: msg.payload.text,
        category: msg.payload.category || 'specials',
        active: true,
        timestamp: Date.now(),
      };
      currentRoomState.activeAnnouncement = announcement;
      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });
      break;
    }

    case 'CLEAR_ANNOUNCEMENT': {
      currentRoomState.activeAnnouncement = null;
      broadcastRoomState();
      break;
    }

    case 'RECORD_PROFILE_VISIT': {
      const { singerId } = msg.payload;
      const profile = currentRoomState.singerProfiles[singerId];
      if (profile) {
        profile.visitsCount += 1;
        evaluateSingerBadges(profile);
        broadcastRoomState();
      }
      break;
    }

    case 'TOGGLE_FOLLOW_SINGER': {
      const { singerId, followerId } = msg.payload;
      const profile = currentRoomState.singerProfiles[singerId];
      if (profile) {
        if (profile.followers.includes(followerId)) {
          profile.followers = profile.followers.filter((id) => id !== followerId);
        } else {
          profile.followers.push(followerId);
        }
        profile.followersCount = profile.followers.length;
        evaluateSingerBadges(profile);
        broadcastRoomState();
      }
      break;
    }

    case 'TRIGGER_SOUND': {
      broadcast(msg);
      break;
    }

    case 'TRIGGER_SOUND_PAD': {
      broadcast(msg);
      break;
    }

    case 'ASSIGN_SOUND_PAD': {
      const { padId, assignment } = msg.payload;
      const idx = (currentRoomState.soundPads || []).findIndex((p) => p.id === padId);
      if (idx !== -1) {
        currentRoomState.soundPads[idx] = {
          ...currentRoomState.soundPads[idx],
          ...assignment,
          assignedAt: Date.now(),
        };
        broadcastRoomState();
      }
      break;
    }

    case 'RESET_SOUND_PADS': {
      currentRoomState.soundPads = [
        { id: 'pad_1', label: 'Air Horn', icon: '🎺', color: 'from-amber-500 to-orange-600', description: 'DJ Reggaeton Drop', soundType: 'synth', synthSoundId: 'airhorn', assignedAt: Date.now() },
        { id: 'pad_2', label: 'Scratch', icon: '💿', color: 'from-fuchsia-600 to-pink-600', description: 'Vinyl Rewind', soundType: 'synth', synthSoundId: 'scratch', assignedAt: Date.now() },
        { id: 'pad_3', label: 'Crowd Roar', icon: '👏', color: 'from-emerald-500 to-teal-600', description: 'Applause Swell', soundType: 'synth', synthSoundId: 'cheer', assignedAt: Date.now() },
        { id: 'pad_4', label: 'Wrong Buzz', icon: '❌', color: 'from-red-600 to-rose-700', description: 'Game Buzzer', soundType: 'synth', synthSoundId: 'buzzer', assignedAt: Date.now() },
        { id: 'pad_5', label: 'Correct Ding', icon: '✨', color: 'from-cyan-500 to-blue-600', description: 'Trivia Point', soundType: 'synth', synthSoundId: 'ding', assignedAt: Date.now() },
        { id: 'pad_6', label: 'Drumroll', icon: '🥁', color: 'from-purple-600 to-indigo-600', description: 'Suspense Build', soundType: 'synth', synthSoundId: 'drumroll', assignedAt: Date.now() },
        { id: 'pad_7', label: 'Fanfare', icon: '🏆', color: 'from-yellow-400 to-amber-600', description: 'Winner Anthem', soundType: 'synth', synthSoundId: 'fanfare', assignedAt: Date.now() },
        { id: 'pad_8', label: 'Urgent Tick', icon: '⏱️', color: 'from-violet-600 to-purple-800', description: 'Countdown Beat', soundType: 'synth', synthSoundId: 'clock', assignedAt: Date.now() },
      ];
      broadcastRoomState();
      break;
    }

    case 'SET_VIRTUAL_HOST_CONFIG': {
      const prevEnabled = currentRoomState.autopilotConfig?.virtualHost?.enabled;
      currentRoomState.autopilotConfig.virtualHost = {
        ...currentRoomState.autopilotConfig.virtualHost,
        ...msg.payload,
      };
      const nextEnabled = currentRoomState.autopilotConfig.virtualHost.enabled;
      broadcastRoomState();
      if (!prevEnabled && nextEnabled) {
        triggerVirtualHostSpeech('Virtual Host is now active! Ready to introduce all singers and crowd events.', 'virtual_host_toggled', { force: true });
      }
      break;
    }

    case 'TRIGGER_VIRTUAL_HOST_CUE': {
      const { cueType, customText } = msg.payload;
      const textToSpeak = customText || (
        cueType === 'singer_call' ? `Calling our next performer to the stage! Tap ready on your phone!` :
        cueType === 'song_intro' ? `Let's make some noise for our next performer!` :
        cueType === 'song_outro' ? `Incredible performance! Give it up one more time!` :
        cueType === 'trivia_start' ? `Trivia battle is underway! Lock in your answers now!` :
        cueType === 'venue_ad' ? `Special announcement from the DJ booth!` :
        `Attention CrowdPilot party! Keep the energy high!`
      );
      triggerVirtualHostSpeech(textToSpeak, cueType, { force: true });
      break;
    }

    case 'SEND_REACTION': {
      const reaction: LiveReaction = {
        id: crypto.randomUUID().slice(0, 8),
        emoji: msg.payload.emoji,
        sender: msg.payload.sender,
        timestamp: Date.now(),
      };
      currentRoomState.recentReactions.push(reaction);
      if (currentRoomState.recentReactions.length > 25) {
        currentRoomState.recentReactions.shift();
      }
      broadcastRoomState();
      broadcast(msg);
      break;
    }

    case 'SET_MODE': {
      currentRoomState.activeMode = msg.payload.mode;
      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'scratch' } });
      break;
    }

    case 'TRIGGER_CUSTOM_FX': {
      const { fx } = msg.payload;
      if (fx.type === 'video') {
        currentRoomState.activeVideoFx = fx;
      }
      broadcastRoomState();
      broadcast(msg);
      break;
    }

    case 'DISMISS_VIDEO_FX': {
      currentRoomState.activeVideoFx = null;
      broadcastRoomState();
      break;
    }

    case 'ADD_CUSTOM_FX': {
      const { fx } = msg.payload;
      customFxDb.set(fx.id, fx);
      if (!currentRoomState.customFxList.some((f) => f.id === fx.id)) {
        currentRoomState.customFxList.push(fx);
      }
      broadcastRoomState();
      break;
    }

    case 'DELETE_CUSTOM_FX': {
      const { fxId } = msg.payload;
      customFxDb.delete(fxId);
      currentRoomState.customFxList = currentRoomState.customFxList.filter((f) => f.id !== fxId);
      if (currentRoomState.activeVideoFx?.id === fxId) {
        currentRoomState.activeVideoFx = null;
      }
      broadcastRoomState();
      break;
    }

    case 'START_POLL': {
      const cleanOptions = (msg.payload.options || []).map((o) => o.trim()).filter(Boolean).slice(0, 4);
      if (cleanOptions.length < 1) cleanOptions.push('Yes', 'No');

      const newPoll: LivePoll = {
        id: 'poll_' + crypto.randomUUID().slice(0, 8),
        question: msg.payload.question.trim() || 'Audience Choice Poll',
        options: cleanOptions,
        votes: new Array(cleanOptions.length).fill(0),
        totalVotes: 0,
        voters: {},
        status: 'active',
        createdAt: Date.now(),
      };
      currentRoomState.activePoll = newPoll;
      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });
      break;
    }

    case 'VOTE_POLL': {
      const { playerId, optionIndex } = msg.payload;
      const poll = currentRoomState.activePoll;
      if (poll && poll.status === 'active' && optionIndex >= 0 && optionIndex < poll.options.length) {
        // If already voted, remove previous vote
        if (poll.voters[playerId] !== undefined) {
          const oldOption = poll.voters[playerId];
          if (poll.votes[oldOption] > 0) {
            poll.votes[oldOption]--;
          }
        } else {
          poll.totalVotes++;
        }
        poll.voters[playerId] = optionIndex;
        poll.votes[optionIndex] = (poll.votes[optionIndex] || 0) + 1;
        broadcastRoomState();
      }
      break;
    }

    case 'CLOSE_POLL': {
      if (currentRoomState.activePoll) {
        currentRoomState.activePoll.status = 'closed';
        currentRoomState.activePoll.closedAt = Date.now();
        broadcastRoomState();
        broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'fanfare' } });
      }
      break;
    }

    case 'CLEAR_POLL': {
      currentRoomState.activePoll = null;
      broadcastRoomState();
      break;
    }

    // --- SONG WISHLIST & 3-MONTH AI SEARCH HANDLERS ---
    case 'SUBMIT_WISHLIST_REQUEST': {
      const { songTitle, artist, preferredFormat, notes, requestedBy, requestedById, userRole } = msg.payload;
      if (!songTitle || !artist) break;

      // Run initial AI scan immediately
      const initialScan = executeAiCatalogScan(songTitle.trim(), artist.trim(), preferredFormat || 'any');

      const newWishlistItem: SongWishlistRequest = {
        id: 'wish_' + crypto.randomUUID().slice(0, 8),
        songTitle: songTitle.trim(),
        artist: artist.trim(),
        preferredFormat: preferredFormat || 'any',
        notes: notes ? notes.trim() : undefined,
        requestedBy: requestedBy || 'Music Fan',
        requestedById: requestedById || 'guest_' + Math.floor(Math.random() * 1000),
        userRole: userRole || 'player',
        requestedAt: Date.now(),
        status: initialScan.matchFound && initialScan.confidence >= 90 ? 'available' : 'searching',
        aiSearchHistory: [initialScan],
        lastSearchAt: Date.now(),
        nextScheduledSearchAt: Date.now() + 1000 * 3600 * 24 * 14, // 2 weeks
        expiresAt: Date.now() + 1000 * 3600 * 24 * 90, // 3 months
        searchScheduleNote: 'Searching global catalogs every 2 weeks for 3 months',
        upvotes: 1,
        upvotedBy: [requestedById || 'guest'],
      };

      currentRoomState.songWishlist = [newWishlistItem, ...(currentRoomState.songWishlist || [])];
      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });
      break;
    }

    case 'UPVOTE_WISHLIST': {
      const { wishlistId, playerId } = msg.payload;
      const item = (currentRoomState.songWishlist || []).find((w) => w.id === wishlistId);
      if (item) {
        if (item.upvotedBy.includes(playerId)) {
          item.upvotedBy = item.upvotedBy.filter((id) => id !== playerId);
          item.upvotes = Math.max(0, item.upvotes - 1);
        } else {
          item.upvotedBy.push(playerId);
          item.upvotes += 1;
        }
        broadcastRoomState();
      }
      break;
    }

    case 'TRIGGER_AI_WISHLIST_SEARCH': {
      const { wishlistId } = msg.payload;
      const item = (currentRoomState.songWishlist || []).find((w) => w.id === wishlistId);
      if (item) {
        const newScan = executeAiCatalogScan(item.songTitle, item.artist, item.preferredFormat);
        item.aiSearchHistory = [newScan, ...item.aiSearchHistory];
        item.lastSearchAt = Date.now();
        item.nextScheduledSearchAt = Date.now() + 1000 * 3600 * 24 * 14;
        if (newScan.confidence >= 85) {
          item.status = 'available';
        }
        broadcastRoomState();
        broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'fanfare' } });
      }
      break;
    }

    case 'ACQUIRE_WISHLIST_TRACK': {
      const { wishlistId } = msg.payload;
      const item = (currentRoomState.songWishlist || []).find((w) => w.id === wishlistId);
      if (item) {
        item.status = 'acquired';

        // Automatically inject acquired track into DJ Vault
        const isKaraoke = item.preferredFormat === 'karaoke' || item.preferredFormat === 'any';
        const newMediaTrack: MediaTrack = {
          id: 'track_' + crypto.randomUUID().slice(0, 8),
          title: item.songTitle,
          artist: item.artist,
          format: isKaraoke ? 'cdg+mp3' : 'mp3',
          folderUrl: 'C:/Karaoke/MasterCollection/Acquired',
          filePath: `${item.artist} - ${item.songTitle}.${isKaraoke ? 'cdg' : 'mp3'}`,
          genre: 'Crowd Request',
          era: 'Modern',
          durationSec: 215,
          source: 'local',
          databaseId: 'db_local_1',
          addedAt: Date.now(),
        };
        mediaTracks.push(newMediaTrack);
        item.acquiredTrackId = newMediaTrack.id;

        // Broadcast announcement of track acquisition!
        currentRoomState.activeAnnouncement = {
          id: 'ann_' + crypto.randomUUID().slice(0, 8),
          text: `🎉 Now in Library: "${item.songTitle}" by ${item.artist} has been acquired! Sing or play it now!`,
          category: 'karaoke',
          active: true,
          timestamp: Date.now(),
        };

        broadcastRoomState();
        broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'cheer' } });
      }
      break;
    }

    // --- SOCIAL FEED & COMMUNITY HANDLERS ---
    case 'SUBMIT_SOCIAL_POST': {
      const { authorId, authorName, authorHandle, authorRole, authorAvatarColor, content, type, songTag } = msg.payload;
      if (!content || !content.trim()) break;

      const newPost: SocialPost = {
        id: 'post_' + crypto.randomUUID().slice(0, 8),
        authorId,
        authorName,
        authorHandle,
        authorRole,
        authorAvatarColor,
        content: content.trim(),
        timestamp: Date.now(),
        likes: 1,
        likedBy: [authorId],
        type: type || 'shoutout',
        songTag,
      };

      currentRoomState.socialPosts = [newPost, ...(currentRoomState.socialPosts || [])];
      broadcastRoomState();
      break;
    }

    case 'LIKE_SOCIAL_POST': {
      const { postId, userId } = msg.payload;
      const post = (currentRoomState.socialPosts || []).find((p) => p.id === postId);
      if (post) {
        if (post.likedBy.includes(userId)) {
          post.likedBy = post.likedBy.filter((id) => id !== userId);
          post.likes = Math.max(0, post.likes - 1);
        } else {
          post.likedBy.push(userId);
          post.likes += 1;
        }
        broadcastRoomState();
      }
      break;
    }

    // --- AUTOPILOT ENGINE WEBSOCKET HANDLERS ---
    case 'SET_AUTOPILOT_CONFIG': {
      const prevEnabled = currentRoomState.autopilotConfig?.enabled;
      currentRoomState.autopilotConfig = {
        ...currentRoomState.autopilotConfig,
        ...msg.payload,
      };
      const nextEnabled = currentRoomState.autopilotConfig.enabled;
      broadcastRoomState();
      if (!prevEnabled && nextEnabled) {
        triggerVirtualHostSpeech(
          'Autopilot is now engaged! Continuous background beats are rolling and the virtual MC is live on the mic!',
          'autopilot_engaged',
          { force: true }
        );
      }
      break;
    }

    case 'SINGER_CONFIRM_READY': {
      const { songId } = msg.payload;
      // Auto-start karaoke track when customer confirms ready!
      if (currentRoomState.currentSong && currentRoomState.currentSong.id === songId) {
        currentRoomState.currentSong.status = 'playing';
        currentRoomState.currentSong.readyConfirmed = true;
        currentRoomState.currentSong.playedAt = Date.now();
        currentRoomState.autopilotConfig.statusMessage = `🎤 Singer confirmed! Auto-starting "${currentRoomState.currentSong.songTitle}".`;
        broadcastRoomState();
        broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'scratch' } });
        triggerVirtualHostSpeech(
          `Let's make some noise for ${currentRoomState.currentSong.singerName} singing "${currentRoomState.currentSong.songTitle}"! You've got this!`,
          'song_intro'
        );
      }
      break;
    }

    case 'RESUME_PAUSED_SONG': {
      const { songId } = msg.payload;
      const pausedIndex = currentRoomState.songQueue.findIndex((s) => s.id === songId);
      if (pausedIndex !== -1) {
        const [song] = currentRoomState.songQueue.splice(pausedIndex, 1);
        song.status = 'pending';
        song.pausedAt = undefined;
        song.pauseExpiresAt = undefined;
        // Restored to top priority in queue
        currentRoomState.songQueue.unshift(song);
        currentRoomState.autopilotConfig.statusMessage = `✅ Song "${song.songTitle}" resumed and restored to queue priority!`;
        broadcastRoomState();
        broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });
      }
      break;
    }

    case 'SKIP_CALLING_SINGER': {
      const { songId } = msg.payload;
      if (currentRoomState.currentSong && currentRoomState.currentSong.id === songId) {
        const skippedSong = currentRoomState.currentSong;
        skippedSong.status = 'paused';
        skippedSong.pausedAt = Date.now();
        skippedSong.pauseExpiresAt = Date.now() + (currentRoomState.autopilotConfig.pauseLimitMinutes * 60 * 1000);
        // Move paused song to the bottom of the queue
        currentRoomState.songQueue.push(skippedSong);
        currentRoomState.currentSong = null;
        currentRoomState.autopilotConfig.statusMessage = `⏸️ Song "${skippedSong.songTitle}" paused to bottom of queue.`;
        broadcastRoomState();
        broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'buzzer' } });
      }
      break;
    }

    case 'SET_MIC_TALKOVER': {
      currentRoomState.autopilotConfig.talkoverDuckingActive = msg.payload.active;
      broadcastRoomState();
      break;
    }

    // --- SINGER FORTUNE WHEEL GAME WEBSOCKET HANDLERS ---
    case 'START_WHEEL_GAME': {
      const candidates = getWheelCandidates();
      const roundNumber = msg.payload.roundNumber || currentRoomState.wheelGameState.roundNumber || 1;
      const ladder = currentRoomState.wheelGameState.prizeLadder;
      const currentPrize = ladder[Math.min(roundNumber - 1, ladder.length - 1)];

      // Find candidates from queue / active cue
      const cueSingers = candidates.filter((c) => {
        const inQueue = currentRoomState.songQueue.some((q) => q.singerId === c.singerId);
        const isCurrent = currentRoomState.currentSong?.singerId === c.singerId;
        return inQueue || isCurrent;
      });

      // Filter eligible singers who have not won yet tonight
      const eligibleFromCue = cueSingers.filter((c) => !c.hasWonTonight);
      const eligibleAny = candidates.filter((c) => !c.hasWonTonight);
      const pool = eligibleFromCue.length > 0 ? eligibleFromCue : (eligibleAny.length > 0 ? eligibleAny : candidates);

      const chosen = pool[Math.floor(Math.random() * pool.length)];

      currentRoomState.wheelGameState = {
        ...currentRoomState.wheelGameState,
        status: 'waiting_for_spin',
        roundNumber,
        currentPrize,
        candidates,
        chosenSpinner: {
          singerId: chosen.singerId,
          singerName: chosen.singerName,
          chosenAt: Date.now(),
        },
        winningCandidate: null,
        targetSliceIndex: 0,
        lastUpdated: Date.now(),
      };

      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'fanfare' } });

      triggerVirtualHostSpeech(
        `Ladies and gentlemen, it's time for the CrowdPilot Fortune Wheel! Round ${roundNumber} is live for tonight's ${currentPrize.name}! Our chosen singer from the cue is ${chosen.singerName}! ${chosen.singerName}, grab your phone and hit the spin button to see what prize you unlock tonight!`,
        'wheel_spinner_chosen',
        { force: true }
      );
      break;
    }

    case 'CHOOSE_WHEEL_SPINNER': {
      const candidates = getWheelCandidates();
      let chosen: WheelCandidate | undefined;
      if (msg.payload.singerId) {
        chosen = candidates.find((c) => c.singerId === msg.payload.singerId);
      }
      if (!chosen) {
        const eligible = candidates.filter((c) => !c.hasWonTonight);
        const pool = eligible.length > 0 ? eligible : candidates;
        chosen = pool[Math.floor(Math.random() * pool.length)];
      }

      currentRoomState.wheelGameState.chosenSpinner = {
        singerId: chosen.singerId,
        singerName: chosen.singerName,
        chosenAt: Date.now(),
      };
      currentRoomState.wheelGameState.status = 'waiting_for_spin';
      currentRoomState.wheelGameState.lastUpdated = Date.now();

      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });

      triggerVirtualHostSpeech(
        `New lucky spinner selected! ${chosen.singerName}, you are up on the CrowdPilot Fortune Wheel! Tap spin on your phone now!`,
        'wheel_spinner_chosen',
        { force: true }
      );
      break;
    }

    case 'SPIN_WHEEL': {
      if (currentRoomState.wheelGameState.status === 'spinning') {
        break; // Ignore concurrent spins
      }

      const candidates = currentRoomState.wheelGameState.candidates.length > 0
        ? currentRoomState.wheelGameState.candidates
        : getWheelCandidates();
      currentRoomState.wheelGameState.candidates = candidates;

      // Filter eligible candidates who haven't won tonight (one win per person per night)
      const eligibleToWin = candidates.filter((c) => !c.hasWonTonight);
      const winnerPool = eligibleToWin.length > 0 ? eligibleToWin : candidates;
      const winningCandidate = winnerPool[Math.floor(Math.random() * winnerPool.length)];
      const targetSliceIndex = Math.max(0, candidates.findIndex((c) => c.singerId === winningCandidate.singerId));

      const sliceAngle = 360 / candidates.length;
      // Slice center angle (pointer at top 0 degrees)
      const targetCenter = targetSliceIndex * sliceAngle + sliceAngle / 2;
      const targetStopAngle = (360 - targetCenter) % 360;

      const currentRot = currentRoomState.wheelGameState.rotationDegrees || 0;
      const extraSpins = (6 + Math.floor(Math.random() * 3)) * 360; // 6 to 8 full revolutions
      const jitter = (Math.random() - 0.5) * (sliceAngle * 0.4);
      const totalRotation = currentRot + extraSpins + ((targetStopAngle - (currentRot % 360) + 360) % 360) + jitter;

      currentRoomState.wheelGameState.status = 'spinning';
      currentRoomState.wheelGameState.targetSliceIndex = targetSliceIndex;
      currentRoomState.wheelGameState.winningCandidate = winningCandidate;
      currentRoomState.wheelGameState.rotationDegrees = totalRotation;
      currentRoomState.wheelGameState.spinDurationMs = 7500;
      currentRoomState.wheelGameState.startedSpinAt = Date.now();
      currentRoomState.wheelGameState.lastUpdated = Date.now();

      broadcastRoomState();
      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'drumroll' } });

      // After 7.5s, declare winner
      setTimeout(() => {
        if (currentRoomState.wheelGameState.status !== 'spinning') return;
        currentRoomState.wheelGameState.status = 'winner_declared';

        const prize = currentRoomState.wheelGameState.currentPrize;
        const winnerRecord: WheelWinner = {
          id: 'winner_' + Date.now(),
          roundNumber: currentRoomState.wheelGameState.roundNumber,
          singerId: winningCandidate.singerId,
          singerName: winningCandidate.singerName,
          prizeTier: prize.tierNumber,
          prizeName: prize.name,
          prizeValue: prize.valueEstimate,
          prizeIcon: prize.icon,
          wonAt: Date.now(),
        };

        // Record winner (wins once per night)
        currentRoomState.wheelGameState.nightWinners.push(winnerRecord);

        // Mark candidate as won tonight
        const cand = currentRoomState.wheelGameState.candidates.find((c) => c.singerId === winningCandidate.singerId);
        if (cand) cand.hasWonTonight = true;

        broadcastRoomState();
        broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'fanfare' } });

        // Virtual Host celebration announcement
        triggerVirtualHostSpeech(
          `AND THE WHEEL HAS LANDED! Give it up for ${winningCandidate.singerName}! You just won tonight's ${prize.name}! What an incredible spin!`,
          'wheel_winner_celebration',
          { force: true }
        );

        // Advance to next progressive prize tier if more rounds remain
        if (currentRoomState.wheelGameState.roundNumber < currentRoomState.wheelGameState.totalRounds) {
          const nextRound = currentRoomState.wheelGameState.roundNumber + 1;
          const ladder = currentRoomState.wheelGameState.prizeLadder;
          currentRoomState.wheelGameState.roundNumber = nextRound;
          currentRoomState.wheelGameState.currentPrize = ladder[Math.min(nextRound - 1, ladder.length - 1)];
          currentRoomState.wheelGameState.lastUpdated = Date.now();
        }
        broadcastRoomState();
      }, 7500);
      break;
    }

    case 'RESET_WHEEL_GAME': {
      const resetWinners = msg.payload.resetNightWinners;
      const ladder = currentRoomState.wheelGameState.prizeLadder;
      currentRoomState.wheelGameState = {
        ...currentRoomState.wheelGameState,
        status: 'idle',
        roundNumber: resetWinners ? 1 : currentRoomState.wheelGameState.roundNumber,
        currentPrize: resetWinners ? ladder[0] : currentRoomState.wheelGameState.currentPrize,
        chosenSpinner: null,
        winningCandidate: null,
        targetSliceIndex: 0,
        nightWinners: resetWinners ? [] : currentRoomState.wheelGameState.nightWinners,
        candidates: getWheelCandidates(),
        lastUpdated: Date.now(),
      };
      broadcastRoomState();
      break;
    }

    case 'UPDATE_WHEEL_PRIZES': {
      if (msg.payload.prizeLadder && msg.payload.prizeLadder.length > 0) {
        currentRoomState.wheelGameState.prizeLadder = msg.payload.prizeLadder;
        currentRoomState.wheelGameState.totalRounds = msg.payload.prizeLadder.length;
        const curRound = currentRoomState.wheelGameState.roundNumber || 1;
        currentRoomState.wheelGameState.currentPrize = msg.payload.prizeLadder[Math.min(curRound - 1, msg.payload.prizeLadder.length - 1)];
        broadcastRoomState();
      }
      break;
    }

    case 'PING': {
      ws.send(JSON.stringify({ type: 'PONG', payload: {} }));
      break;
    }
  }
}

async function triggerVirtualHostSpeech(
  text: string,
  cueType: string,
  options?: { force?: boolean; singerName?: string; songTitle?: string }
) {
  const vHost = currentRoomState.autopilotConfig?.virtualHost;
  if (!vHost) return;
  if (!vHost.enabled && !options?.force) return;

  if (!options?.force) {
    if (cueType === 'singer_call' && !vHost.speakOnSingerCall) return;
    if (cueType === 'song_intro' && !vHost.speakOnSongStart) return;
    if (cueType === 'song_outro' && !vHost.speakOnSongEnd) return;
    if (cueType === 'trivia_start' && !vHost.speakOnTriviaStart) return;
    if (cueType === 'venue_ad' && !vHost.speakOnAdBreak) return;
  }

  vHost.lastAnnouncementText = text;
  vHost.lastAnnouncedAt = Date.now();

  let audioUrl: string | undefined = undefined;

  // Real audible voice generation via Gemini TTS
  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const personaStyle =
        vHost.voicePersona === 'hype_mc'
          ? 'Hype, explosive concert DJ MC pumping up the venue audience on stage'
          : vHost.voicePersona === 'smooth_lounge'
          ? 'Smooth, warm, sultry lounge jazz DJ host'
          : vHost.voicePersona === 'rock_announcer'
          ? 'Gritty, energetic stadium rock announcer'
          : 'Charismatic, punchy top-40 radio DJ personality';

      const ttsInteraction = await ai.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: personaStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice: vHost.voiceName || 'Puck',
            },
          ],
        },
      });

      const audio = ttsInteraction.output_audio;
      if (audio?.data) {
        audioUrl = `data:audio/wav;base64,${audio.data}`;
        vHost.lastAnnouncementAudioUrl = audioUrl;
      }
    } catch (err) {
      console.warn('[VirtualHost] TTS generation warning:', err);
    }
  }

  // Broadcast spoken announcement with text and optional audioUrl to all clients
  broadcast({
    type: 'VIRTUAL_HOST_SPEAK',
    payload: {
      text,
      audioUrl,
      cueType,
      timestamp: Date.now(),
    },
  });
  broadcastRoomState();
}

function revealActiveTrivia() {
  if (currentRoomState.triviaState.status === 'round_active') {
    currentRoomState.triviaState.status = 'revealed';
    broadcastRoomState();
    broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'fanfare' } });
  }
}

function triggerAutopilotTriviaRound() {
  const randomQ = TRIVIA_DATABASE[Math.floor(Math.random() * TRIVIA_DATABASE.length)];
  playerAnswersMap.clear();
  if (triviaTimerInterval) clearInterval(triviaTimerInterval);

  const durationSec = randomQ.timeLimitSec || 15;
  const startedAt = Date.now();
  const endsAt = startedAt + durationSec * 1000;

  currentRoomState.triviaState = {
    currentQuestion: randomQ,
    status: 'round_active',
    roundNumber: currentRoomState.triviaState.roundNumber + 1,
    totalRounds: currentRoomState.triviaState.totalRounds,
    startedAt,
    endsAt,
    durationSec,
    answersCount: 0,
    answersDistribution: [0, 0, 0, 0],
  };

  currentRoomState.autopilotConfig.statusMessage = `⚡ Autopilot: Live Crowd Trivia Contest round started!`;
  broadcastRoomState();
  broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'fanfare' } });
  triggerVirtualHostSpeech(
    `Get ready crowd! CrowdPilot live trivia showdown starts now! Lock in your answers on your mobile screens!`,
    'trivia_start'
  );

  triviaTimerInterval = setInterval(() => {
    const remaining = Math.max(0, endsAt - Date.now());
    if (remaining <= 0) {
      if (triviaTimerInterval) clearInterval(triviaTimerInterval);
      revealActiveTrivia();
    }
  }, 500);
}

function triggerAutopilotVenueAd() {
  const sampleSpecials = [
    '🍸 DJ Drink Special: 2-for-1 craft draft beers & signature cocktails at the bar right now!',
    '🍕 Kitchen Special: Late-night hot flatbreads & wings half-off until midnight!',
    '🎤 Crowd Shoutout: Follow @CrowdPilotApp on Instagram & TikTok to win a VIP booth pass!',
    '🍹 Performer Perk: Show your karaoke performance card at the bar for a free house shooter!',
  ];
  const chosenText = sampleSpecials[Math.floor(Math.random() * sampleSpecials.length)];
  currentRoomState.activeAnnouncement = {
    id: 'ann_' + crypto.randomUUID().slice(0, 8),
    text: chosenText,
    category: 'specials',
    active: true,
    timestamp: Date.now(),
  };
  currentRoomState.autopilotConfig.statusMessage = `📢 Autopilot Venue Announcement: ${chosenText}`;
  broadcastRoomState();
  broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });
  triggerVirtualHostSpeech(`DJ Announcement from the booth: ${chosenText}`, 'venue_ad');
}

// =========================================================================
// CONTINUOUS AUTOPILOT ENGINE TICKER (RUNS EVERY 1 SECOND)
// =========================================================================
setInterval(() => {
  if (!currentRoomState.autopilotConfig || !currentRoomState.autopilotConfig.enabled) return;

  let stateChanged = false;
  const now = Date.now();

  // 1. Calling singer countdown check:
  // If no acceptance within time limit, pause request for up to 10 minutes & move to bottom of queue
  if (currentRoomState.currentSong && currentRoomState.currentSong.status === 'calling_singer') {
    const deadline = currentRoomState.currentSong.readyDeadline || 0;
    if (deadline > 0 && now > deadline) {
      const expiredSong = currentRoomState.currentSong;
      expiredSong.status = 'paused';
      expiredSong.pausedAt = now;
      expiredSong.pauseExpiresAt = now + (currentRoomState.autopilotConfig.pauseLimitMinutes * 60 * 1000);

      // Move to bottom of queue so new singers can sing
      currentRoomState.songQueue.push(expiredSong);
      currentRoomState.currentSong = null;
      currentRoomState.autopilotConfig.statusMessage = `⏳ Singer ${expiredSong.singerName} was not ready in time. Request paused & moved to bottom of queue (10m limit).`;
      stateChanged = true;

      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'buzzer' } });
    }
  }

  // 2. 10-Minute Expiry Check for Paused Songs:
  // Discard paused songs that have exceeded 10 minutes without acceptance
  const initialQueueCount = currentRoomState.songQueue.length;
  currentRoomState.songQueue = currentRoomState.songQueue.filter((song) => {
    if (song.status === 'paused' && song.pauseExpiresAt && now > song.pauseExpiresAt) {
      console.log(`[Autopilot] Discarding unaccepted song ${song.songTitle} after 10m pause.`);
      return false;
    }
    return true;
  });
  if (currentRoomState.songQueue.length !== initialQueueCount) {
    stateChanged = true;
  }

  // 3. Auto-promote next pending song when stage is free and trivia is idle
  if (
    !currentRoomState.currentSong &&
    currentRoomState.triviaState.status === 'idle' &&
    currentRoomState.autopilotConfig.enabled
  ) {
    // Only call active 'pending' requests (paused requests wait at bottom)
    const nextPendingIndex = currentRoomState.songQueue.findIndex((s) => s.status === 'pending');
    if (nextPendingIndex !== -1) {
      const [nextSong] = currentRoomState.songQueue.splice(nextPendingIndex, 1);
      nextSong.status = 'calling_singer';
      nextSong.calledAt = now;
      nextSong.readyConfirmed = false;
      nextSong.readyDeadline = now + (currentRoomState.autopilotConfig.readyTimeoutSec * 1000);

      currentRoomState.currentSong = nextSong;
      currentRoomState.autopilotConfig.statusMessage = `🎤 Calling ${nextSong.singerName} for "${nextSong.songTitle}". Waiting for Ready confirmation on mobile (${currentRoomState.autopilotConfig.readyTimeoutSec}s limit).`;
      stateChanged = true;

      broadcast({ type: 'TRIGGER_SOUND', payload: { sound: 'ding' } });
      triggerVirtualHostSpeech(
        `Attention CrowdPilot party! Calling ${nextSong.singerName} to the main stage for "${nextSong.songTitle}"! Tap Ready on your phone!`,
        'singer_call'
      );
    }
  }

  if (stateChanged) {
    broadcastRoomState();
  }
}, 1000);

// --- VITE MIDDLEWARE / STATIC ASSETS ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[CrowdPilot] Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server', err);
});
