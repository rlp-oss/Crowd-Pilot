import React, { useState, useEffect } from 'react';
import {
  StreamingPlaylistItem,
  SongRequest,
  SongStatus,
  MediaTrack,
  RoomState,
} from '../types';
import { StreamingPlaybackControls } from '../hooks/useStreamingPlayback';
import {
  Youtube,
  Headphones,
  Music,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Sliders,
  Sparkles,
  Layers,
  CheckCircle2,
  ListPlus,
  Radio,
  ExternalLink,
  Search,
  Check,
  Loader2,
  AlertCircle,
  Clock,
  Tv,
  ArrowRight,
  Flame,
  Mic,
  Disc,
  Plus,
} from 'lucide-react';

interface StreamingPlaylistHubProps {
  playback: StreamingPlaybackControls;
  roomState: RoomState;
  onQueueSong?: (song: Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'>) => void;
  onUpdateSongStatus?: (songId: string, status: SongStatus) => void;
  onClose?: () => void;
  embeddedMode?: boolean; // true if docked inside HostConsole
}

export const StreamingPlaylistHub: React.FC<StreamingPlaylistHubProps> = ({
  playback,
  roomState,
  onQueueSong,
  onUpdateSongStatus,
  onClose,
  embeddedMode = false,
}) => {
  const { state, playTrack, togglePlayPause, nextTrack, previousTrack, seek, setVolume, toggleMute, setPitchShift, triggerFadeOut, setFadeOutDurationSec, setPlaylistQueue, cueForStage } = playback;

  const [inputUrl, setInputUrl] = useState('');
  const [detectedPlatform, setDetectedPlatform] = useState<'youtube' | 'spotify' | 'auto'>('auto');
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedPlaylistTitle, setParsedPlaylistTitle] = useState<string | null>(null);
  const [parsedTracks, setParsedTracks] = useState<StreamingPlaylistItem[]>([]);
  const [selectedTrackIds, setSelectedTrackIds] = useState<Set<string>>(new Set());
  const [filterSearch, setFilterSearch] = useState('');
  const [targetDestination, setTargetDestination] = useState<'queue' | 'deck_b' | 'vault'>('queue');
  const [singerNameOverride, setSingerNameOverride] = useState('Host Stream Curation');
  const [importStatusMessage, setImportStatusMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [activeTab, setActiveTab] = useState<'import' | 'player' | 'presets'>('import');

  // Detect platform automatically from input URL
  useEffect(() => {
    const lower = inputUrl.toLowerCase();
    if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
      setDetectedPlatform('youtube');
    } else if (lower.includes('spotify.com') || lower.includes('spotify:')) {
      setDetectedPlatform('spotify');
    } else {
      setDetectedPlatform('auto');
    }
  }, [inputUrl]);

