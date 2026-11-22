import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef, useCallback } from 'react';
import { SongRequest, SongStatus } from '../types';
import { autopilotAudioEngine } from '../utils/audio';
import {
  Play,
  Pause,
  Square,
  SkipForward,
  CheckCircle2,
  Volume2,
  VolumeX,
  Minimize2,
  Maximize2,
  ExternalLink,
  AlertTriangle,
  Youtube,
  Disc3,
  ListMusic,
  Upload,
} from 'lucide-react';

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          width?: string | number;
          height?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
            onError?: (event: { data: number; target: YTPlayerInstance }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState: {
        UNSTARTED: number;
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise<void>((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') {
        try {
          previousReady();
        } catch {}
      }
      resolve();
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    }

    // Safety poll in case the script already fired before callback attached
    const checkInterval = window.setInterval(() => {
      if (window.YT && window.YT.Player) {
        window.clearInterval(checkInterval);
        resolve();
      }
    }, 200);
  });

  return ytApiPromise;
}

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export function resolveSongYouTubeId(song: SongRequest | null): string | null {
  if (!song) return null;
  if (song.youtubeId && YT_ID_RE.test(song.youtubeId)) {
    return song.youtubeId;
  }
  const candidate = song.streamUrl || song.notes || '';
  const match = candidate.match(
    /(?:youtube\.com\/(?:watch\?.*?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match && YT_ID_RE.test(match[1]) ? match[1] : null;
}

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export interface MasterPlaybackDeckHandle {
  togglePlayPause: () => void;
  stopPlayback: () => void;
  finishAndNext: () => void;
  skipToNext: () => void;
}

interface MasterPlaybackDeckProps {
  currentSong: SongRequest | null;
  songQueue: SongRequest[];
  onUpdateSongStatus: (songId: string, status: SongStatus) => void;
  onLoadToDeck: (payload: { songId?: string; autoplay?: boolean }) => void;
  onOpenStreamingTab: () => void;
}

export const MasterPlaybackDeck = forwardRef<MasterPlaybackDeckHandle, MasterPlaybackDeckProps>(
  ({ currentSong, songQueue, onUpdateSongStatus, onLoadToDeck, onOpenStreamingTab }, ref) => {
    const [isCompact, setIsCompact] = useState(false);
    const [isPlayingLocal, setIsPlayingLocal] = useState(false);
    const [currentTimeSec, setCurrentTimeSec] = useState(0);
    const [durationSec, setDurationSec] = useState(0);
    const [volume, setVolumeState] = useState(85);
    const [isMuted, setIsMuted] = useState(false);
    const [embedError, setEmbedError] = useState<string | null>(null);
    const [hasEnded, setHasEnded] = useState(false);

    const ytMountRef = useRef<HTMLDivElement | null>(null);
    const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
    const ytReadyRef = useRef(false);
    const loadedVideoIdRef = useRef<string | null>(null);
    const userRequestedPlayRef = useRef(false);
    const currentSongRef = useRef<SongRequest | null>(currentSong);
    currentSongRef.current = currentSong;

    const activeYouTubeId = resolveSongYouTubeId(currentSong);
    const nextQueuedSong = songQueue.find((s) => s.status !== 'completed' && s.status !== 'skipped') || null;
    const isPlaying = activeYouTubeId ? isPlayingLocal : currentSong?.status === 'playing';

    // Sync local duration default when song changes — never auto-play on song switch unless explicitly clicked
    useEffect(() => {
      setEmbedError(null);
      setHasEnded(false);
      setCurrentTimeSec(0);
      setDurationSec(currentSong?.durationSec || 210);
      if (!activeYouTubeId) {
        setIsPlayingLocal(currentSong?.status === 'playing');
      }
    }, [currentSong?.id, activeYouTubeId]);

    // Initialize or update YouTube IFrame Player (always starts cued/stopped unless user clicked Play)
    useEffect(() => {
      let cancelled = false;

      if (!activeYouTubeId) {
        userRequestedPlayRef.current = false;
        setIsPlayingLocal(false);
        if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            ytPlayerRef.current.stopVideo();
          } catch {}
        }
        loadedVideoIdRef.current = null;
        return;
      }

      const shouldAutoplayNow = userRequestedPlayRef.current && currentSong?.status === 'playing';

      loadYouTubeIframeApi().then(() => {
        if (cancelled || !ytMountRef.current || !window.YT?.Player) return;

        // If player already exists and is ready, reuse it without tearing down the iframe
        if (ytPlayerRef.current && ytReadyRef.current) {
          if (loadedVideoIdRef.current !== activeYouTubeId) {
            loadedVideoIdRef.current = activeYouTubeId;
            setEmbedError(null);
            setHasEnded(false);
            try {
              if (shouldAutoplayNow) {
                ytPlayerRef.current.loadVideoById(activeYouTubeId);
              } else {
                ytPlayerRef.current.cueVideoById(activeYouTubeId);
                setIsPlayingLocal(false);
              }
            } catch {}
          }
          return;
        }

        // First-time YT.Player creation — always autoplay: 0 unless user explicitly requested Play
        if (!ytPlayerRef.current) {
          const targetEl = document.createElement('div');
          targetEl.style.width = '100%';
          targetEl.style.height = '100%';
          ytMountRef.current.innerHTML = '';
          ytMountRef.current.appendChild(targetEl);

          loadedVideoIdRef.current = activeYouTubeId;

          ytPlayerRef.current = new window.YT.Player(targetEl, {
            width: '100%',
            height: '100%',
            videoId: activeYouTubeId,
            playerVars: {
              autoplay: 0,
              controls: 1,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              enablejsapi: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (ev) => {
                ytReadyRef.current = true;
                try {
                  ev.target.setVolume(volume);
                  if (isMuted) ev.target.mute();
                  else ev.target.unMute();
                  const d = ev.target.getDuration();
                  if (Number.isFinite(d) && d > 0) setDurationSec(Math.floor(d));
                  if (userRequestedPlayRef.current && currentSongRef.current?.status === 'playing') {
                    ev.target.playVideo();
                  } else {
                    ev.target.pauseVideo();
                    setIsPlayingLocal(false);
                  }
                } catch {}
              },
              onStateChange: (ev) => {
                const YTState = window.YT?.PlayerState;
                if (!YTState) return;
                if (ev.data === YTState.PLAYING) {
                  userRequestedPlayRef.current = true;
                  setIsPlayingLocal(true);
                  setHasEnded(false);
                  setEmbedError(null);
                  const d = ev.target.getDuration();
                  if (Number.isFinite(d) && d > 0) setDurationSec(Math.floor(d));
                  const song = currentSongRef.current;
                  if (song && song.status !== 'playing') {
                    onUpdateSongStatus(song.id, 'playing');
                  }
                } else if (ev.data === YTState.PAUSED) {
                  userRequestedPlayRef.current = false;
                  setIsPlayingLocal(false);
                  const song = currentSongRef.current;
                  if (song && song.status === 'playing') {
                    onUpdateSongStatus(song.id, 'paused');
                  }
                } else if (ev.data === YTState.ENDED) {
                  userRequestedPlayRef.current = false;
                  setIsPlayingLocal(false);
                  setHasEnded(true);
                }
              },
              onError: (ev) => {
                setIsPlayingLocal(false);
                if (ev.data === 101 || ev.data === 150) {
                  setEmbedError(
                    'This YouTube video has embedding disabled by its owner. Open it on YouTube or skip to the next track.'
                  );
                } else if (ev.data === 100) {
                  setEmbedError('This YouTube video was removed or marked private.');
                } else {
                  setEmbedError(`YouTube playback error (code ${ev.data}). Try opening on YouTube or skipping.`);
                }
              },
            },
          });
        }
      });

      return () => {
        cancelled = true;
      };
    }, [activeYouTubeId]);

    // Sync server status -> YouTube player (never auto-starts unless user clicked Play)
    useEffect(() => {
      if (!activeYouTubeId || !ytPlayerRef.current || !ytReadyRef.current) return;
      if (loadedVideoIdRef.current !== activeYouTubeId) return;
      try {
        const playerState = ytPlayerRef.current.getPlayerState();
        const YTState = window.YT?.PlayerState;
        if (!YTState) return;
        if (
          currentSong?.status === 'playing' &&
          userRequestedPlayRef.current &&
          playerState !== YTState.PLAYING &&
          playerState !== YTState.BUFFERING
        ) {
          ytPlayerRef.current.playVideo();
        } else if (currentSong?.status !== 'playing' && (playerState === YTState.PLAYING || playerState === YTState.BUFFERING)) {
          ytPlayerRef.current.pauseVideo();
          setIsPlayingLocal(false);
        }
      } catch {}
    }, [currentSong?.status, activeYouTubeId]);

    const fadeTimerRef = useRef<number | null>(null);
    const volumeRef = useRef<number>(volume);
    volumeRef.current = volume;
    const isMutedRef = useRef<boolean>(isMuted);
    isMutedRef.current = isMuted;

    const clearActiveFade = useCallback(() => {
      if (fadeTimerRef.current !== null) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    }, []);

    // Cleanup YT.Player and any active fade timer only on true unmount
    useEffect(() => {
      return () => {
        clearActiveFade();
        if (ytPlayerRef.current) {
          try {
            ytPlayerRef.current.destroy();
          } catch {}
          ytPlayerRef.current = null;
          ytReadyRef.current = false;
        }
      };
    }, [clearActiveFade]);

    // Smooth Karaoke <-> DJ Emergency Auto-Fade bridge
    useEffect(() => {
      const handleKaraokeFadeOut = (ev: Event) => {
        const custom = ev as CustomEvent<{ durationMs?: number }>;
        const durationMs = Math.max(500, Math.min(10000, Number(custom.detail?.durationMs) || 3500));
        const song = currentSongRef.current;

        clearActiveFade();

        // Also duck/fade any ambient autopilot engine if active
        if (autopilotAudioEngine.isPlaying()) {
          try {
            autopilotAudioEngine.stopBackgroundFiller();
          } catch {}
        }

        if (!song) return;

        if (ytPlayerRef.current && ytReadyRef.current && loadedVideoIdRef.current) {
          const startVol = isMutedRef.current ? 0 : volumeRef.current;
          const stepMs = 75;
          const totalSteps = Math.max(1, Math.round(durationMs / stepMs));
          let step = 0;

          fadeTimerRef.current = window.setInterval(() => {
            step += 1;
            const progress = Math.min(1, step / totalSteps);
            // Smooth equal-power ease-out curve
            const nextVol = Math.max(0, Math.round(startVol * Math.cos((progress * Math.PI) / 2)));
            try {
              ytPlayerRef.current?.setVolume(nextVol);
            } catch {}

            if (progress >= 1) {
              clearActiveFade();
              userRequestedPlayRef.current = false;
              setIsPlayingLocal(false);
              try {
                ytPlayerRef.current?.pauseVideo();
                // Restore configured player volume while paused so next resume/fade-in starts clean
                ytPlayerRef.current?.setVolume(volumeRef.current);
              } catch {}
              const latestSong = currentSongRef.current;
              if (latestSong && latestSong.status === 'playing') {
                onUpdateSongStatus(latestSong.id, 'paused');
              }
            }
          }, stepMs);
        } else {
          userRequestedPlayRef.current = false;
          setIsPlayingLocal(false);
          if (song.status === 'playing') {
            onUpdateSongStatus(song.id, 'paused');
          }
        }
      };

      const handleKaraokeFadeIn = (ev: Event) => {
        const custom = ev as CustomEvent<{ durationMs?: number }>;
        const durationMs = Math.max(500, Math.min(10000, Number(custom.detail?.durationMs) || 3500));
        const song = currentSongRef.current;
        if (!song) return;

        clearActiveFade();
        userRequestedPlayRef.current = true;

        if (ytPlayerRef.current && ytReadyRef.current && loadedVideoIdRef.current) {
          const targetVol = isMutedRef.current ? 0 : volumeRef.current;
          try {
            ytPlayerRef.current.unMute();
            ytPlayerRef.current.setVolume(0);
            ytPlayerRef.current.playVideo();
            setIsPlayingLocal(true);
            setHasEnded(false);
          } catch {}
          onUpdateSongStatus(song.id, 'playing');

          const stepMs = 75;
          const totalSteps = Math.max(1, Math.round(durationMs / stepMs));
          let step = 0;

          fadeTimerRef.current = window.setInterval(() => {
            step += 1;
            const progress = Math.min(1, step / totalSteps);
            const nextVol = Math.min(100, Math.round(targetVol * Math.sin((progress * Math.PI) / 2)));
            try {
              ytPlayerRef.current?.setVolume(nextVol);
            } catch {}
            if (progress >= 1) {
              clearActiveFade();
              try {
                ytPlayerRef.current?.setVolume(targetVol);
              } catch {}
            }
          }, stepMs);
        } else {
          setIsPlayingLocal(true);
          onUpdateSongStatus(song.id, 'playing');
        }
      };

      window.addEventListener('crowdpilot:karaoke-fade-out', handleKaraokeFadeOut);
      window.addEventListener('crowdpilot:karaoke-fade-in', handleKaraokeFadeIn);
      return () => {
        window.removeEventListener('crowdpilot:karaoke-fade-out', handleKaraokeFadeOut);
        window.removeEventListener('crowdpilot:karaoke-fade-in', handleKaraokeFadeIn);
      };
    }, [clearActiveFade, onUpdateSongStatus]);

    // Real-time progress polling (YouTube API or local fallback clock)
    useEffect(() => {
      if (!currentSong) return;

      const interval = window.setInterval(() => {
        if (activeYouTubeId && ytPlayerRef.current && ytReadyRef.current) {
          try {
            const t = ytPlayerRef.current.getCurrentTime();
            const d = ytPlayerRef.current.getDuration();
            if (Number.isFinite(t) && t >= 0) setCurrentTimeSec(Math.floor(t));
            if (Number.isFinite(d) && d > 0) setDurationSec(Math.floor(d));
          } catch {}
        } else if (currentSong.status === 'playing') {
          setCurrentTimeSec((prev) => {
            const cap = durationSec || 210;
            return prev < cap ? prev + 1 : cap;
          });
        }
      }, activeYouTubeId ? 500 : 1000);

      return () => window.clearInterval(interval);
    }, [currentSong?.id, currentSong?.status, activeYouTubeId, durationSec]);

    const handleStopPlayback = useCallback(() => {
      userRequestedPlayRef.current = false;
      setIsPlayingLocal(false);
      setCurrentTimeSec(0);
      setHasEnded(false);

      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.stopVideo();
        } catch {}
      }

      if (autopilotAudioEngine.isPlaying()) {
        try {
          autopilotAudioEngine.stopBackgroundFiller();
        } catch {}
      }

      if (currentSong && currentSong.status === 'playing') {
        onUpdateSongStatus(currentSong.id, 'paused');
      }
    }, [currentSong, onUpdateSongStatus]);

    const handleTogglePlayPause = useCallback(() => {
      if (!currentSong) {
        if (nextQueuedSong) {
          userRequestedPlayRef.current = true;
          onLoadToDeck({ songId: nextQueuedSong.id, autoplay: true });
        }
        return;
      }

      const nextPlaying = !(activeYouTubeId ? isPlayingLocal : currentSong.status === 'playing');
      userRequestedPlayRef.current = nextPlaying;

      if (nextPlaying && autopilotAudioEngine.isPlaying()) {
        try {
          autopilotAudioEngine.stopBackgroundFiller();
        } catch {}
      }

      if (activeYouTubeId && ytPlayerRef.current && ytReadyRef.current) {
        try {
          if (nextPlaying) {
            ytPlayerRef.current.playVideo();
            setIsPlayingLocal(true);
            setHasEnded(false);
          } else {
            ytPlayerRef.current.pauseVideo();
            setIsPlayingLocal(false);
          }
        } catch {}
      }

      onUpdateSongStatus(currentSong.id, nextPlaying ? 'playing' : 'paused');
    }, [currentSong, nextQueuedSong, activeYouTubeId, isPlayingLocal, onLoadToDeck, onUpdateSongStatus]);

    const handleFinishAndNext = useCallback(() => {
      userRequestedPlayRef.current = false;
      if (currentSong) {
        if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            ytPlayerRef.current.stopVideo();
          } catch {}
        }
        setIsPlayingLocal(false);
        setCurrentTimeSec(0);
        onUpdateSongStatus(currentSong.id, 'completed');
      }
      if (nextQueuedSong) {
        onLoadToDeck({ songId: nextQueuedSong.id, autoplay: false });
      }
    }, [currentSong, nextQueuedSong, onUpdateSongStatus, onLoadToDeck]);

    const handleSkipToNext = useCallback(() => {
      userRequestedPlayRef.current = false;
      if (currentSong) {
        if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            ytPlayerRef.current.stopVideo();
          } catch {}
        }
        setIsPlayingLocal(false);
        setCurrentTimeSec(0);
        onUpdateSongStatus(currentSong.id, 'skipped');
      }
      if (nextQueuedSong) {
        onLoadToDeck({ songId: nextQueuedSong.id, autoplay: false });
      }
    }, [currentSong, nextQueuedSong, onUpdateSongStatus, onLoadToDeck]);

    useImperativeHandle(
      ref,
      () => ({
        togglePlayPause: handleTogglePlayPause,
        stopPlayback: handleStopPlayback,
        finishAndNext: handleFinishAndNext,
        skipToNext: handleSkipToNext,
      }),
      [handleTogglePlayPause, handleStopPlayback, handleFinishAndNext, handleSkipToNext]
    );

    const handleSeek = (seconds: number) => {
      setCurrentTimeSec(seconds);
      if (activeYouTubeId && ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.seekTo(seconds, true);
        } catch {}
      }
    };

    const handleVolumeChange = (nextVol: number) => {
      setVolumeState(nextVol);
      const mutedNow = nextVol === 0;
      setIsMuted(mutedNow);
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.setVolume(nextVol);
          if (mutedNow) ytPlayerRef.current.mute();
          else ytPlayerRef.current.unMute();
        } catch {}
      }
    };

    const handleToggleMute = () => {
      const nextMuted = !isMuted;
      setIsMuted(nextMuted);
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          if (nextMuted) ytPlayerRef.current.mute();
          else {
            ytPlayerRef.current.unMute();
            ytPlayerRef.current.setVolume(volume || 85);
          }
        } catch {}
      }
    };

    const sourceLabel = activeYouTubeId
      ? 'YouTube'
      : currentSong?.source === 'spotify'
      ? 'Spotify'
      : currentSong?.source === 'gdrive'
      ? 'Google Drive'
      : 'Local Vault';

    const statusLabel = !currentSong
      ? 'Deck Idle'
      : hasEnded
      ? 'Track Finished'
      : isPlaying
      ? 'Now Playing'
      : currentSong.status === 'calling_singer'
      ? 'Calling Singer'
      : 'Cued · Ready';

    const statusDotClass = !currentSong
      ? 'bg-neutral-500'
      : hasEnded
      ? 'bg-cyan-400'
      : isPlaying
      ? 'bg-emerald-400'
      : 'bg-amber-400';

    return (
      <section
        aria-label="Master Playback Deck"
        className="w-full bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden"
      >
        {/* Persistent layout container — never unmounts the YT player mount node */}
        <div
          className={
            isCompact
              ? 'px-4 py-2.5 flex flex-wrap items-center justify-between gap-3'
              : 'p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center'
          }
        >
          {/* LEFT: Video Viewport (always mounted in DOM) */}
          <div
            className={
              isCompact
                ? 'flex items-center gap-3 min-w-0 flex-1'
                : 'lg:col-span-5 w-full'
            }
          >
            <div
              className={`relative bg-black border border-neutral-800 overflow-hidden shrink-0 ${
                isCompact ? 'w-28 aspect-video rounded-lg' : 'w-full aspect-video rounded-xl'
              }`}
            >
              {/* YouTube IFrame API Host — stays mounted whenever a YouTube track is active */}
              <div
                ref={ytMountRef}
                className={`w-full h-full ${activeYouTubeId ? 'block' : 'hidden'}`}
              />

              {/* Non-YouTube Local Track Card or Idle State */}
              {!activeYouTubeId && (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-neutral-950">
                  {currentSong ? (
                    <>
                      <Disc3
                        className={`${isCompact ? 'w-5 h-5' : 'w-10 h-10 mb-2'} ${
                          isPlaying ? 'text-emerald-400 animate-spin' : 'text-neutral-500'
                        }`}
                      />
                      {!isCompact && (
                        <>
                          <p className="text-sm font-semibold text-white truncate max-w-full">
                            {currentSong.songTitle}
                          </p>
                          <p className="text-xs text-neutral-400 mt-0.5 truncate max-w-full">
                            {currentSong.singerName} · {currentSong.artist} · {sourceLabel}
                          </p>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <Youtube className={`${isCompact ? 'w-5 h-5' : 'w-9 h-9 mb-2'} text-neutral-600`} />
                      {!isCompact && (
                        <>
                          <p className="text-sm font-semibold text-neutral-200">No track loaded on Master Deck</p>
                          <p className="text-xs text-neutral-500 mt-1 max-w-xs">
                            Paste a YouTube playlist or click Load Next on any queued song to cue it here.
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                            {nextQueuedSong && (
                              <button
                                type="button"
                                onClick={() => onLoadToDeck({ songId: nextQueuedSong.id, autoplay: false })}
                                className="h-9 px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-neutral-950 text-xs font-bold whitespace-nowrap shrink-0 transition cursor-pointer"
                              >
                                Load First in Queue
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={onOpenStreamingTab}
                              className="h-9 px-3.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Import YouTube Playlist</span>
                            </button>
                          </div>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Compact Mode Inline Title & Metadata */}
            {isCompact && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] text-neutral-400">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${statusDotClass}`} />
                  <span className="font-semibold text-neutral-300 uppercase tracking-wider">{statusLabel}</span>
                  {currentSong && (
                    <>
                      <span>·</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {formatClock(currentTimeSec)} / {formatClock(durationSec)}
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm font-bold text-white truncate">
                  {currentSong ? currentSong.songTitle : 'Master Deck Idle'}
                </p>
                <p className="text-xs text-neutral-400 truncate">
                  {currentSong
                    ? `${currentSong.singerName} · ${currentSong.artist} · ${sourceLabel}`
                    : nextQueuedSong
                    ? `Up next: ${nextQueuedSong.singerName} · ${nextQueuedSong.songTitle}`
                    : 'Paste a YouTube playlist or queue a song to start'}
                </p>
              </div>
            )}
          </div>

          {/* RIGHT: Master Transport Controls & Track Info */}
          <div className={isCompact ? 'flex items-center gap-2 shrink-0' : 'lg:col-span-7 flex flex-col justify-between gap-3.5 min-w-0'}>
            {!isCompact && (
              <>
                {/* Top Status & Collapse Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-neutral-400">
                    <span className={`w-2 h-2 rounded-full ${statusDotClass}`} />
                    <span className="font-semibold text-neutral-200 uppercase tracking-wider text-[11px]">
                      Master Deck · {statusLabel}
                    </span>
                    {currentSong?.keyShift ? (
                      <>
                        <span className="text-neutral-600">·</span>
                        <span className="font-mono tabular-nums text-amber-300">
                          Key {currentSong.keyShift > 0 ? `+${currentSong.keyShift}` : currentSong.keyShift}
                        </span>
                      </>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {activeYouTubeId && (
                      <a
                        href={`https://www.youtube.com/watch?v=${activeYouTubeId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-neutral-400 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                        title="Open video directly on YouTube"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>YouTube</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsCompact(true)}
                      className="h-8 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
                      title="Collapse Master Deck (music keeps playing)"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Compact</span>
                    </button>
                  </div>
                </div>

                {/* Song Title & Zero-Pill Metadata */}
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-white truncate">
                    {currentSong ? currentSong.songTitle : 'Ready for Next Track'}
                  </h2>
                  <p className="text-sm text-neutral-400 truncate mt-0.5">
                    {currentSong
                      ? `${currentSong.singerName} · ${currentSong.artist} · ${sourceLabel}`
                      : 'Select Load Next on any song in your queue, YouTube playlist, or Media Vault'}
                  </p>
                </div>

                {/* Inline Embed Error Banner (when YouTube blocks embedding) */}
                {embedError && (
                  <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{embedError}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {activeYouTubeId && (
                        <a
                          href={`https://www.youtube.com/watch?v=${activeYouTubeId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-3 rounded-lg bg-amber-500 text-neutral-950 font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Open on YouTube</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={handleSkipToNext}
                        className="h-8 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Skip Track
                      </button>
                    </div>
                  </div>
                )}

                {/* Scrubbable Timeline */}
                <div className="space-y-1">
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, durationSec)}
                    value={Math.min(currentTimeSec, Math.max(1, durationSec))}
                    disabled={!currentSong}
                    onChange={(e) => handleSeek(Number(e.target.value))}
                    aria-label="Seek playback position"
                    className="w-full h-1.5 bg-neutral-800 rounded-lg accent-emerald-500 cursor-pointer disabled:opacity-40"
                  />
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-neutral-400">
                    <span>{formatClock(currentTimeSec)}</span>
                    <span>{formatClock(durationSec)}</span>
                  </div>
                </div>
              </>
            )}

            {/* Authoritative Single Master Transport Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  disabled={!currentSong && !nextQueuedSong}
                  className={`h-11 px-5 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    isPlaying
                      ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-neutral-950'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{currentSong ? 'Play' : 'Load & Play Next'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleStopPlayback}
                  disabled={!currentSong && !isPlaying}
                  className="h-11 px-3.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border border-neutral-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Stop playback and reset to 0:00"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>

                <button
                  type="button"
                  onClick={handleFinishAndNext}
                  disabled={!currentSong}
                  className={`h-11 px-4 rounded-xl text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    hasEnded
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-neutral-950 border-cyan-400 font-bold'
                      : 'bg-neutral-800 hover:bg-neutral-700 text-white border-neutral-700'
                  }`}
                  title="Mark current song complete and load next in queue"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finish &amp; Next</span>
                </button>

                <button
                  type="button"
                  onClick={handleSkipToNext}
                  disabled={!currentSong && !nextQueuedSong}
                  className="h-11 px-3.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-neutral-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Skip current track and load next in queue"
                >
                  <SkipForward className="w-4 h-4" />
                  <span>Skip</span>
                </button>
              </div>

              {/* Volume & Compact Expand */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="h-10 w-10 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition cursor-pointer"
                  title={isMuted ? 'Unmute' : 'Mute'}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
                {!isCompact && (
                  <>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={isMuted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      aria-label="Master Deck Volume"
                      className="w-24 h-1.5 bg-neutral-800 rounded-lg accent-cyan-400 cursor-pointer"
                    />
                    <span className="w-9 text-right text-xs font-mono tabular-nums text-neutral-400">
                      {isMuted ? 0 : volume}%
                    </span>
                  </>
                )}
                {isCompact && (
                  <button
                    type="button"
                    onClick={() => setIsCompact(false)}
                    className="h-10 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
                    title="Expand Master Deck video view"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Expand</span>
                  </button>
                )}
              </div>
            </div>

            {/* Up Next Strip (Expanded mode only) */}
            {!isCompact && (
              <div className="pt-2.5 border-t border-neutral-800 flex items-center justify-between gap-3 text-xs">
                {nextQueuedSong ? (
                  <>
                    <div className="flex items-center gap-2 min-w-0 text-neutral-400">
                      <ListMusic className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="font-semibold text-neutral-300 shrink-0">Up Next:</span>
                      <span className="text-white font-medium truncate">
                        {nextQueuedSong.songTitle}
                      </span>
                      <span className="hidden sm:inline shrink-0">·</span>
                      <span className="hidden sm:inline truncate">
                        {nextQueuedSong.singerName} · {nextQueuedSong.artist}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoadToDeck({ songId: nextQueuedSong.id, autoplay: false })}
                      className="h-8 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-300 border border-neutral-700 text-xs font-semibold whitespace-nowrap shrink-0 transition cursor-pointer"
                    >
                      Load Next
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-neutral-500">
                      Queue is empty · Add songs from Streaming Hub, Karaoke Search, or Media Vault.
                    </span>
                    <button
                      type="button"
                      onClick={onOpenStreamingTab}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Import YouTube URL
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }
);

MasterPlaybackDeck.displayName = 'MasterPlaybackDeck';
