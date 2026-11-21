import React, { useState, useEffect } from 'react';
import {
  StreamingPlaylistItem,
  SongRequest,
  SongStatus,
  RoomState,
} from '../types';
import { StreamingPlaybackControls } from '../hooks/useStreamingPlayback';
import {
  Youtube,
  Headphones,
  ListPlus,
  Search,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Plus,
  ArrowUpToLine,
  Sparkles,
  Radio,
} from 'lucide-react';

interface StreamingPlaylistHubProps {
  playback: StreamingPlaybackControls;
  roomState: RoomState;
  onQueueSong?: (song: Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'>) => void;
  onLoadToDeck?: (payload: {
    songId?: string;
    song?: Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'>;
    autoplay?: boolean;
  }) => void;
  onUpdateSongStatus?: (songId: string, status: SongStatus) => void;
  onClose?: () => void;
  embeddedMode?: boolean;
}

const QUICK_PRESETS = [
  {
    title: 'Sing King Karaoke — Top 50 Global Hits',
    sourceLabel: 'Official YouTube Playlist · 50 Tracks',
    platform: 'youtube' as const,
    url: 'https://www.youtube.com/playlist?list=PL8D4Iby0Bmm9y57_K3vBvkZiaGjIXD_x5',
    desc: 'Top 50 global Sing King Karaoke tracks with synchronized lyrics and backing stems.',
  },
  {
    title: 'Sing King Karaoke — Classics',
    sourceLabel: 'Official YouTube Playlist · 99 Tracks',
    platform: 'youtube' as const,
    url: 'https://www.youtube.com/playlist?list=PL8D4Iby0Bmm-g8xzHZUzNmj25Jf_N-Nnc',
    desc: 'All-time bar & lounge karaoke classics across pop, rock, and timeless anthems.',
  },
  {
    title: 'Sing King Karaoke — Newest Releases',
    sourceLabel: 'Official YouTube Playlist · 100 Tracks',
    platform: 'youtube' as const,
    url: 'https://www.youtube.com/playlist?list=PL8D4Iby0Bmm8rohzdA2kgl9z_nOIzIwfd',
    desc: 'Latest chart-topping karaoke uploads ready to cue straight onto the Master Deck.',
  },
  {
    title: 'Sing King Karaoke — At The Movies',
    sourceLabel: 'Official YouTube Playlist · 100 Tracks',
    platform: 'youtube' as const,
    url: 'https://www.youtube.com/playlist?list=PL8D4Iby0Bmm_u6dldszFSlpOSnCWwp8Sj',
    desc: 'Iconic movie soundtrack singalongs and crowd favorites with on-screen lyrics.',
  },
];

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  return `${Math.floor(safe / 60)}:${(safe % 60).toString().padStart(2, '0')}`;
}

