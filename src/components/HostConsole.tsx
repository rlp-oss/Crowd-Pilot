import React, { useState, useEffect } from 'react';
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
  BalloonPrize,
  SpeedTrapQuestionType,
  SpeedTrapSong,
  SingerProfile,
  MidiControlAction,
  HostWebcamConfig,
  LibrarySeparationSettings,
  SingerFinishTransitionRules,
} from '../types';
import { AmbientFillerConfigModal } from './AmbientFillerConfigModal';
import { TransitionAuditionModal } from './TransitionAuditionModal';
import { DEFAULT_LIBRARY_SEPARATION_SETTINGS } from '../data/librarySeparationConfig';
import { QuickLaunchToolbar } from './QuickLaunchToolbar';
import { BalloonGameHost } from './BalloonGameHost';
import { SpeedTrapHost } from './SpeedTrapHost';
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
import { StreamingPlaylistHub } from './StreamingPlaylistHub';
import { useStreamingPlayback } from '../hooks/useStreamingPlayback';
import { MusicBingoHost } from './MusicBingoHost';
import { SingerBingoJackpotHost } from './SingerBingoJackpotHost';
import { JustKaraokeOperationsScreen } from './JustKaraokeOperationsScreen';
import { SingerMigrationHub } from './SingerMigrationHub';
import { StreamDeckPowerhouse } from './StreamDeckPowerhouse';
import { MidiControllerModal } from './MidiControllerModal';
import { HostWebcamMonitor } from './HostWebcamMonitor';
import { RackSideMenu } from './RackSideMenu';
import { RackColumnMenu } from './RackColumnMenu';
import { MasterLeftColumnMenu } from './MasterLeftColumnMenu';
import {
  RackPresetId,
  RackModuleId,
  PRESET_RACKS,
  RACK_MODULES,
  HostModalId,
  HOST_MODALS,
} from '../types/rack';
import { socketClient } from '../services/socket';
import {
  Disc,
  Users,
  Layers,
  Database,
  Tv,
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
  Radio,
  Youtube,
  Headphones,
  SkipBack,
  SkipForward,
  Flame,
  Pause,
  Play,
  Camera,
  Video,
  GripVertical,
  Pin,
  PinOff,
  PanelRightClose,
} from 'lucide-react';
import { soundEngine, autopilotAudioEngine } from '../utils/audio';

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
  onSetMode: (mode: RoomState['activeMode']) => void;
  onStartBingoRound?: (roundNumber?: number, themeId?: string) => void;
  onCallBingoSong?: (songId: string, letter?: 'B' | 'I' | 'N' | 'G' | 'O') => void;
  onVerifyBingo?: (claimId: string, approved: boolean, pointsAwarded?: number) => void;
  onAdvanceBingoRound?: (nextThemeId?: string) => void;
  onResetBingoGame?: () => void;
  onOpenPromotionsModal?: () => void;
  onStartBalloonGame?: () => void;
  onSelectBalloonContestant?: (contestantId: string, contestantName: string) => void;
  onChooseBalloon?: (balloonId: string) => void;
  onOfferBalloonBarter?: (points: number) => void;
  onAcceptBalloonBarter?: () => void;
  onKeepBalloon?: () => void;
  onTradeBalloon?: (newBalloonId: string) => void;
  onRevealFinalBalloon?: () => void;
  onUpdateBalloonPrizes?: (prizes: BalloonPrize[]) => void;
  onResetBalloonGame?: () => void;
  onStartSpeedTrapRound?: (roundNumber?: number, isFinalRound?: boolean, songId?: string) => void;
  onStartSpeedTrapQuestion?: (questionType: SpeedTrapQuestionType) => void;
  onRevealSpeedTrapAnswer?: () => void;
  onNextSpeedTrapQuestion?: () => void;
  onAdvanceSpeedTrapRound?: (nextRoundNumber?: number, isFinalRound?: boolean) => void;
  onResetSpeedTrapGame?: () => void;
  onAddSpeedTrapSong?: (song: SpeedTrapSong) => void;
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
  initialTab?: string;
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
  onSaveSingerProfiles?: (updatedProfiles: Record<string, SingerProfile>) => void;
  onUpdateHostWebcamConfig?: (config: Partial<HostWebcamConfig>) => void;
  // Controlled modal & sidebar props for App.tsx integration
  isRequestModalOpen?: boolean;
  onSetRequestModalOpen?: (open: boolean) => void;
  isWishlistModalOpen?: boolean;
  onSetWishlistModalOpen?: (open: boolean) => void;
  isMonthlyModalOpen?: boolean;
  onSetMonthlyModalOpen?: (open: boolean) => void;
  isMidiModalOpen?: boolean;
  onSetMidiModalOpen?: (open: boolean) => void;
  isAmbientModalOpen?: boolean;
  onSetAmbientModalOpen?: (open: boolean) => void;
  isAuditionModalOpen?: boolean;
  onSetAuditionModalOpen?: (open: boolean) => void;
  activeRackPreset?: RackPresetId;
  onSelectRackPreset?: (preset: RackPresetId) => void;
  hideInternalSidebar?: boolean;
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
  onStartBalloonGame,
  onSelectBalloonContestant,
  onChooseBalloon,
  onOfferBalloonBarter,
  onAcceptBalloonBarter,
  onKeepBalloon,
  onTradeBalloon,
  onRevealFinalBalloon,
  onUpdateBalloonPrizes,
  onResetBalloonGame,
  onStartSpeedTrapRound,
  onStartSpeedTrapQuestion,
  onRevealSpeedTrapAnswer,
  onNextSpeedTrapQuestion,
  onAdvanceSpeedTrapRound,
  onResetSpeedTrapGame,
  onAddSpeedTrapSong,
  onStartBingoRound,
  onCallBingoSong,
  onVerifyBingo,
  onAdvanceBingoRound,
  onResetBingoGame,
  onOpenPromotionsModal,
  onSaveSingerProfiles,
  onUpdateHostWebcamConfig,
  initialTab,
  isRequestModalOpen: controlledRequestModalOpen,
  onSetRequestModalOpen,
  isWishlistModalOpen: controlledWishlistModalOpen,
  onSetWishlistModalOpen,
  isMonthlyModalOpen: controlledMonthlyModalOpen,
  onSetMonthlyModalOpen,
  isMidiModalOpen: controlledMidiModalOpen,
  onSetMidiModalOpen,
  isAmbientModalOpen: controlledAmbientModalOpen,
  onSetAmbientModalOpen,
  isAuditionModalOpen: controlledAuditionModalOpen,
  onSetAuditionModalOpen,
  activeRackPreset: controlledActiveRackPreset,
  onSelectRackPreset: controlledOnSelectRackPreset,
  hideInternalSidebar = false,
}) => {
  const [isRequestModalOpenInternal, setIsRequestModalOpenInternal] = useState(false);
  const isRequestModalOpen = controlledRequestModalOpen !== undefined ? controlledRequestModalOpen : isRequestModalOpenInternal;
  const setIsRequestModalOpen = (open: boolean) => {
    setIsRequestModalOpenInternal(open);
    onSetRequestModalOpen?.(open);
  };

  const [isWishlistModalOpenInternal, setIsWishlistModalOpenInternal] = useState(false);
  const isWishlistModalOpen = controlledWishlistModalOpen !== undefined ? controlledWishlistModalOpen : isWishlistModalOpenInternal;
  const setIsWishlistModalOpen = (open: boolean) => {
    setIsWishlistModalOpenInternal(open);
    onSetWishlistModalOpen?.(open);
  };

  const [isMonthlyModalOpenInternal, setIsMonthlyModalOpenInternal] = useState(false);
  const isMonthlyModalOpen = controlledMonthlyModalOpen !== undefined ? controlledMonthlyModalOpen : isMonthlyModalOpenInternal;
  const setIsMonthlyModalOpen = (open: boolean) => {
    setIsMonthlyModalOpenInternal(open);
    onSetMonthlyModalOpen?.(open);
  };

  const [isMidiModalOpenInternal, setIsMidiModalOpenInternal] = useState(false);
  const isMidiModalOpen = controlledMidiModalOpen !== undefined ? controlledMidiModalOpen : isMidiModalOpenInternal;
  const setIsMidiModalOpen = (open: boolean) => {
    setIsMidiModalOpenInternal(open);
    onSetMidiModalOpen?.(open);
  };

  const [crowdEraFilter, setCrowdEraFilter] = useState<EraTarget>('all');
  const [activeHostTab, setActiveHostTab] = useState<
    'overview' | 'stream_deck' | 'webcam' | 'dj_mixer' | 'wheel' | 'balloons' | 'speed_trap' | 'music_bingo' | 'competition' | 'monthly_prizes' | 'karaoke' | 'streaming' | 'trivia' | 'polls' | 'wishlist' | 'custom_fx' | 'media' | 'players' | 'migration' | 'ambient_filler'
  >('karaoke');
  const [isAllPagesDropdownOpen, setIsAllPagesDropdownOpen] = useState(false);

  // Sync activeHostTab with initialTab when parent changes it
  useEffect(() => {
    if (initialTab && initialTab !== activeHostTab) {
      setActiveHostTab(initialTab as any);
    }
  }, [initialTab]);

  // --- AMBIENT FILLER & 257K LIBRARY SEPARATION STATE ---
  const [isAmbientModalOpenInternal, setIsAmbientModalOpenInternal] = useState(false);
  const isAmbientModalOpen = controlledAmbientModalOpen !== undefined ? controlledAmbientModalOpen : isAmbientModalOpenInternal;
  const setIsAmbientModalOpen = (open: boolean) => {
    setIsAmbientModalOpenInternal(open);
    onSetAmbientModalOpen?.(open);
  };

  const [isAuditionModalOpenInternal, setIsAuditionModalOpenInternal] = useState(false);
  const isAuditionModalOpen = controlledAuditionModalOpen !== undefined ? controlledAuditionModalOpen : isAuditionModalOpenInternal;
  const setIsAuditionModalOpen = (open: boolean) => {
    setIsAuditionModalOpenInternal(open);
    onSetAuditionModalOpen?.(open);
  };
  const [librarySettings, setLibrarySettings] = useState<LibrarySeparationSettings>(() => {
    try {
      const saved = localStorage.getItem('crowdpilot_library_separation');
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_LIBRARY_SEPARATION_SETTINGS;
  });
  const [isFillerActive, setIsFillerActive] = useState<boolean>(false);
  const [intermissionRemaining, setIntermissionRemaining] = useState<number | null>(null);
  const [nextSingerNotice, setNextSingerNotice] = useState<{ singer: string; song: string; id: string } | null>(null);
  const intermissionTimerRef = React.useRef<any>(null);

  const handleApplyAuditionRules = (updatedRules: Partial<SingerFinishTransitionRules>) => {
    setLibrarySettings((prev) => {
      const next: LibrarySeparationSettings = {
        ...prev,
        transitionRules: {
          ...prev.transitionRules,
          ...updatedRules,
        },
        lastUpdated: Date.now(),
      };
      try {
        localStorage.setItem('crowdpilot_library_separation', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Sync ambient filler playing state with autopilot audio engine
  useEffect(() => {
    const checkPlaying = () => {
      setIsFillerActive(autopilotAudioEngine.isPlaying());
    };
    const interval = setInterval(checkPlaying, 1000);
    return () => clearInterval(interval);
  }, []);

  // Clean up intermission timer on unmount
  useEffect(() => {
    return () => {
      if (intermissionTimerRef.current) clearInterval(intermissionTimerRef.current);
    };
  }, []);

  // --- MASTER LEFT SIDE MENU & MODAL/MODULE DISPATCHER ---
  const [isRackSideMenuOpen, setIsRackSideMenuOpen] = useState(true);
  const [activeRackPreset, setActiveRackPreset] = useState<RackPresetId>(() => {
    try {
      const saved = localStorage.getItem('crowdpilot_rack_preset');
      if (saved && ['karaoke', 'karaoke_gameshow', 'dj', 'dj_gameshow', 'gameshow', 'custom'].includes(saved)) {
        return saved as RackPresetId;
      }
    } catch {}
    return 'karaoke';
  });

  const [mountedRackModules, setMountedRackModules] = useState<RackModuleId[]>(() => {
    try {
      const saved = localStorage.getItem('crowdpilot_rack_modules');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return PRESET_RACKS.karaoke.moduleIds;
  });

  const [activeMountedModalIds, setActiveMountedModalIds] = useState<HostModalId[]>(() => {
    try {
      const saved = localStorage.getItem('crowdpilot_mounted_modals');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed as HostModalId[];
      }
    } catch {}
    return PRESET_RACKS.karaoke.modalIds || ['ambient_filler', 'audition_transition', 'request_song', 'venues'];
  });

  const [isRackDocked, setIsRackDocked] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('crowdpilot_rack_docked');
      if (saved !== null) return saved === 'true';
    } catch {}
    return true; // Default docked on left for pro workflow
  });

  useEffect(() => {
    if (controlledActiveRackPreset && controlledActiveRackPreset !== activeRackPreset) {
      handleSelectRackPreset(controlledActiveRackPreset);
    }
  }, [controlledActiveRackPreset]);

  const handleSelectRackPreset = (presetId: RackPresetId) => {
    setActiveRackPreset(presetId);
    controlledOnSelectRackPreset?.(presetId);
    try {
      localStorage.setItem('crowdpilot_rack_preset', presetId);
    } catch {}

    if (presetId !== 'custom') {
      const preset = PRESET_RACKS[presetId];
      const modules = preset.moduleIds;
      const modals = preset.modalIds;
      setMountedRackModules(modules);
      setActiveMountedModalIds(modals);
      try {
        localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(modules));
        localStorage.setItem('crowdpilot_mounted_modals', JSON.stringify(modals));
      } catch {}

      if (activeHostTab !== 'overview' && !modules.includes(activeHostTab as RackModuleId)) {
        setActiveHostTab(modules[0] as any);
      }
    }
  };

  const handleToggleModuleCheckbox = (moduleId: RackModuleId) => {
    setActiveRackPreset('custom');
    try {
      localStorage.setItem('crowdpilot_rack_preset', 'custom');
    } catch {}

    setMountedRackModules((prev) => {
      let next: RackModuleId[];
      if (prev.includes(moduleId)) {
        next = prev.filter((id) => id !== moduleId);
        if (next.length === 0) next = ['karaoke']; // keep at least one
      } else {
        next = [...prev, moduleId];
      }
      try {
        localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(next));
      } catch {}
      if (activeHostTab !== 'overview' && !next.includes(activeHostTab as RackModuleId)) {
        setActiveHostTab(next[0] as any);
      }
      return next;
    });
  };

  const handleToggleModalCheckbox = (modalId: HostModalId) => {
    setActiveRackPreset('custom');
    try {
      localStorage.setItem('crowdpilot_rack_preset', 'custom');
    } catch {}

    setActiveMountedModalIds((prev) => {
      const next = prev.includes(modalId)
        ? prev.filter((id) => id !== modalId)
        : [...prev, modalId];
      try {
        localStorage.setItem('crowdpilot_mounted_modals', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleOpenModalDirectly = (modalId: HostModalId) => {
    switch (modalId) {
      case 'ambient_filler':
        setIsAmbientModalOpen(true);
        break;
      case 'audition_transition':
        setIsAuditionModalOpen(true);
        break;
      case 'midi_gear':
        setIsMidiModalOpen(true);
        break;
      case 'request_song':
        setIsRequestModalOpen(true);
        break;
      case 'wishlist':
        setIsWishlistModalOpen(true);
        break;
      case 'venues':
        if (onOpenVenueManager) onOpenVenueManager();
        break;
      case 'ai_expert':
        if (onOpenAiExpert) onOpenAiExpert();
        break;
      case 'subscription':
        if (onOpenSubscriptionModal) onOpenSubscriptionModal();
        break;
      case 'monthly_prizes':
        setIsMonthlyModalOpen(true);
        break;
      case 'promotions':
        if (onOpenPromotionsModal) onOpenPromotionsModal();
        break;
      case 'licensing':
        if (onOpenLicensingGuide) onOpenLicensingGuide();
        break;
    }
  };

  const handleClearToMinimal = () => {
    setActiveRackPreset('custom');
    const minimalModules: RackModuleId[] = ['karaoke'];
    const minimalModals: HostModalId[] = ['request_song'];
    setMountedRackModules(minimalModules);
    setActiveMountedModalIds(minimalModals);
    setActiveHostTab('karaoke');
    try {
      localStorage.setItem('crowdpilot_rack_preset', 'custom');
      localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(minimalModules));
      localStorage.setItem('crowdpilot_mounted_modals', JSON.stringify(minimalModals));
    } catch {}
  };

  const [headerDragOverIndex, setHeaderDragOverIndex] = useState<number | null>(null);
  const [headerDraggedIndex, setHeaderDraggedIndex] = useState<number | null>(null);

  const handleToggleDock = () => {
    setIsRackDocked((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('crowdpilot_rack_docked', String(next));
      } catch {}
      return next;
    });
  };

  const handleReorderRackModules = (newOrder: RackModuleId[]) => {
    setActiveRackPreset('custom');
    setMountedRackModules(newOrder);
    try {
      localStorage.setItem('crowdpilot_rack_preset', 'custom');
      localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(newOrder));
    } catch {}
  };

  const handleAddModuleToRack = (moduleId: RackModuleId, targetIndex?: number) => {
    setActiveRackPreset('custom');
    setMountedRackModules((prev) => {
      const next = prev.filter((id) => id !== moduleId);
      if (typeof targetIndex === 'number' && targetIndex >= 0 && targetIndex <= next.length) {
        next.splice(targetIndex, 0, moduleId);
      } else {
        next.push(moduleId);
      }
      try {
        localStorage.setItem('crowdpilot_rack_preset', 'custom');
        localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleRemoveModuleFromRack = (moduleId: RackModuleId) => {
    setActiveRackPreset('custom');
    setMountedRackModules((prev) => {
      const next = prev.filter((id) => id !== moduleId);
      const finalNext: RackModuleId[] = next.length > 0 ? next : ['karaoke'];
      try {
        localStorage.setItem('crowdpilot_rack_preset', 'custom');
        localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(finalNext));
      } catch {}
      if (activeHostTab === moduleId) {
        setActiveHostTab(finalNext[0] as any);
      }
      return finalNext;
    });
  };

  const handleMountAllModules = () => {
    setActiveRackPreset('custom');
    const all = RACK_MODULES.map((m) => m.id);
    setMountedRackModules(all);
    try {
      localStorage.setItem('crowdpilot_rack_preset', 'custom');
      localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(all));
    } catch {}
  };

  const handleClearRackModules = () => {
    setActiveRackPreset('custom');
    const minimal: RackModuleId[] = ['karaoke'];
    setMountedRackModules(minimal);
    setActiveHostTab('karaoke');
    try {
      localStorage.setItem('crowdpilot_rack_preset', 'custom');
      localStorage.setItem('crowdpilot_rack_modules', JSON.stringify(minimal));
    } catch {}
  };

  const handleDropOnHeaderTab = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    setHeaderDragOverIndex(null);
    setHeaderDraggedIndex(null);
    try {
      const dataStr = e.dataTransfer.getData('text/plain');
      if (!dataStr) return;
      const data = JSON.parse(dataStr);
      const { moduleId, source, fromIndex } = data;
      if (source === 'rack' && typeof fromIndex === 'number') {
        if (fromIndex === targetIndex) return;
        const next = [...mountedRackModules];
        const [removed] = next.splice(fromIndex, 1);
        next.splice(targetIndex, 0, removed);
        handleReorderRackModules(next);
      } else if (source === 'available') {
        handleAddModuleToRack(moduleId, targetIndex);
      }
    } catch (err) {
      console.error('Header tab drop error:', err);
    }
  };

  const handleDropOnHeaderContainer = (e: React.DragEvent) => {
    e.preventDefault();
    setHeaderDragOverIndex(null);
    setHeaderDraggedIndex(null);
    try {
      const dataStr = e.dataTransfer.getData('text/plain');
      if (!dataStr) return;
      const data = JSON.parse(dataStr);
      const { moduleId, source } = data;
      if (source === 'available') {
        handleAddModuleToRack(moduleId);
      }
    } catch (err) {
      console.error('Header container drop error:', err);
    }
  };

  useEffect(() => {
    const handleRackUpdated = () => {
      try {
        const savedPreset = localStorage.getItem('crowdpilot_rack_preset') as RackPresetId;
        if (savedPreset && ['karaoke', 'karaoke_gameshow', 'dj', 'dj_gameshow', 'gameshow', 'custom'].includes(savedPreset)) {
          setActiveRackPreset(savedPreset);
        }
        const savedModules = localStorage.getItem('crowdpilot_rack_modules');
        if (savedModules) {
          const parsed = JSON.parse(savedModules);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMountedRackModules(parsed);
          }
        }
      } catch {}
    };

    window.addEventListener('crowdpilot_rack_updated', handleRackUpdated);
    window.addEventListener('storage', handleRackUpdated);
    return () => {
      window.removeEventListener('crowdpilot_rack_updated', handleRackUpdated);
      window.removeEventListener('storage', handleRackUpdated);
    };
  }, []);

  useEffect(() => {
    if (initialTab) {
      const validTabs = [
        'overview', 'stream_deck', 'webcam', 'dj_mixer', 'wheel', 'balloons',
        'speed_trap', 'music_bingo', 'competition', 'monthly_prizes', 'karaoke',
        'streaming', 'trivia', 'polls', 'wishlist', 'custom_fx', 'media', 'players', 'migration'
      ];
      let target = initialTab;
      if (['library', 'vault', 'folders'].includes(target)) target = 'media';
      if (['fx', 'soundboard', 'sfx'].includes(target)) target = 'custom_fx';
      if (validTabs.includes(target)) {
        setActiveHostTab(target as any);
      }
    }
  }, [initialTab]);

  const handleUpdateWebcamConfig = (config: Partial<HostWebcamConfig>) => {
    if (onUpdateHostWebcamConfig) {
      onUpdateHostWebcamConfig(config);
    } else {
      socketClient.send({ type: 'UPDATE_HOST_WEBCAM', payload: config });
    }
  };

  // Streaming Playback Controller Hooks (YouTube & Spotify)
  const streamingPlayback = useStreamingPlayback(roomState.autopilotConfig?.fadeOutDurationSec || 4);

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

  const handleSaveLibrarySettings = (newSettings: LibrarySeparationSettings) => {
    setLibrarySettings(newSettings);
    try {
      localStorage.setItem('crowdpilot_library_separation', JSON.stringify(newSettings));
    } catch {}
  };

  // Start karaoke song with automatic fade out of auto-play filler
  const handleStartSongWithFade = (songId: string) => {
    const fadeSec = roomState.autopilotConfig?.fadeOutDurationSec || 4;
    if (autopilotAudioEngine.isPlaying()) {
      autopilotAudioEngine.fadeOut(fadeSec);
      setIsFillerActive(false);
    }
    if (intermissionTimerRef.current) {
      clearInterval(intermissionTimerRef.current);
      intermissionTimerRef.current = null;
      setIntermissionRemaining(null);
      setNextSingerNotice(null);
    }
    onUpdateSongStatus(songId, 'playing');
  };

  // Transition handler when singer finishes, triggering anti-dead-air filler & auto-cueing
  const handleUpdateSongStatusWithTransition = (songId: string, status: SongStatus) => {
    if (status === 'completed') {
      const finishedSong = roomState.songQueue.find((s) => s.id === songId);
      const prevSinger = finishedSong?.singerName || 'Our Singer';

      // 1. Play outro stinger (applause/fanfare) if enabled
      if (librarySettings.transitionRules.playOutroStinger) {
        const soundKey = librarySettings.transitionRules.outroStingerSound === 'cheer' ? 'cheer' : 'fanfare';
        soundEngine.play(soundKey);
      }

      // 2. Auto-play Ambient Filler music to prevent dead air
      if (librarySettings.transitionRules.autoPlayFillerOnSingerFinish) {
        const activePlaylist =
          librarySettings.ambientPlaylists.find((p) => p.id === librarySettings.activeAmbientPlaylistId) ||
          librarySettings.ambientPlaylists[0];
        const genreKey =
          activePlaylist?.genrePreset === 'club_energy' ||
          activePlaylist?.genrePreset === 'lofi' ||
          activePlaylist?.genrePreset === 'funk_groove'
            ? activePlaylist.genrePreset
            : 'lounge';
        autopilotAudioEngine.startBackgroundFiller(genreKey);
        setIsFillerActive(true);
      }

      // 3. Auto-cue next singer with audible name announcement
      if (librarySettings.transitionRules.autoCueNextSinger) {
        const nextPending = roomState.songQueue.find((s) => s.status === 'pending' && s.id !== songId);
        if (nextPending) {
          const bufferSec = Math.max(5, librarySettings.transitionRules.intermissionDurationSec || 20);
          setIntermissionRemaining(bufferSec);
          setNextSingerNotice({
            singer: nextPending.singerName,
            song: nextPending.songTitle,
            id: nextPending.id,
          });

          if (intermissionTimerRef.current) clearInterval(intermissionTimerRef.current);

          intermissionTimerRef.current = setInterval(() => {
            setIntermissionRemaining((prev) => {
              if (prev === null || prev <= 1) {
                clearInterval(intermissionTimerRef.current);
                intermissionTimerRef.current = null;

                const template =
                  librarySettings.transitionRules.singerAnnouncementTemplate ||
                  "Give it up for {previousSinger}! Coming to the stage next is {nextSinger} singing {songTitle}!";
                const announcementText = template
                  .replace(/\{previousSinger\}/gi, prevSinger)
                  .replace(/\{nextSinger\}/gi, nextPending.singerName)
                  .replace(/\{songTitle\}/gi, nextPending.songTitle);

                // Speech synthesis audible voice if enabled
                if (librarySettings.transitionRules.announceNextSinger && 'speechSynthesis' in window) {
                  try {
                    window.speechSynthesis.cancel();
                    const utterance = new SpeechSynthesisUtterance(announcementText);
                    utterance.rate = 1.05;
                    window.speechSynthesis.speak(utterance);
                  } catch {}
                }

                if (onTriggerVirtualHostCue) {
                  onTriggerVirtualHostCue('custom', announcementText);
                }

                onUpdateSongStatus(nextPending.id, 'calling_singer');
                setNextSingerNotice(null);
                return null;
              }
              return prev - 1;
            });
          }, 1000);
        }
      }
    }

    onUpdateSongStatus(songId, status);
  };

  // Real-time MIDI hardware controller action executor
  const handleExecuteMidiAction = (action: MidiControlAction, value: number) => {
    switch (action) {
      case 'deck_a_play_pause':
        if (roomState.currentSong) {
          onUpdateSongStatus(roomState.currentSong.id, roomState.currentSong.status === 'playing' ? 'paused' : 'playing');
        }
        break;
      case 'deck_b_play_pause':
        streamingPlayback.togglePlayPause();
        break;
      case 'mic_talkover_duck':
        if (onSetMicTalkover) {
          onSetMicTalkover(value > 0.5);
        }
        break;
      case 'next_singer_call': {
        const nextSong = roomState.songQueue.find((s) => s.status === 'pending');
        if (nextSong) {
          onUpdateSongStatus(nextSong.id, 'calling_singer');
        }
        break;
      }
      case 'spin_wheel':
        if (onSpinWheel) {
          onSpinWheel('host');
        }
        break;
      case 'start_trivia':
        onStartTriviaQuestion();
        break;
      case 'pad_1_airhorn':
        soundEngine.play('airhorn');
        break;
      case 'pad_2_scratch':
        soundEngine.play('vinyl_scratch');
        break;
      case 'pad_3_cheer':
        soundEngine.play('cheer');
        break;
      case 'pad_4_buzzer':
        soundEngine.play('buzzer');
        break;
      case 'pad_5_ding':
        soundEngine.play('ding');
        break;
      case 'pad_6_drumroll':
        soundEngine.play('drumroll');
        break;
      case 'pad_7_fanfare':
        soundEngine.play('fanfare');
        break;
      case 'pad_8_clock':
        soundEngine.play('applause');
        break;
      default:
        break;
    }
  };

  const { activeMode, currentSong, songQueue, triviaState, leaderboard, connectedClientsCount, roomCode, activeAnnouncement, customFxList, activePoll, songWishlist = [], karaokeCompetition, monthlyChampionship } =
    roomState;

  return (
    <div className="w-full space-y-6">
      {/* HOST MASTER DECK HEADER */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-fuchsia-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-fuchsia-600/30 shrink-0">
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

            {/* Quick Access Top Bar & Dropdown Menu */}
            <div className="flex items-center gap-2 relative">
              {/* Direct Dropdown Menu for Quick Page Jump */}
              <div className="flex items-center gap-1.5 bg-neutral-900 border border-neutral-700 rounded-2xl px-2.5 py-1.5 shadow-md">
                <span className="text-[10px] font-black uppercase text-amber-400">Page ▾</span>
                <select
                  value={activeHostTab}
                  onChange={(e) => {
                    const next = e.target.value as any;
                    setActiveHostTab(next);
                    if (next === 'music_bingo') onSetMode('music_bingo');
                    else if (next === 'karaoke') onSetMode('karaoke');
                    else if (next === 'speed_trap') onSetMode('speed_trap');
                    else if (next === 'balloons') onSetMode('balloons');
                    else if (next === 'trivia') onSetMode('trivia');
                    else if (next === 'competition') onSetMode('competition');
                  }}
                  className="bg-transparent text-white font-black text-xs focus:outline-none cursor-pointer"
                  title="Drop-down menu to quickly jump to any page"
                >
                  <option value="karaoke" className="bg-neutral-900 text-white">🎤 Karaoke (JustKaraoke)</option>
                  <option value="music_bingo" className="bg-neutral-900 text-white">🎰 Singer Bingo Jackpot</option>
                  <option value="dj_mixer" className="bg-neutral-900 text-white">🎚️ DJ Mixer &amp; Decks</option>
                  <option value="media" className="bg-neutral-900 text-white">📁 Media Vault &amp; Folders</option>
                  <option value="speed_trap" className="bg-neutral-900 text-white">⚡ Speed Trap Trivia</option>
                  <option value="balloons" className="bg-neutral-900 text-white">🎈 12 Balloons</option>
                  <option value="trivia" className="bg-neutral-900 text-white">🎯 Crowd Trivia Show</option>
                  <option value="wheel" className="bg-neutral-900 text-white">🎡 Fortune Prize Wheel</option>
                  <option value="competition" className="bg-neutral-900 text-white">🏆 Vocal Contest Showcase</option>
                  <option value="streaming" className="bg-neutral-900 text-white">📻 Streaming Hub</option>
                  <option value="custom_fx" className="bg-neutral-900 text-white">🥁 Sound FX Soundboard</option>
                  <option value="webcam" className="bg-neutral-900 text-white">📹 Host Cam &amp; OBS</option>
                  <option value="players" className="bg-neutral-900 text-white">👥 Audience Roster</option>
                </select>
              </div>

              {/* Simple Dropdown Menu Button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsAllPagesDropdownOpen((prev) => !prev)}
                  className={`py-2 px-3 rounded-2xl text-xs font-black flex items-center gap-1.5 transition cursor-pointer border shadow-md ${
                    isAllPagesDropdownOpen
                      ? 'bg-cyan-500 text-neutral-950 border-cyan-400 ring-2 ring-cyan-400/50'
                      : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border-neutral-700'
                  }`}
                  title="Expand to browse all available pages & decks"
                >
                  <FolderTree className="w-3.5 h-3.5 text-cyan-400" />
                  <span>All Pages ▾</span>
                </button>

                {/* EXPANDABLE SIMPLE DROPDOWN MENU */}
                {isAllPagesDropdownOpen && (
                  <div className="absolute left-0 top-full mt-2 w-80 sm:w-96 bg-neutral-950 border-2 border-neutral-700 rounded-3xl p-4 shadow-2xl z-50 animate-fadeIn space-y-4 max-h-[80vh] overflow-y-auto">
                    <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                      <span className="text-xs font-black uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                        <FolderTree className="w-3.5 h-3.5" />
                        <span>Console Pages &amp; Decks</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAllPagesDropdownOpen(false)}
                        className="text-neutral-500 hover:text-white text-xs p-1"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Section 1: Karaoke & Vocals */}
                    <div className="space-y-1">
                      <span className="text-[10px] uppercase font-bold text-neutral-500 tracking-wider block">
                        🎤 Karaoke &amp; Singing
                      </span>
                      {[
                        { id: 'karaoke', name: 'Song Queue & Rotation (Just Karaoke)', emoji: '🎤' },
                        { id: 'media', name: 'Media Vault (257k Library & 3 Upload Folders)', emoji: '📁' },
                        { id: 'streaming', name: 'Streaming Playlist Hub (YouTube/Spotify)', emoji: '📻' },
                        { id: 'wishlist', name: 'Singer Wishlist Hub', emoji: '💡' },
                        { id: 'migration', name: 'Singer CSV Migration', emoji: '🔄' },
                        { id: 'players', name: 'Audience & Singer Roster', emoji: '👥' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveHostTab(item.id as any);
                            setIsAllPagesDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                            activeHostTab === item.id
                              ? 'bg-fuchsia-600/30 text-fuchsia-200 border border-fuchsia-500/50'
                              : 'text-neutral-300 hover:bg-neutral-850 hover:text-white'
                          }`}
                        >
                          <span>{item.emoji}</span>
                          <span className="truncate">{item.name}</span>
                        </button>
                      ))}
                    </div>

                    {/* Section 2: Game Shows & Jackpot */}
                    <div className="space-y-1 border-t border-neutral-800/80 pt-2">
                      <span className="text-[10px] uppercase font-bold text-amber-400/90 tracking-wider block">
                        🏆 Game Shows &amp; Jackpot
                      </span>
                      {[
                        { id: 'music_bingo', name: 'Singer Bingo Jackpot (Monthly Card & Pool)', emoji: '🎰' },
                        { id: 'speed_trap', name: 'Speed Trap Timed Song Trivia', emoji: '⚡' },
                        { id: 'balloons', name: '12 Virtual Balloons Elimination', emoji: '🎈' },
                        { id: 'trivia', name: 'Crowd Trivia Board', emoji: '🎯' },
                        { id: 'wheel', name: 'Fortune Prize Wheel', emoji: '🎡' },
                        { id: 'competition', name: 'Vocal Championship Contest', emoji: '🏆' },
                        { id: 'polls', name: 'Audience Live Polls', emoji: '📊' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveHostTab(item.id as any);
                            onSetMode(item.id === 'music_bingo' ? 'music_bingo' : (item.id as any));
                            setIsAllPagesDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                            activeHostTab === item.id
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                              : 'text-neutral-300 hover:bg-neutral-850 hover:text-white'
                          }`}
                        >
                          <span>{item.emoji}</span>
                          <span className="truncate">{item.name}</span>
                        </button>
                      ))}
                    </div>

                    {/* Section 3: DJ & Audio Engineering */}
                    <div className="space-y-1 border-t border-neutral-800/80 pt-2">
                      <span className="text-[10px] uppercase font-bold text-cyan-400/90 tracking-wider block">
                        🎚️ DJ &amp; Audio Production
                      </span>
                      {[
                        { id: 'dj_mixer', name: 'DJ Dual-Deck Mixer & Crossfader', emoji: '🎚️' },
                        { id: 'custom_fx', name: 'Soundboard Pads & Drops', emoji: '🥁' },
                        { id: 'ambient_filler', name: 'Ambient Filler & Anti-Dead-Air', emoji: '📻' },
                        { id: 'webcam', name: 'Host Cam & OBS Virtual Monitor', emoji: '📹' },
                        { id: 'stream_deck', name: 'Hardware Stream Deck (15 Keys)', emoji: '⌨️' },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveHostTab(item.id as any);
                            setIsAllPagesDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer ${
                            activeHostTab === item.id
                              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                              : 'text-neutral-300 hover:bg-neutral-850 hover:text-white'
                          }`}
                        >
                          <span>{item.emoji}</span>
                          <span className="truncate">{item.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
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
        </div>

        {/* ROW OF QUICK-ACCESS TABS ACROSS THE TOP (Each tab opens its own full page) */}
        <div className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-1.5 flex items-center gap-1.5 overflow-x-auto shadow-md">
          {[
            { id: 'karaoke', label: 'Karaoke', emoji: '🎤' },
            { id: 'music_bingo', label: 'Singer Bingo Jackpot', emoji: '🎰' },
            { id: 'dj_mixer', label: 'DJ Mixer', emoji: '🎚️' },
            { id: 'media', label: 'Media Vault', emoji: '📁' },
            { id: 'speed_trap', label: 'Speed Trap', emoji: '⚡' },
            { id: 'balloons', label: '12 Balloons', emoji: '🎈' },
            { id: 'trivia', label: 'Trivia Show', emoji: '🎯' },
            { id: 'wheel', label: 'Fortune Wheel', emoji: '🎡' },
            { id: 'competition', label: 'Vocal Contest', emoji: '🏆' },
            { id: 'streaming', label: 'Streaming Hub', emoji: '📻' },
            { id: 'custom_fx', label: 'Sound FX', emoji: '🥁' },
            { id: 'webcam', label: 'Host Cam', emoji: '📹' },
            { id: 'players', label: 'Audience', emoji: '👥' },
          ].map((tab) => {
            const isActive = activeHostTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveHostTab(tab.id as any);
                  if (tab.id === 'music_bingo') onSetMode('music_bingo');
                  else if (tab.id === 'karaoke') onSetMode('karaoke');
                  else if (tab.id === 'speed_trap') onSetMode('speed_trap');
                  else if (tab.id === 'balloons') onSetMode('balloons');
                  else if (tab.id === 'trivia') onSetMode('trivia');
                  else if (tab.id === 'competition') onSetMode('competition');
                }}
                className={`py-2 px-3.5 rounded-xl text-xs font-black whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 text-white shadow-md shadow-fuchsia-950/50'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
              >
                <span>{tab.emoji}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

      {/* PERSISTENT FLOATING STREAMING MINI-CONTROLLER (Active across any tab when stream is playing) */}
      {streamingPlayback.state.activeTrack && activeHostTab !== 'streaming' && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-950 to-neutral-900 border border-cyan-500/50 shadow-2xl flex flex-wrap items-center justify-between gap-3 sticky top-3 z-30 animate-fadeIn">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-neutral-800 flex items-center justify-center shrink-0">
              {streamingPlayback.state.activeTrack.source === 'youtube' ? (
                <Youtube className="w-4 h-4 text-rose-500" />
              ) : (
                <Headphones className="w-4 h-4 text-emerald-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-white truncate max-w-xs">
                  {streamingPlayback.state.activeTrack.title}
                </span>
                <span className="text-[10px] font-mono text-cyan-400">
                  {Math.floor(streamingPlayback.state.playbackTimeSec / 60)}:{(streamingPlayback.state.playbackTimeSec % 60).toString().padStart(2, '0')} / {Math.floor(streamingPlayback.state.durationSec / 60)}:{(streamingPlayback.state.durationSec % 60).toString().padStart(2, '0')}
                </span>
                {streamingPlayback.state.isDucked && (
                  <span className="text-[10px] text-amber-400 bg-amber-500/20 px-1 rounded font-bold animate-pulse">
                    Mic Ducked (-80%)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-400 truncate">{streamingPlayback.state.activeTrack.artist}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={streamingPlayback.previousTrack}
              className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition cursor-pointer"
              title="Previous Track"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={streamingPlayback.togglePlayPause}
              className="p-2 rounded-lg bg-gradient-to-r from-rose-600 to-emerald-600 text-white shadow transition cursor-pointer"
              title={streamingPlayback.state.isPlaying ? 'Pause' : 'Play'}
            >
              {streamingPlayback.state.isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />}
            </button>
            <button
              onClick={streamingPlayback.nextTrack}
              className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 transition cursor-pointer"
              title="Next Track"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            {/* Quick 1s-8s Fade-Out Trigger */}
            <button
              onClick={() => streamingPlayback.triggerFadeOut(streamingPlayback.state.fadeOutDurationSec)}
              disabled={streamingPlayback.state.isFadingOut || !streamingPlayback.state.isPlaying}
              className={`py-1 px-2.5 rounded-lg text-xs font-bold border transition flex items-center gap-1 cursor-pointer ${
                streamingPlayback.state.isFadingOut
                  ? 'border-amber-500 bg-amber-500/20 text-amber-300 animate-pulse'
                  : 'border-neutral-700 bg-neutral-800 text-neutral-300 hover:text-amber-400'
              }`}
              title={`Trigger smooth ${streamingPlayback.state.fadeOutDurationSec}s fade-out`}
            >
              <Flame className="w-3 h-3 text-amber-400" />
              <span>{streamingPlayback.state.isFadingOut ? 'Fading...' : `Fade (${streamingPlayback.state.fadeOutDurationSec}s)`}</span>
            </button>

            <button
              onClick={() => setActiveHostTab('streaming')}
              className="py-1 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-400 text-xs font-bold border border-neutral-700 flex items-center gap-1 transition cursor-pointer"
            >
              <Radio className="w-3 h-3" /> Full Deck
            </button>
          </div>
        </div>
      )}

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

      {/* QUICK LAUNCH TOOLBAR, ADJUSTABLE VENUE CLOCK & RANDOM DICE ROLLER */}
      <QuickLaunchToolbar
        roomState={roomState}
        onStartTriviaQuestion={onStartTriviaQuestion}
        onStartWheelGame={() => onStartWheelGame && onStartWheelGame()}
        onSetMode={onSetMode}
        setActiveHostTab={setActiveHostTab}
      />

      {/* HOST BROADCAST ANNOUNCEMENTS & SPECIALS */}
      <HostMessagingBar
        activeAnnouncement={activeAnnouncement}
        onSetAnnouncement={onSetAnnouncement}
        onClearAnnouncement={onClearAnnouncement}
      />

      {/* ANTI-DEAD-AIR ACTIVE AMBIENT FILLER & INTERMISSION BANNER */}
      {(isFillerActive || intermissionRemaining !== null) && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-neutral-900 to-cyan-950/60 border border-emerald-500/40 shadow-xl flex flex-wrap items-center justify-between gap-3 animate-fadeIn">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Radio className="w-5 h-5 animate-spin-slow" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black text-white uppercase tracking-wider">
                  Anti-Dead-Air Active
                </span>
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-bold border border-emerald-500/30">
                  {librarySettings.ambientPlaylists.find((p) => p.id === librarySettings.activeAmbientPlaylistId)?.name || 'Ambient Filler Playing'}
                </span>
                {intermissionRemaining !== null && (
                  <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded font-bold border border-amber-500/30 animate-pulse">
                    Next Singer in {intermissionRemaining}s
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-300">
                {nextSingerNotice
                  ? `Intermission buffer active. Next up: "${nextSingerNotice.singer}" singing "${nextSingerNotice.song}".`
                  : 'Continuous ambient music streaming between singers to avoid venue silence.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {nextSingerNotice && intermissionRemaining !== null && (
              <button
                type="button"
                onClick={() => {
                  if (intermissionTimerRef.current) clearInterval(intermissionTimerRef.current);
                  intermissionTimerRef.current = null;
                  setIntermissionRemaining(null);
                  onUpdateSongStatus(nextSingerNotice.id, 'calling_singer');
                  setNextSingerNotice(null);
                }}
                className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-neutral-950 font-black text-xs uppercase transition cursor-pointer hover:scale-105"
              >
                Cue Singer Now &rarr;
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                autopilotAudioEngine.fadeOut(2);
                setIsFillerActive(false);
              }}
              className="py-1.5 px-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold transition cursor-pointer"
            >
              Mute Filler
            </button>
            <button
              type="button"
              onClick={() => setIsAmbientModalOpen(true)}
              className="py-1.5 px-3 rounded-xl bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-200 border border-cyan-500/40 text-xs font-bold transition cursor-pointer flex items-center gap-1"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Adjust Rules</span>
            </button>
            <button
              type="button"
              onClick={() => setIsAuditionModalOpen(true)}
              className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600/30 to-fuchsia-600/30 hover:from-indigo-600/50 hover:to-fuchsia-600/50 text-fuchsia-200 border border-fuchsia-500/40 text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
            >
              <Headphones className="w-3.5 h-3.5 text-fuchsia-300" />
              <span>Audition Crossfade</span>
            </button>
          </div>
        </div>
      )}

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
          {/* STREAM DECK MULTIMEDIA POWERHOUSE */}
          <StreamDeckPowerhouse
            roomState={roomState}
            currentUser={currentUser}
            onTriggerSound={(s) => soundEngine.play(s)}
            onTriggerCustomFx={onTriggerCustomFx}
            onSetMicTalkover={(active) => onSetMicTalkover && onSetMicTalkover(active)}
            onPlayPauseKaraoke={() => {
              if (currentSong) {
                onUpdateSongStatus(currentSong.id, currentSong.status === 'playing' ? 'paused' : 'playing');
              }
            }}
            onSkipSong={() => {
              if (currentSong) {
                onUpdateSongStatus(currentSong.id, 'completed');
              }
            }}
            onCallNextSinger={() => {
              const nextSong = songQueue.find((s) => s.status === 'pending');
              if (nextSong) {
                onUpdateSongStatus(nextSong.id, 'calling_singer');
              }
            }}
            onStartWheel={() => setActiveHostTab('wheel')}
            onSpinWheel={() => onSpinWheel && onSpinWheel('host')}
            onStartTrivia={() => onStartTriviaQuestion()}
            onStartBalloons={() => {
              onSetMode('balloons');
              setActiveHostTab('balloons');
            }}
            onStartSpeedTrap={() => {
              onSetMode('speed_trap');
              setActiveHostTab('speed_trap');
            }}
            onStartBingo={() => {
              onSetMode('music_bingo');
              setActiveHostTab('music_bingo');
            }}
            onSetAnnouncement={onSetAnnouncement}
            onTriggerVirtualHostCue={(cue) => onTriggerVirtualHostCue && onTriggerVirtualHostCue(cue as any)}
            onOpenMidiModal={() => setIsMidiModalOpen(true)}
            onOpenMigration={() => setActiveHostTab('migration')}
            onOpenVenueManager={onOpenVenueManager}
            onToggleWebcam={() => handleUpdateWebcamConfig({ enabled: !roomState.hostWebcamConfig?.enabled })}
            onOpenWebcamTab={() => setActiveHostTab('webcam')}
          />

          {/* DJ AUDIO MIXER CONSOLE (Karaoke vs Background Music, Sidechain Mic & Crossfader) */}
          <DjMixer
            currentKaraokeSong={currentSong}
            onTriggerCustomFx={onTriggerCustomFx}
            isAutopilotEnabled={roomState.autopilotConfig?.enabled}
            onSetMicTalkover={onSetMicTalkover}
            onOpenAmbientConfig={() => setIsAmbientModalOpen(true)}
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
                onUpdateStatus={(songId, status) => {
                  if (status === 'playing') {
                    handleStartSongWithFade(songId);
                  } else {
                    handleUpdateSongStatusWithTransition(songId, status);
                  }
                }}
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
                leaderboard={leaderboard}
                currentUserId={currentUser?.id}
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

          {/* Speed Trap Music Game Host Deck */}
          {roomState.speedTrapState && (
            <div className="space-y-3">
              {roomState.speedTrapState.status !== 'idle' ? (
                <SpeedTrapHost
                  speedTrapState={roomState.speedTrapState}
                  onStartRound={onStartSpeedTrapRound || (() => {})}
                  onStartQuestion={onStartSpeedTrapQuestion || (() => {})}
                  onRevealAnswer={onRevealSpeedTrapAnswer || (() => {})}
                  onNextQuestion={onNextSpeedTrapQuestion || (() => {})}
                  onAdvanceRound={onAdvanceSpeedTrapRound || (() => {})}
                  onResetGame={onResetSpeedTrapGame || (() => {})}
                  onAddSong={onAddSpeedTrapSong || (() => {})}
                />
              ) : (
                <div className="p-4 rounded-3xl bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">⚡</span>
                    <div>
                      <h4 className="text-sm font-bold text-white">Speed Trap Music Game</h4>
                      <p className="text-xs text-neutral-400">
                        Name That Song with Decaying Points (Starts at 5,000 pts, loses 500/sec). Final rounds add Release Year &amp; Origin Country!
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveHostTab('speed_trap')}
                    className="py-2 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-rose-500 to-yellow-400 text-neutral-950 font-black text-xs uppercase tracking-wider shadow-md hover:scale-105 transition cursor-pointer shrink-0"
                  >
                    Open Speed Trap Deck
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 12 Virtual Balloons Game Host Deck */}
          {roomState.balloonGameState && (
            <div className="space-y-3">
              {roomState.balloonGameState.status !== 'idle' ? (
                <BalloonGameHost
                  balloonGameState={roomState.balloonGameState}
                  roomState={roomState}
                  onSelectContestant={onSelectBalloonContestant || (() => {})}
                  onChooseBalloon={onChooseBalloon || (() => {})}
                  onOfferBarter={onOfferBalloonBarter || (() => {})}
                  onAcceptBarter={onAcceptBalloonBarter || (() => {})}
                  onKeepBalloon={onKeepBalloon || (() => {})}
                  onTradeBalloon={onTradeBalloon || (() => {})}
                  onRevealFinalBalloon={onRevealFinalBalloon || (() => {})}
                  onUpdatePrizes={onUpdateBalloonPrizes || (() => {})}
                  onResetGame={onResetBalloonGame || (() => {})}
                />
              ) : (
                <div className="p-4 rounded-3xl bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">🎈</span>
                    <div>
                      <h4 className="text-sm font-bold text-white">12 Virtual Balloons Game</h4>
                      <p className="text-xs text-neutral-400">
                        Barter with Venue Points (Max 3 Barters, 3 Keeps, 1 Trade). Secret prizes revealed only on host hover!
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveHostTab('balloons')}
                    className="py-2 px-4 rounded-xl bg-gradient-to-r from-red-500 via-pink-500 to-amber-500 text-white font-bold text-xs uppercase tracking-wider shadow-md hover:scale-105 transition cursor-pointer shrink-0"
                  >
                    Open Balloon Deck
                  </button>
                </div>
              )}
            </div>
          )}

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
      ) : activeHostTab === 'speed_trap' && roomState.speedTrapState ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <SpeedTrapHost
            speedTrapState={roomState.speedTrapState}
            onStartRound={onStartSpeedTrapRound || (() => {})}
            onStartQuestion={onStartSpeedTrapQuestion || (() => {})}
            onRevealAnswer={onRevealSpeedTrapAnswer || (() => {})}
            onNextQuestion={onNextSpeedTrapQuestion || (() => {})}
            onAdvanceRound={onAdvanceSpeedTrapRound || (() => {})}
            onResetGame={onResetSpeedTrapGame || (() => {})}
            onAddSong={onAddSpeedTrapSong || (() => {})}
          />
        </div>
      ) : activeHostTab === 'balloons' && roomState.balloonGameState ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <BalloonGameHost
            balloonGameState={roomState.balloonGameState}
            roomState={roomState}
            onSelectContestant={onSelectBalloonContestant || (() => {})}
            onChooseBalloon={onChooseBalloon || (() => {})}
            onOfferBarter={onOfferBalloonBarter || (() => {})}
            onAcceptBarter={onAcceptBalloonBarter || (() => {})}
            onKeepBalloon={onKeepBalloon || (() => {})}
            onTradeBalloon={onTradeBalloon || (() => {})}
            onRevealFinalBalloon={onRevealFinalBalloon || (() => {})}
            onUpdatePrizes={onUpdateBalloonPrizes || (() => {})}
            onResetGame={onResetBalloonGame || (() => {})}
          />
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
            onOpenAmbientConfig={() => setIsAmbientModalOpen(true)}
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
        <JustKaraokeOperationsScreen
          roomState={roomState}
          currentUser={currentUser}
          onUpdateSongStatus={onUpdateSongStatus}
          onRemoveSong={onRemoveSong}
          onUpvoteSong={onUpvoteSong}
          onSubmitSong={(song) => {
            onSubmitSong({
              songTitle: song.songTitle,
              artist: song.artist || 'Artist',
              genre: song.genre || 'Pop',
              era: song.era || '2000s',
              singerName: song.singerName,
              keyShift: song.keyShift || 0,
              notes: song.notes,
            });
          }}
          onSetMicTalkover={onSetMicTalkover}
          onSetMode={onSetMode}
          onSwitchTab={(tab) => {
            setActiveHostTab(tab as any);
            if (tab === 'music_bingo') onSetMode('music_bingo');
            else if (tab === 'speed_trap') onSetMode('speed_trap');
            else if (tab === 'balloons') onSetMode('balloons');
            else if (tab === 'trivia') onSetMode('trivia');
            else if (tab === 'competition') onSetMode('competition');
          }}
          activeHostPreset={activeRackPreset}
          onSelectRackPreset={handleSelectRackPreset}
        />
      ) : activeHostTab === 'streaming' ? (
        <StreamingPlaylistHub
          playback={streamingPlayback}
          roomState={roomState}
          onQueueSong={onSubmitSong}
          onUpdateSongStatus={onUpdateSongStatus}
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
      ) : activeHostTab === 'migration' ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <SingerMigrationHub
            existingProfiles={roomState.singerProfiles}
            onSaveProfiles={(profiles) => {
              if (onSaveSingerProfiles) {
                onSaveSingerProfiles(profiles);
              } else {
                fetch('/api/singers/migrate', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ records: Object.values(profiles).flatMap(p => p.performances.map(perf => ({
                    singerName: p.username,
                    songTitle: perf.songTitle,
                    artist: perf.artist,
                    keyShift: perf.keyShift,
                    location: perf.location || p.location,
                    date: perf.performedAt,
                  })))}),
                }).catch(console.error);
              }
            }}
            onQueueHistoricalSong={(song) => onSubmitSong({ ...song, genre: 'Karaoke' })}
            onOpenAiGuide={onOpenAiExpert}
            activeVenueName={roomState.activeVenue?.name || 'Main Stage Lounge'}
          />
        </div>
      ) : activeHostTab === 'stream_deck' ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <StreamDeckPowerhouse
            roomState={roomState}
            currentUser={currentUser}
            onTriggerSound={(s) => soundEngine.play(s)}
            onTriggerCustomFx={onTriggerCustomFx}
            onSetMicTalkover={(active) => onSetMicTalkover && onSetMicTalkover(active)}
            onPlayPauseKaraoke={() => {
              if (currentSong) {
                onUpdateSongStatus(currentSong.id, currentSong.status === 'playing' ? 'paused' : 'playing');
              }
            }}
            onSkipSong={() => {
              if (currentSong) {
                onUpdateSongStatus(currentSong.id, 'completed');
              }
            }}
            onCallNextSinger={() => {
              const nextSong = songQueue.find((s) => s.status === 'pending');
              if (nextSong) {
                onUpdateSongStatus(nextSong.id, 'calling_singer');
              }
            }}
            onStartWheel={() => setActiveHostTab('wheel')}
            onSpinWheel={() => onSpinWheel && onSpinWheel('host')}
            onStartTrivia={() => onStartTriviaQuestion()}
            onStartBalloons={() => {
              onSetMode('balloons');
              setActiveHostTab('balloons');
            }}
            onStartSpeedTrap={() => {
              onSetMode('speed_trap');
              setActiveHostTab('speed_trap');
            }}
            onStartBingo={() => {
              onSetMode('music_bingo');
              setActiveHostTab('music_bingo');
            }}
            onSetAnnouncement={onSetAnnouncement}
            onTriggerVirtualHostCue={(cue) => onTriggerVirtualHostCue && onTriggerVirtualHostCue(cue as any)}
            onOpenMidiModal={() => setIsMidiModalOpen(true)}
            onOpenMigration={() => setActiveHostTab('migration')}
            onOpenVenueManager={onOpenVenueManager}
            onToggleWebcam={() => handleUpdateWebcamConfig({ enabled: !roomState.hostWebcamConfig?.enabled })}
            onOpenWebcamTab={() => setActiveHostTab('webcam')}
          />
        </div>
      ) : activeHostTab === 'webcam' ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <HostWebcamMonitor
            webcamConfig={roomState.hostWebcamConfig}
            onUpdateConfig={handleUpdateWebcamConfig}
            isHost={true}
          />
        </div>
      ) : activeHostTab === 'media' ? (
        <MediaDatabaseManager onQueueTrack={onSubmitSong} />
      ) : activeHostTab === 'ambient_filler' ? (
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="p-6 rounded-3xl bg-neutral-900 border border-cyan-500/30 shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-600/30">
                  <Radio className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-white font-display">
                      Ambient Filler &amp; 257k Library Separation
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Anti-Dead-Air Active
                    </span>
                  </div>
                  <p className="text-xs text-neutral-400">
                    Zero-API instant retrieval, master folder separation, continuous ambient playlists &amp; automated singer transitions.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAmbientModalOpen(true)}
                className="py-2.5 px-5 rounded-2xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-cyan-600/30 flex items-center gap-2 cursor-pointer transition active:scale-95"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Open Full Configuration Deck &rarr;</span>
              </button>
            </div>

            {/* 3 Quick Highlight Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Card 1: Library Isolation */}
              <div className="p-4 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>📁</span> Master Folders
                  </span>
                  <span className="text-[10px] font-mono text-cyan-400 font-bold bg-cyan-950 px-2 py-0.5 rounded">
                    Isolated
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400">
                  Karaoke Deck locked to <strong className="text-neutral-200">257,840</strong> files in Karaoke folder. DJ Deck locked to <strong className="text-neutral-200">68,450</strong> MP3 files.
                </p>
                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400">
                  <span>Local Index:</span>
                  <span className="text-emerald-400 font-mono font-bold">&lt;1.8ms Instant</span>
                </div>
              </div>

              {/* Card 2: Active Playlist */}
              <div className="p-4 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>🎶</span> Active Filler
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                    isFillerActive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-neutral-800 text-neutral-400'
                  }`}>
                    {isFillerActive ? 'STREAMING NOW' : 'STANDBY'}
                  </span>
                </div>
                <p className="text-[11px] text-neutral-300 font-medium">
                  {librarySettings.ambientPlaylists.find(p => p.id === librarySettings.activeAmbientPlaylistId)?.name || 'Smooth Cocktail Lounge'}
                </p>
                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px]">
                  <span className="text-neutral-500">Crossfade:</span>
                  <span className="text-amber-400 font-mono font-bold">{librarySettings.transitionRules.crossfadeDurationSec}s</span>
                </div>
              </div>

              {/* Card 3: Transition Rules */}
              <div className="p-4 rounded-2xl bg-neutral-950/80 border border-neutral-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>⚡</span> Singer Finish Rules
                  </span>
                  <span className="text-[10px] font-mono text-fuchsia-400 font-bold bg-fuchsia-950 px-2 py-0.5 rounded">
                    Auto-Cue
                  </span>
                </div>
                <p className="text-[11px] text-neutral-400">
                  Cheer outro &rarr; Ambient filler start &rarr; {librarySettings.transitionRules.intermissionDurationSec}s countdown &rarr; Audible singer announcement.
                </p>
                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between text-[11px]">
                  <span className="text-neutral-500">Audible Voice:</span>
                  <span className="text-cyan-400 font-mono font-bold">TTS Enabled</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : activeHostTab === 'music_bingo' ? (
        <div className="w-full">
          <SingerBingoJackpotHost
            state={roomState.singerBingoJackpotState || roomState.singoBingoState}
            songQueue={songQueue}
            onUpdateState={(nextState) => {
              socketClient.send({
                type: 'UPDATE_SINGER_BINGO_JACKPOT',
                payload: nextState,
              });
            }}
            onAnnounceJackpotWinner={(winnerName, songTitle, amount) => {
              socketClient.send({
                type: 'ANNOUNCE_SINGER_BINGO_JACKPOT_WINNER',
                payload: { winnerName, songTitle, amount },
              });
            }}
          />
        </div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-6">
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

      {/* Hardware MIDI Controller Configuration Modal */}
      <MidiControllerModal
        isOpen={isMidiModalOpen}
        onClose={() => setIsMidiModalOpen(false)}
        onExecuteMidiAction={handleExecuteMidiAction}
      />

      {/* Ambient Filler & 257k Library Separation Modal */}
      <AmbientFillerConfigModal
        isOpen={isAmbientModalOpen}
        onClose={() => setIsAmbientModalOpen(false)}
        settings={librarySettings}
        onSaveSettings={handleSaveLibrarySettings}
        onTriggerVirtualHostCue={onTriggerVirtualHostCue}
        onOpenAuditionModal={() => setIsAuditionModalOpen(true)}
      />

      {/* Interactive Transition Audition Modal (Private Preview & Stage Rehearsal) */}
      <TransitionAuditionModal
        isOpen={isAuditionModalOpen}
        onClose={() => setIsAuditionModalOpen(false)}
        currentSong={currentSong}
        nextSong={songQueue.find((s) => s.status === 'pending') || null}
        transitionRules={librarySettings.transitionRules}
        onApplyRulesToLive={handleApplyAuditionRules}
      />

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