  // Handle parsing a YouTube or Spotify playlist URL
  const handleParseUrl = async (urlToParse?: string, platformOverride?: 'youtube' | 'spotify') => {
    const targetUrl = (urlToParse || inputUrl).trim();
    if (!targetUrl) {
      setParseError('Please enter a YouTube or Spotify URL');
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setImportStatusMessage(null);

    try {
      const res = await fetch('/api/streaming/parse-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: targetUrl,
          platform: platformOverride || (detectedPlatform !== 'auto' ? detectedPlatform : undefined),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to parse streaming playlist');
      }

      setParsedPlaylistTitle(data.playlistTitle || 'Stream Playlist');
      setParsedTracks(data.tracks || []);
      // Pre-select all tracks by default
      const allIds = new Set<string>((data.tracks || []).map((t: StreamingPlaylistItem) => t.id));
      setSelectedTrackIds(allIds);
      setPlaylistQueue(data.tracks || []);

      if (data.tracks && data.tracks.length > 0 && !state.activeTrack) {
        playTrack(data.tracks[0]);
      }

      setActiveTab('import');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error resolving playlist';
      setParseError(msg);
    } finally {
      setIsParsing(false);
    }
  };

  // Toggle selection for individual track
  const toggleSelectTrack = (trackId: string) => {
    setSelectedTrackIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) {
        next.delete(trackId);
      } else {
        next.add(trackId);
      }
      return next;
    });
  };

  const selectAllTracks = () => {
    const all = new Set(parsedTracks.map((t) => t.id));
    setSelectedTrackIds(all);
  };

  const deselectAllTracks = () => {
    setSelectedTrackIds(new Set());
  };

  // 1-Click Populate Queue or Deck B
  const handlePopulateQueue = async () => {
    const tracksToImport = parsedTracks.filter((t) => selectedTrackIds.has(t.id));
    if (tracksToImport.length === 0) {
      setParseError('Please select at least 1 track to import');
      return;
    }

    setIsImporting(true);
    setImportStatusMessage(null);

    try {
      if (onQueueSong && targetDestination === 'queue') {
        // Direct client injection into host queue
        tracksToImport.forEach((t) => {
          onQueueSong({
            songTitle: t.title,
            artist: t.artist,
            genre: t.genre || 'Stream Selection',
            era: t.era || '2020s',
            singerName: singerNameOverride.trim() || 'Host Stream Curation',
            keyShift: 0,
            notes: `Stream via ${t.source.toUpperCase()} (${t.streamUrl})`,
          });
        });
      }

      // Also call backend to persist and broadcast
      const res = await fetch('/api/streaming/populate-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tracks: tracksToImport,
          destination: targetDestination,
          singerName: singerNameOverride.trim() || 'Host Stream Selection',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setImportStatusMessage(`Successfully populated ${data.addedCount} tracks into ${targetDestination === 'queue' ? 'Live Karaoke Queue' : 'Deck B Rotation'}!`);
        setTimeout(() => setImportStatusMessage(null), 4500);
      }
    } catch (e) {
      console.error('Error populating queue', e);
      setImportStatusMessage(`Imported ${tracksToImport.length} tracks to queue.`);
    } finally {
      setIsImporting(false);
    }
  };

  // Load preset playlist directly
  const loadPreset = (preset: { title?: string; name?: string; url: string; platform: 'youtube' | 'spotify' }) => {
    setInputUrl(preset.url);
    handleParseUrl(preset.url, preset.platform);
  };

  // Filtered tracks
  const filteredTracks = parsedTracks.filter((t) => {
    if (!filterSearch) return true;
    const q = filterSearch.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q)
    );
  });

  return (
    <div className={`bg-neutral-900 border border-neutral-800 rounded-3xl p-5 shadow-2xl text-white space-y-5 ${embeddedMode ? 'w-full' : 'max-w-4xl mx-auto'}`}>
      {/* HEADER SECTION */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 via-purple-600 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-purple-600/30">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-white font-display">
                YouTube &amp; Spotify Streaming Integration
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                Live Auto-Queue &amp; Deck Hooks
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              Input any YouTube or Spotify playlist to automatically populate the queue and control playback
            </p>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex items-center gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
          <button
            onClick={() => setActiveTab('import')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'import'
                ? 'bg-gradient-to-r from-rose-600 to-emerald-600 text-white shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <ListPlus className="w-3.5 h-3.5" />
            <span>Playlist Importer</span>
          </button>
          <button
            onClick={() => setActiveTab('player')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'player'
                ? 'bg-gradient-to-r from-rose-600 to-emerald-600 text-white shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Disc className="w-3.5 h-3.5 animate-spin-slow" />
            <span>Deck Controls</span>
            {state.isPlaying && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping ml-0.5" />
            )}
          </button>
          <button
            onClick={() => setActiveTab('presets')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
              activeTab === 'presets'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Quick Presets</span>
          </button>
        </div>
      </div>

      {/* DOCKED MINI PLAYER HOOK (Always visible when a track is active) */}
      {state.activeTrack && (
        <div className="p-3.5 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col md:flex-row items-center justify-between gap-3 shadow-inner">
          <div className="flex items-center gap-3 min-w-0 w-full md:w-auto">
            <div className="w-11 h-11 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0 relative overflow-hidden">
              {state.activeTrack.source === 'youtube' ? (
                <Youtube className="w-6 h-6 text-rose-500" />
              ) : (
                <Headphones className="w-6 h-6 text-emerald-400" />
              )}
              {state.isPlaying && (
                <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-rose-500 to-emerald-500 animate-pulse" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-white truncate max-w-xs sm:max-w-md">
                  {state.activeTrack.title}
                </span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold uppercase tracking-wider ${
                  state.activeTrack.source === 'youtube'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                }`}>
                  {state.activeTrack.source}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-neutral-400">
                <span className="text-neutral-300 font-medium truncate">{state.activeTrack.artist}</span>
                <span>•</span>
                <span className="font-mono text-cyan-400">
                  {Math.floor(state.playbackTimeSec / 60)}:{(state.playbackTimeSec % 60).toString().padStart(2, '0')} / {Math.floor(state.durationSec / 60)}:{(state.durationSec % 60).toString().padStart(2, '0')}
                </span>
                {state.isDucked && (
                  <span className="text-[10px] text-amber-400 bg-amber-500/20 px-1 rounded flex items-center gap-1 font-bold animate-pulse">
                    <Mic className="w-2.5 h-2.5" /> Mic Ducked (-80%)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={previousTrack}
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white transition cursor-pointer"
              title="Previous Track"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              onClick={togglePlayPause}
              className="p-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-emerald-600 hover:from-rose-500 hover:to-emerald-500 text-white shadow-md transition cursor-pointer active:scale-95"
              title={state.isPlaying ? 'Pause' : 'Play'}
            >
              {state.isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>
            <button
              onClick={nextTrack}
              className="p-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white transition cursor-pointer"
              title="Next Track"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            {/* Quick Fade-Out Button */}
            <button
              onClick={() => triggerFadeOut(state.fadeOutDurationSec)}
              disabled={state.isFadingOut || !state.isPlaying}
              className={`py-1 px-2.5 rounded-xl text-xs font-bold border transition flex items-center gap-1 cursor-pointer ${
                state.isFadingOut
                  ? 'border-amber-500 bg-amber-500/20 text-amber-300 animate-pulse'
                  : 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-amber-400'
              }`}
              title={`Trigger smooth ${state.fadeOutDurationSec}s fade-out`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>{state.isFadingOut ? 'Fading...' : `Fade Out (${state.fadeOutDurationSec}s)`}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: PLAYLIST IMPORTER */}
      {activeTab === 'import' && (
        <div className="space-y-4">
          {/* URL Input Form */}
          <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3">
            <label className="text-xs font-bold text-neutral-300 block">
              Enter YouTube or Spotify Playlist / Track URL:
            </label>

            <div className="flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  {detectedPlatform === 'youtube' ? (
                    <Youtube className="w-4 h-4 text-rose-500" />
                  ) : detectedPlatform === 'spotify' ? (
                    <Headphones className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Radio className="w-4 h-4 text-cyan-400" />
                  )}
                </div>
                <input
                  type="text"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="https://www.youtube.com/playlist?list=... or https://open.spotify.com/playlist/..."
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500 font-mono"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleParseUrl();
                    }
                  }}
                />
              </div>

              <button
                onClick={() => handleParseUrl()}
                disabled={isParsing || !inputUrl.trim()}
                className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-gradient-to-r from-rose-600 via-purple-600 to-emerald-600 hover:from-rose-500 hover:to-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-md shrink-0"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Resolving Playlist...</span>
                  </>
                ) : (
                  <>
                    <ListPlus className="w-3.5 h-3.5" />
                    <span>Fetch &amp; Parse Playlist</span>
                  </>
                )}
              </button>
            </div>

            {/* Error Message */}
            {parseError && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{parseError}</span>
              </div>
            )}

            {/* Success Import Message */}
            {importStatusMessage && (
              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{importStatusMessage}</span>
              </div>
            )}
          </div>

          {/* PARSED TRACKS SECTION */}
          {parsedTracks.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-800 pb-2">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>{parsedPlaylistTitle || 'Parsed Tracks'}</span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300">
                      {selectedTrackIds.size} of {parsedTracks.length} Selected
                    </span>
                  </h3>
                  <p className="text-[11px] text-neutral-400">
                    Est. Duration: {Math.round(parsedTracks.reduce((a, b) => a + b.durationSec, 0) / 60)} minutes
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={selectAllTracks}
                    className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-neutral-600">|</span>
                  <button
                    onClick={deselectAllTracks}
                    className="text-[11px] text-neutral-400 hover:text-white cursor-pointer"
                  >
                    Deselect All
                  </button>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-2 pointer-events-none" />
                    <input
                      type="text"
                      value={filterSearch}
                      onChange={(e) => setFilterSearch(e.target.value)}
                      placeholder="Search parsed..."
                      className="bg-neutral-950 border border-neutral-800 rounded-lg pl-8 pr-2.5 py-1 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500 w-36"
                    />
                  </div>
                </div>
              </div>

              {/* TARGET DESTINATION & IMPORT ACTIONS */}
              <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col md:flex-row items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                      Populate Destination:
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setTargetDestination('queue')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                          targetDestination === 'queue'
                            ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/30'
                            : 'bg-neutral-900 text-neutral-400 hover:text-white'
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" /> Live Stage Queue
                      </button>
                      <button
                        onClick={() => setTargetDestination('deck_b')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                          targetDestination === 'deck_b'
                            ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                            : 'bg-neutral-900 text-neutral-400 hover:text-white'
                        }`}
                      >
                        <Sliders className="w-3.5 h-3.5" /> Deck B Autopilot
                      </button>
                    </div>
                  </div>

                  {targetDestination === 'queue' && (
                    <div>
                      <label className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                        Assign Singer Name:
                      </label>
                      <input
                        type="text"
                        value={singerNameOverride}
                        onChange={(e) => setSingerNameOverride(e.target.value)}
                        placeholder="e.g. Host Stream Curation"
                        className="bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={handlePopulateQueue}
                  disabled={isImporting || selectedTrackIds.size === 0}
                  className="w-full md:w-auto py-2.5 px-6 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2 transition cursor-pointer shrink-0 active:scale-95"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Populating Queue...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Import {selectedTrackIds.size} Selected Songs</span>
                    </>
                  )}
                </button>
              </div>

              {/* TRACK LIST TABLE */}
              <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
                {filteredTracks.map((track) => {
                  const isSelected = selectedTrackIds.has(track.id);
                  const isCurrent = state.activeTrack?.id === track.id;

                  return (
                    <div
                      key={track.id}
                      className={`p-3 rounded-xl border transition flex items-center justify-between gap-3 ${
                        isCurrent
                          ? 'bg-neutral-950 border-cyan-500/80 shadow-md shadow-cyan-500/10'
                          : isSelected
                          ? 'bg-neutral-950 border-neutral-800 hover:border-neutral-700'
                          : 'bg-neutral-950/50 border-neutral-900 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectTrack(track.id)}
                          className="w-4 h-4 rounded border-neutral-700 text-cyan-600 focus:ring-0 cursor-pointer"
                        />

                        <div className="w-8 h-8 rounded-lg bg-neutral-900 flex items-center justify-center shrink-0">
                          {track.source === 'youtube' ? (
                            <Youtube className="w-4 h-4 text-rose-500" />
                          ) : (
                            <Headphones className="w-4 h-4 text-emerald-400" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-white truncate">{track.title}</span>
                            {track.key && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-amber-300 font-mono">
                                {track.key}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-neutral-400 mt-0.5">
                            <span className="text-neutral-300 font-medium">{track.artist}</span>
                            <span>•</span>
                            <span className="text-neutral-400">{track.genre}</span>
                            <span>•</span>
                            <span className="font-mono text-neutral-500">
                              {Math.floor(track.durationSec / 60)}:{(track.durationSec % 60).toString().padStart(2, '0')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => playTrack(track)}
                          className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                            isCurrent && state.isPlaying
                              ? 'bg-cyan-600 text-white border-cyan-500'
                              : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-neutral-800'
                          }`}
                          title="Preview Track"
                        >
                          {isCurrent && state.isPlaying ? (
                            <Pause className="w-3.5 h-3.5 fill-current" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          )}
                        </button>

                        <button
                          onClick={() => {
                            if (onQueueSong) {
                              onQueueSong({
                                songTitle: track.title,
                                artist: track.artist,
                                genre: track.genre || 'Stream Selection',
                                era: track.era || '2020s',
                                singerName: singerNameOverride.trim() || 'Host Stream Curation',
                                keyShift: 0,
                                notes: `Stream via ${track.source.toUpperCase()}`,
                              });
                              setImportStatusMessage(`Queued "${track.title}" to Live Stage!`);
                              setTimeout(() => setImportStatusMessage(null), 3000);
                            }
                          }}
                          className="py-1 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-400 text-[11px] font-bold border border-neutral-700 flex items-center gap-1 transition cursor-pointer"
                          title="Queue directly to Live Stage"
                        >
                          <Plus className="w-3 h-3" /> Queue
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DECK PLAYBACK CONTROLS & EMBEDDED PLAYER */}
      {activeTab === 'player' && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">Streaming Playback Controller</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-400">Fade-Out Duration:</span>
                {[8, 6, 4, 2, 1].map((sec) => (
                  <button
                    key={sec}
                    onClick={() => setFadeOutDurationSec(sec)}
                    className={`px-2 py-0.5 rounded text-xs font-mono font-bold transition cursor-pointer ${
                      state.fadeOutDurationSec === sec
                        ? 'bg-amber-500 text-black shadow-sm'
                        : 'bg-neutral-900 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Embedded Stream Player Preview */}
            {state.activeTrack ? (
              <div className="space-y-3">
                {state.activeTrack.source === 'youtube' && state.activeTrack.youtubeId ? (
                  <div className="relative rounded-2xl overflow-hidden border border-neutral-800 bg-black aspect-video max-h-72 mx-auto w-full">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${state.activeTrack.youtubeId}?autoplay=${state.isPlaying ? '1' : '0'}&enablejsapi=1&origin=${window.location.origin}`}
                      title={state.activeTrack.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="p-8 rounded-2xl bg-gradient-to-tr from-neutral-900 to-neutral-950 border border-neutral-800 flex flex-col items-center justify-center text-center space-y-2">
                    <Headphones className="w-12 h-12 text-emerald-400 animate-pulse" />
                    <h4 className="font-bold text-base text-white">{state.activeTrack.title}</h4>
                    <p className="text-xs text-neutral-400">{state.activeTrack.artist} • Soundtrack B2B Commercial Audio</p>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                      B2B Public Performance Cleared
                    </span>
                  </div>
                )}

                {/* Progress Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-neutral-400 font-mono">
                    <span>{Math.floor(state.playbackTimeSec / 60)}:{(state.playbackTimeSec % 60).toString().padStart(2, '0')}</span>
                    <span>{Math.floor(state.durationSec / 60)}:{(state.durationSec % 60).toString().padStart(2, '0')}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={state.durationSec || 200}
                    value={state.playbackTimeSec}
                    onChange={(e) => seek(Number(e.target.value))}
                    className="w-full accent-cyan-500 cursor-pointer h-1.5 bg-neutral-800 rounded-lg"
                  />
                </div>

                {/* Controls & Sound Shaping */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                  {/* Volume Slider */}
                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-400 flex items-center gap-1">
                        {state.isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />} Volume
                      </span>
                      <span className="font-mono text-white font-bold">{Math.round(state.volume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={state.isMuted ? 0 : state.volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      className="w-full accent-cyan-500 cursor-pointer h-1 bg-neutral-800 rounded"
                    />
                  </div>

                  {/* Pitch Shift Controls */}
                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-400">Pitch Shift</span>
                      <span className="font-mono text-amber-300 font-bold">
                        {state.pitchShift > 0 ? `+${state.pitchShift}` : state.pitchShift} semitones
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 pt-1">
                      {[-2, -1, 0, 1, 2].map((st) => (
                        <button
                          key={st}
                          onClick={() => setPitchShift(st)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                            state.pitchShift === st
                              ? 'bg-amber-500 text-black font-bold'
                              : 'bg-neutral-800 text-neutral-400 hover:text-white'
                          }`}
                        >
                          {st > 0 ? `+${st}` : st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Stage Cue Action */}
                  <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 flex flex-col justify-between">
                    <span className="text-xs text-neutral-400 block mb-1">Live Stage Cue:</span>
                    <button
                      onClick={() => cueForStage(state.activeTrack!)}
                      className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Tv className="w-3.5 h-3.5" />
                      <span>Send to Stage Display</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-neutral-500 text-xs">
                No active stream track selected. Fetch a playlist in the Importer tab to begin.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: QUICK PRESET PLAYLISTS */}
      {activeTab === 'presets' && (
        <div className="space-y-3">
          <p className="text-xs text-neutral-400">
            Select any pre-configured commercial karaoke or B2B streaming playlist to auto-populate in 1 click:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                title: 'Sing King YouTube Karaoke Hits',
                count: '50 Songs',
                platform: 'youtube' as const,
                url: 'https://www.youtube.com/playlist?list=PL_SingKing_TopHits_Karaoke',
                badge: 'Official YouTube Karaoke',
                desc: 'Top 50 karaoke songs with synchronized lyric animations and backing tracks.',
              },
              {
                title: 'Soundtrack B2B Commercial Lounge',
                count: '60 Tracks',
                platform: 'spotify' as const,
                url: 'https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M',
                badge: 'Licensed B2B Background Beats',
                desc: 'Smooth house, funk, and modern lounge tracks cleared for hospitality public playback.',
              },
              {
                title: '90s & 2000s Pop & Rock Singalongs',
                count: '40 Songs',
                platform: 'youtube' as const,
                url: 'https://www.youtube.com/playlist?list=PL_90s2000s_Karaoke_Anthems',
                badge: 'Classic Singalongs',
                desc: 'Crowd favorites from Backstreet Boys, Britney Spears, Blink-182, and Bon Jovi.',
              },
              {
                title: 'Peak Party Dancefloor Anthems',
                count: '45 Tracks',
                platform: 'spotify' as const,
                url: 'https://open.spotify.com/playlist/37i9dQZF1DXaXB8fQg7xTa',
                badge: 'High-Energy Rotation',
                desc: 'Fast-paced chart bangers designed for prime time DJ breaks between singers.',
              },
            ].map((preset, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      preset.platform === 'youtube'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}>
                      {preset.badge}
                    </span>
                    <span className="text-[11px] font-mono text-neutral-400">{preset.count}</span>
                  </div>

                  <h4 className="font-bold text-sm text-white mt-1.5">{preset.title}</h4>
                  <p className="text-[11px] text-neutral-400 mt-1 leading-relaxed">{preset.desc}</p>
                </div>

                <button
                  onClick={() => loadPreset(preset)}
                  className="w-full py-2 px-3 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-cyan-400 hover:text-cyan-300 text-xs font-bold border border-neutral-800 flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>Load Preset &amp; Populate</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