export const StreamingPlaylistHub: React.FC<StreamingPlaylistHubProps> = ({
  roomState,
  onQueueSong,
  onLoadToDeck,
  embeddedMode = false,
}) => {
  const [inputUrl, setInputUrl] = useState('');
  const [detectedPlatform, setDetectedPlatform] = useState<'youtube' | 'spotify' | 'auto'>('auto');
  const [isParsing, setIsParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [parsedPlaylistTitle, setParsedPlaylistTitle] = useState<string | null>(null);
  const [parsedTracks, setParsedTracks] = useState<StreamingPlaylistItem[]>([]);
  const [selectedTrackIds, setSelectedTrackIds] = useState<Set<string>>(new Set());
  const [filterSearch, setFilterSearch] = useState('');
  const [singerNameOverride, setSingerNameOverride] = useState('Karaoke Host');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [activeTab, setActiveTab] = useState<'import' | 'presets'>('import');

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

  const toSongPayload = (
    track: StreamingPlaylistItem
  ): Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'> => ({
    songTitle: track.title,
    artist: track.artist,
    genre: track.genre || 'YouTube Karaoke',
    era: track.era || 'YouTube',
    singerName: singerNameOverride.trim() || 'Karaoke Host',
    keyShift: 0,
    streamUrl: track.streamUrl,
    youtubeId: track.youtubeId,
    spotifyUri: track.spotifyUri,
    thumbnailUrl: track.thumbnailUrl,
    durationSec: track.durationSec,
    source: track.source,
  });

  const handleParseUrl = async (urlToParse?: string, platformOverride?: 'youtube' | 'spotify') => {
    const targetUrl = (urlToParse || inputUrl).trim();
    if (!targetUrl) {
      setParseError('Paste a public YouTube playlist or video URL first.');
      return;
    }

    setIsParsing(true);
    setParseError(null);
    setStatusMessage(null);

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
        throw new Error(data.error || 'Could not load tracks from that URL.');
      }

      const tracks: StreamingPlaylistItem[] = Array.isArray(data.tracks) ? data.tracks : [];
      setParsedPlaylistTitle(data.playlistTitle || 'YouTube Playlist');
      setParsedTracks(tracks);
      setSelectedTrackIds(new Set(tracks.map((t) => t.id)));
      setActiveTab('import');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error resolving playlist.';
      setParseError(msg);
    } finally {
      setIsParsing(false);
    }
  };

  const toggleSelectTrack = (trackId: string) => {
    setSelectedTrackIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  };

  const selectAllTracks = () => setSelectedTrackIds(new Set(parsedTracks.map((t) => t.id)));
  const deselectAllTracks = () => setSelectedTrackIds(new Set());

  const handleQueueSelected = async () => {
    const tracksToImport = parsedTracks.filter((t) => selectedTrackIds.has(t.id));
    if (tracksToImport.length === 0) {
      setParseError('Select at least one track to add to the queue.');
      return;
    }

    setIsImporting(true);
    setParseError(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/streaming/populate-queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tracks: tracksToImport,
          destination: 'queue',
          singerName: singerNameOverride.trim() || 'Karaoke Host',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to add selected tracks to queue.');
      }
      setStatusMessage(`Added ${data.addedCount} tracks to the Live Queue. Click Load Next or Play in the Master Deck above.`);
      setTimeout(() => setStatusMessage(null), 5000);
    } catch (err: unknown) {
      // Fallback to WebSocket queue submission if REST call fails
      if (onQueueSong) {
        tracksToImport.forEach((t) => onQueueSong(toSongPayload(t)));
        setStatusMessage(`Added ${tracksToImport.length} tracks to the Live Queue.`);
        setTimeout(() => setStatusMessage(null), 4500);
      } else {
        setParseError(err instanceof Error ? err.message : 'Failed to queue tracks.');
      }
    } finally {
      setIsImporting(false);
    }
  };

  const handleLoadTrackToMasterDeck = (track: StreamingPlaylistItem) => {
    const payload = toSongPayload(track);
    if (onLoadToDeck) {
      onLoadToDeck({ song: payload, autoplay: false });
      setStatusMessage(`Loaded "${track.title}" onto the Master Deck above — hit Play whenever ready.`);
    } else if (onQueueSong) {
      onQueueSong(payload);
      setStatusMessage(`Added "${track.title}" to queue.`);
    }
    setTimeout(() => setStatusMessage(null), 3500);
  };

  const handleQueueSingleTrack = (track: StreamingPlaylistItem) => {
    if (!onQueueSong) return;
    onQueueSong(toSongPayload(track));
    setStatusMessage(`Added "${track.title}" to Live Queue.`);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const filteredTracks = parsedTracks.filter((t) => {
    if (!filterSearch.trim()) return true;
    const q = filterSearch.toLowerCase();
    return (
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      t.genre.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className={`bg-neutral-900 border border-neutral-800 rounded-2xl p-5 text-white space-y-5 ${
        embeddedMode ? 'w-full' : 'max-w-5xl mx-auto'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-center shrink-0">
            <Youtube className="w-5 h-5 text-rose-500" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-white truncate">
              YouTube Playlist &amp; Video Importer
            </h2>
            <p className="text-xs text-neutral-400">
              Paste any public YouTube playlist or song URL · Use Load Next to cue onto the Master Deck above
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('import')}
            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
              activeTab === 'import'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <ListPlus className="w-3.5 h-3.5" />
            <span>Import URL</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('presets')}
            className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
              activeTab === 'presets'
                ? 'bg-neutral-800 text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Sing King Presets</span>
          </button>
        </div>
      </div>

      {/* TAB 1: IMPORT URL */}
      {activeTab === 'import' && (
        <div className="space-y-4">
          <div className="space-y-2.5">
            <label htmlFor="yt-playlist-url" className="text-xs font-semibold text-neutral-300 block">
              YouTube Playlist or Video URL
            </label>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                  {detectedPlatform === 'youtube' ? (
                    <Youtube className="w-4 h-4 text-rose-500" />
                  ) : detectedPlatform === 'spotify' ? (
                    <Headphones className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Radio className="w-4 h-4 text-neutral-500" />
                  )}
                </div>
                <input
                  id="yt-playlist-url"
                  type="url"
                  value={inputUrl}
                  onChange={(e) => setInputUrl(e.target.value)}
                  placeholder="https://www.youtube.com/playlist?list=... or https://youtu.be/..."
                  className="w-full h-10 bg-neutral-950 border border-neutral-800 rounded-xl pl-9 pr-3 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500 font-mono"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleParseUrl();
                    }
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => handleParseUrl()}
                disabled={isParsing || !inputUrl.trim()}
                className="h-10 px-5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-neutral-950 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition cursor-pointer"
              >
                {isParsing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Fetching Tracks...</span>
                  </>
                ) : (
                  <>
                    <ListPlus className="w-4 h-4" />
                    <span>Load Playlist</span>
                  </>
                )}
              </button>
            </div>

            {parseError && (
              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-rose-200 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{parseError}</span>
              </div>
            )}

            {statusMessage && (
              <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-200 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{statusMessage}</span>
              </div>
            )}
          </div>

          {/* Loading Skeleton */}
          {isParsing && (
            <div className="space-y-2 pt-2">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-xl bg-neutral-950 border border-neutral-800 animate-pulse"
                />
              ))}
            </div>
          )}

          {/* Parsed Track List */}
          {!isParsing && parsedTracks.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 pb-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    {parsedPlaylistTitle || 'Loaded Playlist'}
                  </h3>
                  <p className="text-xs text-neutral-400 font-mono tabular-nums mt-0.5">
                    {selectedTrackIds.size} of {parsedTracks.length} selected ·{' '}
                    {Math.max(1, Math.round(parsedTracks.reduce((a, b) => a + b.durationSec, 0) / 60))} min total
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={selectAllTracks}
                    className="text-xs text-cyan-400 hover:text-cyan-300 font-medium cursor-pointer"
                  >
                    Select All
                  </button>
                  <span className="text-neutral-700">·</span>
                  <button
                    type="button"
                    onClick={deselectAllTracks}
                    className="text-xs text-neutral-400 hover:text-white font-medium cursor-pointer"
                  >
                    Clear
                  </button>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={filterSearch}
                      onChange={(e) => setFilterSearch(e.target.value)}
                      placeholder="Filter tracks..."
                      className="h-8 bg-neutral-950 border border-neutral-800 rounded-lg pl-8 pr-2.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-cyan-500 w-40"
                    />
                  </div>
                </div>
              </div>

              {/* Batch Action Strip */}
              <div className="flex flex-wrap items-end justify-between gap-3 bg-neutral-950 border border-neutral-800 rounded-xl p-3">
                <div className="flex-1 min-w-[200px]">
                  <label htmlFor="stream-singer-name" className="text-[11px] font-semibold text-neutral-400 block mb-1">
                    Assign Singer / Label for Queued Tracks
                  </label>
                  <input
                    id="stream-singer-name"
                    type="text"
                    value={singerNameOverride}
                    onChange={(e) => setSingerNameOverride(e.target.value)}
                    placeholder="e.g. Karaoke Host"
                    className="w-full max-w-xs h-9 bg-neutral-900 border border-neutral-800 rounded-lg px-3 text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleQueueSelected}
                  disabled={isImporting || selectedTrackIds.size === 0}
                  className="h-9 px-4 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 text-white border border-neutral-700 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Adding to Queue...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Queue Selected ({selectedTrackIds.size})</span>
                    </>
                  )}
                </button>
              </div>

              {/* Track Rows — ONLY Load Next and + Queue */}
              <div className="divide-y divide-neutral-800/80 border border-neutral-800 rounded-xl bg-neutral-950 max-h-[460px] overflow-y-auto">
                {filteredTracks.map((track, idx) => {
                  const isSelected = selectedTrackIds.has(track.id);
                  const isLoadedOnMaster =
                    roomState.currentSong?.youtubeId &&
                    track.youtubeId &&
                    roomState.currentSong.youtubeId === track.youtubeId;

                  return (
                    <div
                      key={track.id}
                      className={`px-3 py-2.5 flex items-center justify-between gap-3 transition ${
                        isLoadedOnMaster ? 'bg-neutral-900' : 'hover:bg-neutral-900/60'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectTrack(track.id)}
                          aria-label={`Select ${track.title}`}
                          className="w-4 h-4 rounded border-neutral-700 accent-cyan-500 cursor-pointer shrink-0"
                        />

                        <span className="w-6 text-right text-xs font-mono tabular-nums text-neutral-500 shrink-0">
                          {idx + 1}
                        </span>

                        {track.thumbnailUrl ? (
                          <img
                            src={track.thumbnailUrl}
                            alt=""
                            loading="lazy"
                            className="w-12 h-8 rounded object-cover bg-neutral-900 border border-neutral-800 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-8 rounded bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0">
                            <Youtube className="w-4 h-4 text-rose-500" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-sm font-semibold text-white truncate">
                              {track.title}
                            </span>
                            {isLoadedOnMaster && (
                              <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                                · On Master Deck
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-neutral-400 truncate mt-0.5 font-mono tabular-nums">
                            <span className="font-sans text-neutral-300">{track.artist}</span>
                            {' · '}
                            <span className="font-sans">{track.source === 'youtube' ? 'YouTube' : 'Spotify'}</span>
                            {' · '}
                            <span>{formatDuration(track.durationSec)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadTrackToMasterDeck(track)}
                          className="h-8 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-300 border border-neutral-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition cursor-pointer"
                          title="Cue directly onto Master Deck above"
                        >
                          <ArrowUpToLine className="w-3.5 h-3.5" />
                          <span>Load Next</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQueueSingleTrack(track)}
                          className="h-8 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition cursor-pointer"
                          title="Add to end of Live Queue"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Queue</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Clean Empty State */}
          {!isParsing && parsedTracks.length === 0 && !parseError && (
            <div className="py-10 px-4 text-center border border-dashed border-neutral-800 rounded-xl bg-neutral-950/60">
              <Youtube className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-neutral-200">
                Paste any public YouTube playlist or video link above
              </p>
              <p className="text-xs text-neutral-500 mt-1 max-w-md mx-auto">
                Supports Sing King Karaoke playlists, individual YouTube songs, and youtu.be share links. Click Load Next on any track to cue it into the Master Deck.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('presets')}
                className="mt-4 h-9 px-4 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-xs font-semibold transition cursor-pointer"
              >
                Browse Sing King Presets
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REAL SING KING PRESETS */}
      {activeTab === 'presets' && (
        <div className="space-y-3">
          <p className="text-xs text-neutral-400">
            Load real public Sing King Karaoke YouTube playlists in one click:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {QUICK_PRESETS.map((preset) => (
              <div
                key={preset.url}
                className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-[11px] font-semibold text-rose-400">{preset.sourceLabel}</p>
                  <h4 className="font-bold text-sm text-white mt-1">{preset.title}</h4>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">{preset.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setInputUrl(preset.url);
                    handleParseUrl(preset.url, preset.platform);
                  }}
                  disabled={isParsing}
                  className="h-9 px-3 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-cyan-300 border border-neutral-700 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <ListPlus className="w-3.5 h-3.5" />
                  <span>Load Real Playlist</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
