import React, { useState } from 'react';
import {
  RoomState,
  User,
  SongStatus,
  TriviaTopic,
  EraTarget,
  HostAnnouncement,
  CustomFX,
  SoundPadAssignment,
  VirtualHostConfig,
  WheelPrizeTier,
  CompetitionStatus,
  CompetitionPrize,
  MonthlyPrize,
  HostSubscriptionStatus,
} from '../types';
import { SongQueueList } from './SongQueueList';
import { TriviaBoard } from './TriviaBoard';
import { SoundboardDrawer } from './SoundboardDrawer';
import { VirtualHostController } from './VirtualHostController';
import { WheelHostManager } from './WheelHostManager';
import { Leaderboard } from './Leaderboard';
import { RequestSongModal } from './RequestSongModal';
import { MediaDatabaseManager } from './MediaDatabaseManager';
import { HostMessagingBar } from './HostMessagingBar';
import { CustomFxManager } from './CustomFxManager';
import { HostPollController } from './HostPollController';
import { SongWishlistManager } from './SongWishlistManager';
import { SongWishlistModal } from './SongWishlistModal';
import { DjMixer } from './DjMixer';
import { KaraokeCompetitionHost } from './KaraokeCompetitionHost';
import { MonthlyPrizeModal } from './MonthlyPrizeModal';
import {
  Disc,
  Users,
  Layers,
  Plus,
  HardDrive,
  Film,
  BarChart3,
  Sparkles,
  Sliders,
  Zap,
  Trophy,
  Crown,
  Building2,
  Bot,
  CreditCard,
  Globe,
  FolderTree,
  FolderOpen,
  UploadCloud,
  CheckCircle2,
  Loader2,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import { autopilotAudioEngine } from '../utils/audio';

interface HostConsoleProps {
  roomState: RoomState;
  currentUser: User | null;
  currentSubscription?: HostSubscriptionStatus;
  onOpenVenueManager?: () => void;
  onOpenAiExpert?: () => void;
  onOpenSubscriptionModal?: () => void;
  onOpenLicensingGuide?: () => void;
  onUpdateSongStatus: (songId: string, status: SongStatus) => void;
  onRemoveSong: (songId: string) => void;
  onUpvoteSong: (songId: string) => void;
  onSubmitSong: (song: Parameters<React.ComponentProps<typeof RequestSongModal>['onSubmitSong']>[0]) => void;
  onStartTriviaQuestion: (topic?: TriviaTopic, era?: EraTarget, questionId?: string) => void;
  onRevealTriviaAnswer: () => void;
  onNextTriviaRound: () => void;
  onResetTrivia: () => void;
  onSetMode: (mode: 'mixed' | 'karaoke' | 'trivia' | 'competition') => void;
  onSelectTriviaAnswer?: (optionIndex: number, timeElapsedMs: number) => void;
  hostAnswerIndex?: number;
  onSetAnnouncement: (text: string, category: HostAnnouncement['category']) => void;
  onClearAnnouncement: () => void;
  onViewSingerProfile?: (singerId: string, singerName: string) => void;
  onTriggerCustomFx: (fx: CustomFX) => void;
  onAddCustomFx: (fx: CustomFX) => void;
  onDeleteCustomFx?: (fxId: string) => void;
  onStartPoll?: (question: string, options: string[]) => void;
  onClosePoll?: () => void;
  onClearPoll?: () => void;
  onUpvoteWishlist?: (wishlistId: string) => void;
  onTriggerAiWishlistSearch?: (wishlistId: string) => void;
  onAcquireWishlistTrack?: (wishlistId: string) => void;
  onSubmitWishlist?: (item: {
    songTitle: string;
    artist: string;
    preferredFormat: 'karaoke' | 'music' | 'any';
    notes?: string;
  }) => void;
  onSetAutopilotConfig?: (config: Partial<RoomState['autopilotConfig']>) => void;
  onSingerConfirmReady?: (songId: string) => void;
  onResumePausedSong?: (songId: string) => void;
  onSkipCallingSinger?: (songId: string) => void;
  onSetMicTalkover?: (active: boolean) => void;
  onAssignSoundPad?: (padId: string, assignment: Partial<SoundPadAssignment>) => void;
  onResetSoundPads?: () => void;
  onUpdateVirtualHostConfig?: (config: Partial<VirtualHostConfig>) => void;
  onTriggerVirtualHostCue?: (cueType: string, customText?: string) => void;
  onStartWheelGame?: (roundNumber?: number) => void;
  onChooseWheelSpinner?: (singerId?: string) => void;
  onSpinWheel?: (initiatedBy: string) => void;
  onResetWheelGame?: (resetNightWinners?: boolean) => void;
  onUpdateWheelPrizes?: (prizeLadder: WheelPrizeTier[]) => void;
  onSetCompetitionPerformer?: (contestantId: string | null) => void;
  onUpdateCompetitionStatus?: (status: CompetitionStatus) => void;
  onAssignCompetitionJudge?: (judgeNumber: number, userId?: string, username?: string, title?: string) => void;
  onAdvanceCompetitionRound?: (roundIndex: number, advancedContestantIds: string[]) => void;
  onUpdateCompetitionPrizes?: (prizes: CompetitionPrize[]) => void;
  onUpdateCompetitionRules?: (text: string, shareWithEntrants?: boolean) => void;
  onGenerateCompetitionRules?: (style?: 'tournament' | 'lounge' | 'battle') => void;
  onAddCompetitionContestant?: (singerId: string, singerName: string, songTitle: string, artist: string, vocalGenre: string) => void;
  onUpdateMonthlyPrizes?: (prizes: MonthlyPrize[]) => void;
  onResetMonthlySeason?: () => void;
}

export const HostConsole: React.FC<HostConsoleProps> = ({
  roomState,
  currentUser,
  currentSubscription,
  onOpenVenueManager,
  onOpenAiExpert,
  onOpenSubscriptionModal,
  onOpenLicensingGuide,
  onUpdateSongStatus,
  onRemoveSong,
  onUpvoteSong,
  onSubmitSong,
  onStartTriviaQuestion,
  onRevealTriviaAnswer,
  onNextTriviaRound,
  onResetTrivia,
  onSetMode,
  onSelectTriviaAnswer,
  hostAnswerIndex,
  onSetAnnouncement,
  onClearAnnouncement,
  onViewSingerProfile,
  onTriggerCustomFx,
  onAddCustomFx,
  onDeleteCustomFx,
  onStartPoll,
  onClosePoll,
  onClearPoll,
  onUpvoteWishlist,
  onTriggerAiWishlistSearch,
  onAcquireWishlistTrack,
  onSubmitWishlist,
  onSetAutopilotConfig,
  onSingerConfirmReady,
  onResumePausedSong,
  onSkipCallingSinger,
  onSetMicTalkover,
  onAssignSoundPad,
  onResetSoundPads,
  onUpdateVirtualHostConfig,
  onTriggerVirtualHostCue,
  onStartWheelGame,
  onChooseWheelSpinner,
  onSpinWheel,
  onResetWheelGame,
  onUpdateWheelPrizes,
  onSetCompetitionPerformer,
  onUpdateCompetitionStatus,
  onAssignCompetitionJudge,
  onAdvanceCompetitionRound,
  onUpdateCompetitionPrizes,
  onUpdateCompetitionRules,
  onGenerateCompetitionRules,
  onAddCompetitionContestant,
  onUpdateMonthlyPrizes,
  onResetMonthlySeason,
}) => {
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [isWishlistModalOpen, setIsWishlistModalOpen] = useState(false);
  const [isMonthlyModalOpen, setIsMonthlyModalOpen] = useState(false);
  const [crowdEraFilter, setCrowdEraFilter] = useState<EraTarget>('all');
  const [activeHostTab, setActiveHostTab] = useState<
    'overview' | 'dj_mixer' | 'wheel' | 'competition' | 'monthly_prizes' | 'karaoke' | 'trivia' | 'polls' | 'wishlist' | 'custom_fx' | 'media' | 'players'
  >('overview');

  // File ingestion & catalog recursion states
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isCatalogScanning, setIsCatalogScanning] = useState(false);
  const [catalogScanStatus, setCatalogScanStatus] = useState<string | null>(null);
  const [isTestingFadeOut, setIsTestingFadeOut] = useState(false);

  // --- RECURSIVE DIRECTORY SCANNING ENGINE FOR KARAOKE CATALOG ---
  const scanDirectoryRecursively = async (dirHandle: any, currentPath = ''): Promise<Array<{ name: string; relativePath: string; size?: number }>> => {
    const results: Array<{ name: string; relativePath: string; size?: number }> = [];
    try {
      for await (const entry of dirHandle.values()) {
        const relPath = currentPath ? `${currentPath}/${entry.name}` : entry.name;
        if (entry.kind === 'file') {
          let size: number | undefined;
          try {
            const file = await entry.getFile();
            size = file.size;
          } catch {
            // ignore
          }
          results.push({ name: entry.name, relativePath: relPath, size });
          if (results.length % 6 === 0) {
            setCatalogScanStatus(`Scanning sub-directory "${currentPath || dirHandle.name}"... Found ${results.length} files`);
          }
        } else if (entry.kind === 'directory') {
          setCatalogScanStatus(`Traversing sub-directory: ${relPath}...`);
          const subResults = await scanDirectoryRecursively(entry, relPath);
          results.push(...subResults);
        }
      }
    } catch (err) {
      console.warn('Error reading sub-directory handle:', err);
    }
    return results;
  };

  const processCatalogFiles = (files: Array<{ name: string; relativePath: string; size?: number }>) => {
    const validExts = ['.zip', '.cdg', '.mp3', '.mp4', '.mkv', '.webm', '.wav'];
    const matching = files.filter((f) => {
      const lower = f.name.toLowerCase();
      return validExts.some((ext) => lower.endsWith(ext));
    });

    const cdgMap = new Map<string, { name: string; relativePath: string; size?: number }>();
    const mp3Map = new Map<string, { name: string; relativePath: string; size?: number }>();
    const others: Array<{ name: string; relativePath: string; size?: number }> = [];

    for (const f of matching) {
      const lower = f.name.toLowerCase();
      const basePath = f.relativePath.substring(0, f.relativePath.lastIndexOf('.')) || f.relativePath;
      if (lower.endsWith('.cdg')) {
        cdgMap.set(basePath, f);
      } else if (lower.endsWith('.mp3')) {
        mp3Map.set(basePath, f);
      } else {
        others.push(f);
      }
    }

    const parseMeta = (name: string, relPath: string) => {
      const clean = name.replace(/\.[^/.]+$/, '');
      const parts = relPath.split('/').filter(Boolean);
      let era = '2000s';
      let genre = 'Karaoke Anthem';

      for (const p of parts) {
        const lp = p.toLowerCase();
        if (lp.includes('70s')) era = '70s';
        else if (lp.includes('80s')) era = '80s';
        else if (lp.includes('90s')) era = '90s';
        else if (lp.includes('2000s') || lp.includes('00s')) era = '2000s';
        else if (lp.includes('2010s') || lp.includes('10s')) era = '2010s';
        else if (lp.includes('2020s') || lp.includes('20s')) era = '2020s';

        if (lp.includes('rock')) genre = 'Classic Rock';
        else if (lp.includes('pop')) genre = 'Pop';
        else if (lp.includes('country')) genre = 'Country';
        else if (lp.includes('disco')) genre = 'Disco';
        else if (lp.includes('hip') || lp.includes('rap')) genre = 'Hip-Hop';
        else if (lp.includes('soul') || lp.includes('r&b')) genre = 'R&B / Soul';
      }

      const discPattern = /^([A-Za-z0-9]+(?:-[A-Za-z0-9]+)?)\s*-\s*(.+)$/;
      let discId: string | undefined;
      let remaining = clean;
      const match = clean.match(discPattern);
      if (match && match[1].length <= 10 && /\d/.test(match[1])) {
        discId = match[1].toUpperCase();
        remaining = match[2];
      }

      const dashParts = remaining.split(/\s+-\s+/);
      let artist = 'Unknown Artist';
      let title = remaining;
      if (dashParts.length >= 2) {
        artist = dashParts[0].trim();
        title = dashParts.slice(1).join(' - ').replace(/\s*\([^)]*(cdg|mp3)[^)]*\)/gi, '').trim();
      } else if (parts.length >= 2) {
        const parent = parts[parts.length - 2];
        if (parent && !parent.toLowerCase().includes('karaoke') && !parent.toLowerCase().includes('collection')) {
          artist = parent.trim();
        }
      }

      return { title, artist, discId, genre, era };
    };

    const tracks: any[] = [];

    // 1. Process all .zip archives (primary karaoke packages with cdg+mp3 inside)
    const zips = others.filter((f) => f.name.toLowerCase().endsWith('.zip'));
    for (const z of zips) {
      const meta = parseMeta(z.name, z.relativePath);
      tracks.push({
        ...meta,
        format: 'zip',
        filePath: z.relativePath,
        fileSizeBytes: z.size,
        durationSec: 215,
        key: 'C Maj',
        bpm: 120,
      });
    }

    // 2. Process paired CDG + MP3 in same subfolder
    const paired = new Set<string>();
    for (const [basePath, cdg] of cdgMap.entries()) {
      paired.add(basePath);
      const mp3 = mp3Map.get(basePath);
      const meta = parseMeta(cdg.name, cdg.relativePath);
      tracks.push({
        ...meta,
        format: 'cdg+mp3',
        filePath: cdg.relativePath,
        fileSizeBytes: (cdg.size || 0) + (mp3?.size || 0),
        durationSec: 220,
        key: 'D Min',
        bpm: 118,
      });
    }

    // 3. Standalone MP3s
    for (const [basePath, mp3] of mp3Map.entries()) {
      if (paired.has(basePath)) continue;
      const meta = parseMeta(mp3.name, mp3.relativePath);
      tracks.push({
        ...meta,
        format: 'mp3',
        filePath: mp3.relativePath,
        fileSizeBytes: mp3.size,
        durationSec: 210,
        key: 'G Maj',
        bpm: 115,
      });
    }

    // 4. Standalone MP4 & WAV
    const nonZips = others.filter((f) => !f.name.toLowerCase().endsWith('.zip'));
    for (const rf of nonZips) {
      const isWav = rf.name.toLowerCase().endsWith('.wav');
      const meta = parseMeta(rf.name, rf.relativePath);
      tracks.push({
        ...meta,
        format: isWav ? 'wav' : 'mp4',
        filePath: rf.relativePath,
        fileSizeBytes: rf.size,
        durationSec: isWav ? 210 : 240,
        key: 'E Maj',
        bpm: 124,
      });
    }

    return tracks;
  };

  const importScannedCatalogItems = async (items: Array<{ name: string; relativePath: string; size?: number }>, folderName: string) => {
    setIsCatalogScanning(true);
    setCatalogScanStatus(`Parsing ${items.length} files across all sub-directories...`);

    const parsed = processCatalogFiles(items);
    if (parsed.length === 0) {
      setIsCatalogScanning(false);
      setCatalogScanStatus(`No karaoke files found in "${folderName}" or its sub-directories. (Scanned ${items.length} files)`);
      setTimeout(() => setCatalogScanStatus(null), 5000);
      return;
    }

    try {
      // Connect / get database to store tracks
      const createRes = await fetch('/api/media/databases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${folderName} (Catalog Library)`,
          folderUrl: `local://${folderName}`,
          source: 'local',
        }),
      });
      const createData = await createRes.json();
      const dbId = createData.database?.id;

      if (dbId) {
        setCatalogScanStatus(`Indexing ${parsed.length} nested tracks into karaoke catalog...`);
        const scanRes = await fetch('/api/media/scan-folder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ databaseId: dbId, tracks: parsed }),
        });
        const scanData = await scanRes.json();
        const zipCount = parsed.filter((t) => t.format === 'zip').length;
        const cdgCount = parsed.filter((t) => t.format === 'cdg+mp3').length;

        setCatalogScanStatus(
          `✓ Recursive scan complete! Indexed ${parsed.length} nested files (${zipCount} ZIP packages, ${cdgCount} CDG+MP3 pairs) from "${folderName}"`
        );
        setTimeout(() => setCatalogScanStatus(null), 6000);
      }
    } catch (err) {
      console.error('Catalog ingestion error:', err);
      setCatalogScanStatus('Error indexing catalog files from sub-directories');
      setTimeout(() => setCatalogScanStatus(null), 4000);
    } finally {
      setIsCatalogScanning(false);
    }
  };

  // 1-Click Launch Folder Import with Sub-directory Traversal
  const handleImportCatalogFolder = async () => {
    if ('showDirectoryPicker' in window) {
      try {
        setIsCatalogScanning(true);
        setCatalogScanStatus('Opening folder picker for karaoke catalog...');
        const dirHandle = await (window as unknown as { showDirectoryPicker: () => Promise<any> }).showDirectoryPicker();
        setCatalogScanStatus(`Recursively scanning "${dirHandle.name}" and all sub-directories...`);
        const files = await scanDirectoryRecursively(dirHandle);
        await importScannedCatalogItems(files, dirHandle.name);
      } catch (err: unknown) {
        setIsCatalogScanning(false);
        setCatalogScanStatus(null);
        if ((err as Error)?.name !== 'AbortError') {
          fileInputRef.current?.click();
        }
      }
    } else {
      fileInputRef.current?.click();
    }
  };

  // HTML5 webkitdirectory change handler for sub-directory catalog imports
  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsCatalogScanning(true);
    setCatalogScanStatus(`Reading ${files.length} nested files across sub-directories...`);

    const items: Array<{ name: string; relativePath: string; size?: number }> = [];
    let rootName = 'Imported Catalog';

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const relPath = f.webkitRelativePath || f.name;
      if (i === 0 && f.webkitRelativePath) {
        rootName = f.webkitRelativePath.split('/')[0] || rootName;
      }
      items.push({ name: f.name, relativePath: relPath, size: f.size });
    }

    await importScannedCatalogItems(items, rootName);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Interactive Fade-Out Tester for Auto-Play
  const handleTestFadeOut = async (durationSec?: number) => {
    const fadeSec = durationSec || roomState.autopilotConfig?.fadeOutDurationSec || 4;
    setIsTestingFadeOut(true);
    setCatalogScanStatus(`Testing ${fadeSec}s auto-play fade out...`);

    if (!autopilotAudioEngine.isPlaying()) {
      autopilotAudioEngine.startBackgroundFiller(roomState.autopilotConfig?.backgroundGenre || 'lounge');
      await new Promise((r) => setTimeout(r, 600));
    }

    await autopilotAudioEngine.fadeOut(fadeSec);
    setIsTestingFadeOut(false);
    setCatalogScanStatus(`Fade out completed (${fadeSec}s).`);
    setTimeout(() => setCatalogScanStatus(null), 3000);
  };

  // Start karaoke song with automatic fade out of auto-play filler
  const handleStartSongWithFade = (songId: string) => {
    const fadeSec = roomState.autopilotConfig?.fadeOutDurationSec || 4;
    if (autopilotAudioEngine.isPlaying()) {
      autopilotAudioEngine.fadeOut(fadeSec);
    }
    onUpdateSongStatus(songId, 'playing');
  };

  const { activeMode, currentSong, songQueue, triviaState, leaderboard, connectedClientsCount, roomCode, activeAnnouncement, customFxList, activePoll, songWishlist = [], karaokeCompetition, monthlyChampionship } =
    roomState;

  return (
    <div className="space-y-6">
      {/* HOST MASTER DECK HEADER */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-fuchsia-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-fuchsia-600/30">
              <Disc className="w-6 h-6 animate-spin-slow" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-black text-white font-display">
                  DJ MASTER HOST CONSOLE
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-bold uppercase tracking-wider">
                  AUTHORITATIVE
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <p className="text-xs text-neutral-400">
                  Logged in as <strong className="text-fuchsia-400">{currentUser?.username || roomState.hostName}</strong>
                </p>
                <span className="text-neutral-600">•</span>
                {roomState.activeVenue ? (
                  <button
                    onClick={onOpenVenueManager}
                    className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/40 text-xs font-semibold hover:bg-violet-500/30 transition cursor-pointer"
                    title="Click to Switch or Manage Venues"
                  >
                    <Building2 className="w-3 h-3 text-violet-400" />
                    <span>📍 {roomState.activeVenue.name}</span>
                    <span className="font-mono text-[10px] bg-violet-900/60 px-1 rounded text-violet-200">
                      #{roomCode}
                    </span>
                  </button>
                ) : (
                  <span className="text-xs text-neutral-400 font-mono">Broadcast Room #{roomCode}</span>
                )}
              </div>
            </div>
          </div>

          {/* Master Mode Switcher (Karaoke / Trivia / Mixed / Competition) */}
          <div className="flex items-center gap-2 bg-neutral-950 p-1.5 rounded-2xl border border-neutral-800">
            <span className="text-[11px] uppercase font-bold text-neutral-500 pl-2 hidden sm:inline">Event Mode:</span>
            {(['mixed', 'karaoke', 'trivia', 'competition'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => onSetMode(mode)}
                className={`py-1.5 px-3 rounded-xl text-xs font-bold capitalize transition cursor-pointer ${
                  activeMode === mode
                    ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white shadow-md'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {mode === 'mixed'
                  ? '🔀 Mixed Live'
                  : mode === 'karaoke'
                  ? '🎤 Karaoke'
                  : mode === 'trivia'
                  ? '🎯 Trivia Show'
                  : '🏆 Vocal Contest'}
              </button>
            ))}
          </div>

          {/* Connected Audience Counter */}
          <div className="flex items-center gap-2 bg-neutral-950 border border-neutral-800 px-3 py-2 rounded-2xl shrink-0">
            <Users className="w-4 h-4 text-fuchsia-400" />
            <div>
              <span className="block text-[9px] uppercase font-bold text-neutral-500">Live Consoles</span>
              <span className="text-xs font-mono font-bold text-white">{connectedClientsCount} Connected</span>
            </div>
          </div>
        </div>

        {/* Sub-Tabs for Fast Deck Switching */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-neutral-800/80 overflow-x-auto">
          <button
            onClick={() => setActiveHostTab('overview')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'overview'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> All Decks
          </button>
          <button
            onClick={() => setActiveHostTab('competition')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer relative ${
              activeHostTab === 'competition'
                ? 'bg-gradient-to-r from-rose-600 to-fuchsia-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Vocal Contest</span>
            {karaokeCompetition?.currentPerformerId && (
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping ml-0.5" />
            )}
          </button>
          <button
            onClick={() => setActiveHostTab('monthly_prizes')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'monthly_prizes'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>Monthly Prizes</span>
          </button>
          <button
            onClick={() => setActiveHostTab('dj_mixer')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'dj_mixer'
                ? 'bg-gradient-to-r from-cyan-600 to-fuchsia-600 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" /> DJ Mixer &amp; Faders
          </button>
          <button
            onClick={() => setActiveHostTab('wheel')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'wheel'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black font-bold shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <span>🎡</span> Singer Wheel
            {roomState.wheelGameState?.status === 'waiting_for_spin' && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping ml-0.5" />
            )}
          </button>
          <button
            onClick={() => setActiveHostTab('karaoke')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'karaoke'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <span>🎤</span> Song Queue ({songQueue.length})
          </button>
          <button
            onClick={() => setActiveHostTab('trivia')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'trivia'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <span>🎯</span> Trivia Game Master
          </button>
          <button
            onClick={() => setActiveHostTab('polls')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'polls'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-fuchsia-400" /> Live Polls
            {activePoll && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping ml-0.5" />
            )}
          </button>
          <button
            onClick={() => setActiveHostTab('wishlist')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'wishlist'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Song Wishlist ({songWishlist.length})
          </button>
          <button
            onClick={() => setActiveHostTab('custom_fx')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'custom_fx'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Film className="w-3.5 h-3.5 text-rose-400" /> Custom FX &amp; Video Drops
          </button>
          <button
            onClick={() => setActiveHostTab('media')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'media'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5 text-cyan-400" /> Media Vault &amp; Playlists
          </button>
          <button
            onClick={() => setActiveHostTab('players')}
            className={`py-1.5 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeHostTab === 'players'
                ? 'bg-neutral-800 text-white border border-neutral-700'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <span>🏆</span> Scores &amp; Roster
          </button>

          <div className="ml-auto flex items-center gap-2 shrink-0">
            {onOpenAiExpert && (
              <button
                onClick={onOpenAiExpert}
                className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white text-xs font-bold shadow-md shadow-purple-600/20 flex items-center gap-1.5 transition cursor-pointer"
                title="Launch AI System Expert"
              >
                <Bot className="w-3.5 h-3.5 text-amber-300" />
                <span>AI Expert</span>
              </button>
            )}

            {onOpenVenueManager && (
              <button
                onClick={onOpenVenueManager}
                className="py-1.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                title="Manage Venues, Songs, Singers & Promotions"
              >
                <Building2 className="w-3.5 h-3.5 text-violet-400" />
                <span>Venues</span>
              </button>
            )}

            {onOpenSubscriptionModal && (
              <button
                onClick={onOpenSubscriptionModal}
                className={`py-1.5 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                  currentSubscription?.active
                    ? 'bg-fuchsia-950/40 border-fuchsia-500/40 text-fuchsia-300'
                    : 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-amber-300'
                }`}
                title="Host Pass / Stripe Subscription Status"
              >
                <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                <span>{currentSubscription?.active ? 'Host Pass: Active' : 'Get Host Pass'}</span>
              </button>
            )}

            {onOpenLicensingGuide && (
              <button
                onClick={onOpenLicensingGuide}
                className="py-1.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-400 hover:text-cyan-300 text-xs font-semibold hidden lg:flex items-center gap-1.5 transition cursor-pointer"
                title="Music Public Performance Licensing Guide"
              >
                <Globe className="w-3.5 h-3.5 text-cyan-400" />
                <span>Licensing</span>
              </button>
            )}

            <button
              onClick={handleImportCatalogFolder}
              disabled={isCatalogScanning}
              className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-neutral-950 font-black text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition cursor-pointer disabled:opacity-50"
              title="Import Karaoke Catalog: Recursively scans folder and all sub-directories for .zip, .cdg, .mp3, .mp4 files"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>{isCatalogScanning ? 'Scanning Subdirs...' : 'Import Catalog (Subdirs)'}</span>
            </button>

            <button
              onClick={() => setIsRequestModalOpen(true)}
              className="py-1.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-fuchsia-400" /> Add Request
            </button>
          </div>
        </div>
      </div>

      {/* SCANNING & CATALOG RECURSION STATUS BANNER */}
      {(isCatalogScanning || catalogScanStatus) && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            {isCatalogScanning ? (
              <Loader2 className="w-4 h-4 animate-spin text-amber-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{catalogScanStatus || 'Scanning nested sub-directories for karaoke catalog files...'}</span>
          </div>
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-amber-500/20 rounded border border-amber-500/30">
            Sub-directory Ingestion
          </span>
        </div>
      )}

      {/* HOST BROADCAST ANNOUNCEMENTS & SPECIALS */}
      <HostMessagingBar
        activeAnnouncement={activeAnnouncement}
        onSetAnnouncement={onSetAnnouncement}
        onClearAnnouncement={onClearAnnouncement}
      />

      {/* AUTOPILOT ENGINE COMMAND CENTER */}
      {roomState.autopilotConfig && (
        <div className="bg-neutral-900 border-2 border-fuchsia-500/40 rounded-3xl p-5 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-500/5 rounded-full blur-3xl pointer-events-none" />

          {/* Header & Master Toggle */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
            <div className="flex items-center gap-3">
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-lg ${
                roomState.autopilotConfig.enabled
                  ? 'bg-gradient-to-tr from-fuchsia-600 to-amber-500 shadow-fuchsia-500/30 animate-pulse'
                  : 'bg-neutral-800 text-neutral-400'
              }`}>
                <Disc className="w-5 h-5 animate-spin-slow" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-black text-white font-display uppercase tracking-wide">
                    Autopilot Host &amp; Playlist Engine
                  </h2>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                    roomState.autopilotConfig.enabled
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-neutral-800 text-neutral-500 border-neutral-700'
                  }`}>
                    {roomState.autopilotConfig.enabled ? 'ACTIVE & OPERATING' : 'MANUAL PAUSED'}
                  </span>
                </div>
                <p className="text-xs text-neutral-400">
                  Continuous filler music • Ready-button auto start • 10m pause limit with queue bottom priority • Trivia &amp; ad breaks
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() =>
                  onSetAutopilotConfig &&
                  onSetAutopilotConfig({ enabled: !roomState.autopilotConfig.enabled })
                }
                className={`py-2 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition active:scale-95 cursor-pointer shadow-md ${
                  roomState.autopilotConfig.enabled
                    ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white shadow-fuchsia-500/30'
                    : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border border-neutral-700'
                }`}
              >
                <Zap className="w-4 h-4 fill-current" />
                {roomState.autopilotConfig.enabled ? 'Autopilot: ON' : 'Autopilot: OFF'}
              </button>
            </div>
          </div>

          {/* Autopilot Real-time Status Message */}
          <div className="mt-3 p-2.5 rounded-xl bg-neutral-950/80 border border-neutral-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 truncate">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
              <span className="text-neutral-300 font-mono text-[11px] truncate">
                {roomState.autopilotConfig.statusMessage || 'Autopilot operating background music seamlessly.'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest shrink-0 hidden sm:inline">
              NEVER DEAD AIR
            </span>
          </div>

          {/* Autopilot Configuration Grids (5 Cards) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4">
            {/* 1. Songs Before Trivia Contest */}
            <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-neutral-300 flex items-center gap-1.5">
                  <span>🎯</span> Trivia Interval
                </span>
                <span className="text-[10px] font-mono text-fuchsia-400 font-bold bg-fuchsia-500/10 px-2 py-0.5 rounded border border-fuchsia-500/20">
                  {roomState.autopilotConfig.songsCompletedSinceTrivia} / {roomState.autopilotConfig.songsBeforeTrivia || '∞'}
                </span>
              </div>
              <select
                value={roomState.autopilotConfig.songsBeforeTrivia}
                onChange={(e) =>
                  onSetAutopilotConfig &&
                  onSetAutopilotConfig({ songsBeforeTrivia: Number(e.target.value) })
                }
                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs font-bold text-white outline-none cursor-pointer"
              >
                <option value={1}>Every 1 Song (High Hype)</option>
                <option value={2}>Every 2 Songs (Recommended)</option>
                <option value={3}>Every 3 Songs</option>
                <option value={5}>Every 5 Songs</option>
                <option value={0}>Disabled / Manual Only</option>
              </select>
              <span className="text-[10px] text-neutral-500 block">
                Automatically launches a crowd trivia round after threshold
              </span>
            </div>

            {/* 2. Songs Before Ad Break / Venue Special */}
            <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-neutral-300 flex items-center gap-1.5">
                  <span>🍸</span> Ad / Special Interval
                </span>
                <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {roomState.autopilotConfig.songsCompletedSinceAd} / {roomState.autopilotConfig.songsBeforeAd || '∞'}
                </span>
              </div>
              <select
                value={roomState.autopilotConfig.songsBeforeAd}
                onChange={(e) =>
                  onSetAutopilotConfig &&
                  onSetAutopilotConfig({ songsBeforeAd: Number(e.target.value) })
                }
                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs font-bold text-white outline-none cursor-pointer"
              >
                <option value={2}>Every 2 Songs</option>
                <option value={3}>Every 3 Songs (Recommended)</option>
                <option value={4}>Every 4 Songs</option>
                <option value={6}>Every 6 Songs</option>
                <option value={0}>Disabled</option>
              </select>
              <span className="text-[10px] text-neutral-500 block">
                Broadcasts venue specials, drink deals &amp; host promos
              </span>
            </div>

            {/* 3. Singer Ready Timeout */}
            <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-neutral-300 flex items-center gap-1.5">
                  <span>⏱️</span> Ready Check Limit
                </span>
                <span className="text-[10px] font-mono text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                  {roomState.autopilotConfig.readyTimeoutSec}s
                </span>
              </div>
              <select
                value={roomState.autopilotConfig.readyTimeoutSec}
                onChange={(e) =>
                  onSetAutopilotConfig &&
                  onSetAutopilotConfig({ readyTimeoutSec: Number(e.target.value) })
                }
                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs font-bold text-white outline-none cursor-pointer"
              >
                <option value={30}>30 Seconds (Fast Pace)</option>
                <option value={60}>60 Seconds (Standard)</option>
                <option value={90}>90 Seconds (Relaxed)</option>
              </select>
              <span className="text-[10px] text-neutral-500 block">
                Time before unconfirmed song pauses to bottom of queue
              </span>
            </div>

            {/* 4. Background Filler Genre & 10m Pause Limit */}
            <div className="bg-neutral-950/80 border border-neutral-800 rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-neutral-300 flex items-center gap-1.5">
                  <span>🎵</span> Filler Audio Style
                </span>
                <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  10m Discard
                </span>
              </div>
              <select
                value={roomState.autopilotConfig.backgroundGenre}
                onChange={(e) =>
                  onSetAutopilotConfig &&
                  onSetAutopilotConfig({ backgroundGenre: e.target.value as any })
                }
                className="w-full bg-neutral-900 border border-neutral-800 rounded-xl p-2 text-xs font-bold text-white outline-none cursor-pointer"
              >
                <option value="lounge">🎷 Smooth Lounge Jazz</option>
                <option value="lofi">☕ Warm Lo-Fi Chillhop</option>
                <option value="club_energy">⚡ Club Energy Beats</option>
                <option value="funk_groove">🕺 Funky Slap Bass</option>
              </select>
              <span className="text-[10px] text-neutral-500 block">
                Paused songs discard in 10m • Music plays continuously
              </span>
            </div>

            {/* 5. Auto-Play Fade Out (1s to 8s selectable range) */}
            <div className="bg-neutral-950/80 border border-amber-500/30 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white flex items-center gap-1.5">
                  <span>🎚️</span> Fade Out Range
                </span>
                <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/20 px-2 py-0.5 rounded border border-amber-500/40">
                  {roomState.autopilotConfig.fadeOutDurationSec || 4}s
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-neutral-400">
                  <span>Fast (1s)</span>
                  <span className="font-bold text-amber-300 font-mono">
                    {roomState.autopilotConfig.fadeOutDurationSec || 4} sec
                  </span>
                  <span>Smooth (8s)</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="8"
                  step="1"
                  value={roomState.autopilotConfig.fadeOutDurationSec || 4}
                  onChange={(e) =>
                    onSetAutopilotConfig &&
                    onSetAutopilotConfig({ fadeOutDurationSec: Number(e.target.value) })
                  }
                  className="w-full accent-amber-400 cursor-pointer h-1.5 bg-neutral-800 rounded-lg"
                />
              </div>

              {/* Quick Select Buttons: 8s down to 1s */}
              <div className="flex items-center justify-between gap-1 pt-0.5">
                {[8, 6, 4, 2, 1].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      onSetAutopilotConfig &&
                      onSetAutopilotConfig({ fadeOutDurationSec: sec })
                    }
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer ${
                      (roomState.autopilotConfig.fadeOutDurationSec || 4) === sec
                        ? 'bg-amber-500 text-neutral-950 shadow-sm'
                        : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>

              <div className="pt-1 flex items-center justify-between gap-2 border-t border-neutral-900">
                <span className="text-[10px] text-neutral-500 leading-tight">
                  Smooth fade on autoplay &amp; transitions
                </span>
                <button
                  type="button"
                  disabled={isTestingFadeOut}
                  onClick={() => handleTestFadeOut()}
                  className="py-1 px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-amber-300 text-[10px] font-bold border border-neutral-700 transition cursor-pointer shrink-0 disabled:opacity-50"
                  title="Test audio fade out now"
                >
                  {isTestingFadeOut ? 'Fading...' : 'Test Fade'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIRTUAL HOST & AUDIBLE MC CONTROLLER */}
      {roomState.autopilotConfig?.virtualHost && (
        <VirtualHostController
          virtualHostConfig={roomState.autopilotConfig.virtualHost}
          autopilotEnabled={roomState.autopilotConfig.enabled}
          onUpdateConfig={(cfg) => {
            if (onUpdateVirtualHostConfig) {
              onUpdateVirtualHostConfig(cfg);
            }
          }}
          onTriggerCue={(cueType, customText) => {
            if (onTriggerVirtualHostCue) {
              onTriggerVirtualHostCue(cueType, customText);
            }
          }}
          isHost={true}
        />
      )}

      {/* SYNCHRONIZED BROADCAST SOUNDBOARD WITH LYRIA SFX */}
      <SoundboardDrawer
        isHost={true}
        soundPads={roomState.soundPads}
        onAssignPad={onAssignSoundPad}
        onResetPads={onResetSoundPads}
      />

      {/* MAIN DECKS GRID */}
      {activeHostTab === 'overview' ? (
        <div className="space-y-6">
          {/* DJ AUDIO MIXER CONSOLE (Karaoke vs Background Music, Sidechain Mic & Crossfader) */}
          <DjMixer
            currentKaraokeSong={currentSong}
            onTriggerCustomFx={onTriggerCustomFx}
            isAutopilotEnabled={roomState.autopilotConfig?.enabled}
            onSetMicTalkover={onSetMicTalkover}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN: SONG QUEUE & KARAOKE (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <SongQueueList
                currentSong={currentSong}
                queue={songQueue}
                isHost={true}
                currentPlayerId={currentUser?.id || 'host'}
                onUpvote={onUpvoteSong}
                onUpdateStatus={onUpdateSongStatus}
                onRemoveSong={onRemoveSong}
                onOpenRequestModal={() => setIsRequestModalOpen(true)}
                onViewSingerProfile={onViewSingerProfile}
                onSingerConfirmReady={onSingerConfirmReady}
                onResumePausedSong={onResumePausedSong}
                onSkipCallingSinger={onSkipCallingSinger}
              />
            </div>

            {/* RIGHT COLUMN: TRIVIA & LEADERBOARD (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              <TriviaBoard
                triviaState={triviaState}
                isHost={true}
                selectedAnswerIndex={hostAnswerIndex}
                onSelectAnswer={onSelectTriviaAnswer}
                onStartQuestion={onStartTriviaQuestion}
                onRevealAnswer={onRevealTriviaAnswer}
                onNextRound={onNextTriviaRound}
                onResetTrivia={onResetTrivia}
                crowdEraFilter={crowdEraFilter}
                onEraFilterChange={setCrowdEraFilter}
              />

              <Leaderboard players={leaderboard} currentPlayerId={currentUser?.id} />
            </div>
          </div>

          {/* Real-Time Audience Poll Controller */}
          <HostPollController
            activePoll={activePoll}
            onStartPoll={onStartPoll || (() => {})}
            onClosePoll={onClosePoll || (() => {})}
            onClearPoll={onClearPoll || (() => {})}
          />

          {/* Singer Fortune Wheel Game Master Deck */}
          <WheelHostManager
            wheelState={roomState.wheelGameState}
            songQueue={songQueue}
            currentSong={currentSong}
            onStartWheelGame={onStartWheelGame || (() => {})}
            onChooseSpinner={onChooseWheelSpinner || (() => {})}
            onSpinWheel={onSpinWheel || (() => {})}
            onResetWheelGame={onResetWheelGame || (() => {})}
            onUpdatePrizes={onUpdateWheelPrizes}
          />

          {/* Custom FX & Video Drops Manager */}
          <CustomFxManager
            customFxList={customFxList}
            onTriggerFx={onTriggerCustomFx}
            onAddFx={onAddCustomFx}
            onDeleteFx={onDeleteCustomFx}
            isHost={true}
          />

          {/* Song Wishlist & 3-Month AI Availability Scanner */}
          <SongWishlistManager
            wishlist={songWishlist}
            isHost={true}
            currentPlayerId={currentUser?.id || 'host'}
            onUpvote={onUpvoteWishlist || (() => {})}
            onTriggerAiSearch={onTriggerAiWishlistSearch}
            onAcquireTrack={onAcquireWishlistTrack}
            onOpenWishlistModal={() => setIsWishlistModalOpen(true)}
          />

          {/* Media Vault & Folder Sync Deck */}
          <MediaDatabaseManager onQueueTrack={onSubmitSong} />
        </div>
      ) : activeHostTab === 'competition' && karaokeCompetition ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <KaraokeCompetitionHost
            competition={karaokeCompetition}
            currentUser={currentUser}
            onSetPerformer={onSetCompetitionPerformer || (() => {})}
            onUpdateStatus={onUpdateCompetitionStatus || (() => {})}
            onAssignJudge={onAssignCompetitionJudge || (() => {})}
            onAdvanceRound={onAdvanceCompetitionRound || (() => {})}
            onUpdatePrizes={onUpdateCompetitionPrizes || (() => {})}
            onUpdateRules={onUpdateCompetitionRules || (() => {})}
            onGenerateRules={onGenerateCompetitionRules || (() => {})}
            onAddContestant={onAddCompetitionContestant || (() => {})}
          />
        </div>
      ) : activeHostTab === 'monthly_prizes' && monthlyChampionship ? (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-black shadow-lg">
                  <Crown className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-white font-display">
                    {monthlyChampionship.currentMonth} Championship Management
                  </h2>
                  <p className="text-xs text-neutral-400">
                    Host control deck for monthly prizes, leaderboard ranking, and season archive
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsMonthlyModalOpen(true)}
                className="py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase tracking-wider transition cursor-pointer"
              >
                Open Full Championship Modal
              </button>
            </div>

            {/* Quick Prize Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {monthlyChampionship.prizes.map((pz) => (
                <div key={pz.rank} className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 text-center space-y-1">
                  <span className="text-2xl block">{pz.icon}</span>
                  <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">{pz.badge}</span>
                  <h4 className="text-xs font-bold text-white truncate">{pz.title}</h4>
                  <span className="text-xs font-mono font-black text-amber-300 block">{pz.reward}</span>
                  <span className="text-[10px] text-neutral-500">{pz.valueEstimate}</span>
                </div>
              ))}
            </div>

            {/* Top 5 Monthly Standings */}
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-neutral-400">Current Monthly Standings Top 5</h4>
              {monthlyChampionship.monthlyLeaderboard.slice(0, 5).map((entry, idx) => (
                <div key={entry.userId} className="flex items-center justify-between p-3 rounded-2xl bg-neutral-950 border border-neutral-800 text-xs">
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-lg font-black flex items-center justify-center text-[10px] ${
                      idx === 0 ? 'bg-amber-400 text-black' : idx === 1 ? 'bg-slate-300 text-black' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-neutral-800 text-neutral-400'
                    }`}>
                      {idx + 1}
                    </span>
                    <span className="font-bold text-white">{entry.username}</span>
                  </div>
                  <span className="font-mono font-bold text-amber-400">{entry.monthlyPoints.toLocaleString()} pts</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeHostTab === 'dj_mixer' ? (
        <div className="max-w-5xl mx-auto space-y-6">
          <DjMixer
            currentKaraokeSong={currentSong}
            onTriggerCustomFx={onTriggerCustomFx}
            isAutopilotEnabled={roomState.autopilotConfig?.enabled}
            onSetMicTalkover={onSetMicTalkover}
          />
        </div>
      ) : activeHostTab === 'wheel' ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <WheelHostManager
            wheelState={roomState.wheelGameState}
            songQueue={songQueue}
            currentSong={currentSong}
            onStartWheelGame={onStartWheelGame || (() => {})}
            onChooseSpinner={onChooseWheelSpinner || (() => {})}
            onSpinWheel={onSpinWheel || (() => {})}
            onResetWheelGame={onResetWheelGame || (() => {})}
            onUpdatePrizes={onUpdateWheelPrizes}
          />
        </div>
      ) : activeHostTab === 'karaoke' ? (
        <SongQueueList
          currentSong={currentSong}
          queue={songQueue}
          isHost={true}
          currentPlayerId={currentUser?.id || 'host'}
          onUpvote={onUpvoteSong}
          onUpdateStatus={(songId, status) => {
            if (status === 'playing') {
              handleStartSongWithFade(songId);
            } else {
              onUpdateSongStatus(songId, status);
            }
          }}
          onRemoveSong={onRemoveSong}
          onOpenRequestModal={() => setIsRequestModalOpen(true)}
          onViewSingerProfile={onViewSingerProfile}
          onSingerConfirmReady={onSingerConfirmReady}
          onResumePausedSong={onResumePausedSong}
          onSkipCallingSinger={onSkipCallingSinger}
        />
      ) : activeHostTab === 'trivia' ? (
        <div className="max-w-3xl mx-auto space-y-6">
          <TriviaBoard
            triviaState={triviaState}
            isHost={true}
            selectedAnswerIndex={hostAnswerIndex}
            onSelectAnswer={onSelectTriviaAnswer}
            onStartQuestion={onStartTriviaQuestion}
            onRevealAnswer={onRevealTriviaAnswer}
            onNextRound={onNextTriviaRound}
            onResetTrivia={onResetTrivia}
            crowdEraFilter={crowdEraFilter}
            onEraFilterChange={setCrowdEraFilter}
          />
        </div>
      ) : activeHostTab === 'polls' ? (
        <div className="max-w-3xl mx-auto space-y-6">
          <HostPollController
            activePoll={activePoll}
            onStartPoll={onStartPoll || (() => {})}
            onClosePoll={onClosePoll || (() => {})}
            onClearPoll={onClearPoll || (() => {})}
          />
        </div>
      ) : activeHostTab === 'wishlist' ? (
        <div className="max-w-4xl mx-auto space-y-6">
          <SongWishlistManager
            wishlist={songWishlist}
            isHost={true}
            currentPlayerId={currentUser?.id || 'host'}
            onUpvote={onUpvoteWishlist || (() => {})}
            onTriggerAiSearch={onTriggerAiWishlistSearch}
            onAcquireTrack={onAcquireWishlistTrack}
            onOpenWishlistModal={() => setIsWishlistModalOpen(true)}
          />
        </div>
      ) : activeHostTab === 'custom_fx' ? (
        <CustomFxManager
          customFxList={customFxList}
          onTriggerFx={onTriggerCustomFx}
          onAddFx={onAddCustomFx}
          onDeleteFx={onDeleteCustomFx}
          isHost={true}
        />
      ) : activeHostTab === 'media' ? (
        <MediaDatabaseManager onQueueTrack={onSubmitSong} />
      ) : (
        <div className="max-w-2xl mx-auto space-y-6">
          <Leaderboard players={leaderboard} currentPlayerId={currentUser?.id} />
        </div>
      )}

      {/* Request Song Modal */}
      <RequestSongModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        onSubmitSong={onSubmitSong}
        defaultSingerName={currentUser?.username || 'DJ VIP'}
        defaultSingerId={currentUser?.id || 'host'}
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
      />

      {/* Monthly Championship Management Modal */}
      {monthlyChampionship && (
        <MonthlyPrizeModal
          isOpen={isMonthlyModalOpen}
          onClose={() => setIsMonthlyModalOpen(false)}
          monthlyState={monthlyChampionship}
          isHost={true}
          currentUserId={currentUser?.id}
          onUpdatePrizes={onUpdateMonthlyPrizes}
          onResetSeason={onResetMonthlySeason}
        />
      )}

      {/* Hidden file input with webkitdirectory for recursive sub-directory folder picking */}
      <input
        ref={fileInputRef}
        type="file"
        // @ts-expect-error webkitdirectory is standard for folder picking in HTML5
        webkitdirectory=""
        directory=""
        multiple
        className="hidden"
        onChange={handleFileInputChange}
      />
    </div>
  );
};
