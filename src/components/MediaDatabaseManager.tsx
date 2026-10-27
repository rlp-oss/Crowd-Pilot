import React, { useState, useEffect, useRef } from 'react';
import { MediaDatabase, MediaTrack, Playlist, TrackFormat, MediaSourceType, SongRequest } from '../types';
import {
  FolderSync,
  HardDrive,
  Cloud,
  FileMusic,
  Plus,
  RefreshCw,
  Search,
  Play,
  ListPlus,
  Sparkles,
  Music,
  Video,
  Disc,
  FolderOpen,
  CheckCircle2,
} from 'lucide-react';

interface MediaDatabaseManagerProps {
  onQueueTrack: (song: Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'>) => void;
}

const FORMAT_BADGES: Record<TrackFormat, { label: string; color: string; icon: React.ReactNode }> = {
  'cdg+mp3': { label: 'CDG+MP3', color: 'bg-purple-500/20 text-purple-300 border-purple-500/40', icon: <Disc className="w-3 h-3" /> },
  mp4: { label: 'MP4 Video', color: 'bg-rose-500/20 text-rose-300 border-rose-500/40', icon: <Video className="w-3 h-3" /> },
  mp3: { label: 'MP3 Track', color: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40', icon: <Music className="w-3 h-3" /> },
  wav: { label: 'WAV Master', color: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: <FileMusic className="w-3 h-3" /> },
};

export const MediaDatabaseManager: React.FC<MediaDatabaseManagerProps> = ({ onQueueTrack }) => {
  const [activeTab, setActiveTab] = useState<'databases' | 'tracks' | 'playlists'>('tracks');
  const [databases, setDatabases] = useState<MediaDatabase[]>([]);
  const [tracks, setTracks] = useState<MediaTrack[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [selectedFormat, setSelectedFormat] = useState<string>('all');
  const [selectedDbId, setSelectedDbId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Forms
  const [isNewDbModalOpen, setIsNewDbModalOpen] = useState(false);
  const [newDbName, setNewDbName] = useState('');
  const [newDbFolderUrl, setNewDbFolderUrl] = useState('');
  const [newDbSource, setNewDbSource] = useState<MediaSourceType>('local');
  const [syncStatus, setSyncStatus] = useState<string | null>(null);

  // Generator
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [genEra, setGenEra] = useState('all');
  const [genFormat, setGenFormat] = useState('all');
  const [genEnergy, setGenEnergy] = useState('Peak Party');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load databases, tracks, and playlists
  const fetchData = async () => {
    try {
      setLoading(true);
      const [dbRes, trackRes, plRes] = await Promise.all([
        fetch('/api/media/databases'),
        fetch('/api/media/tracks'),
        fetch('/api/playlists'),
      ]);
      const [dbData, trackData, plData] = await Promise.all([dbRes.json(), trackRes.json(), plRes.json()]);

      if (dbData.databases) setDatabases(dbData.databases);
      if (trackData.tracks) setTracks(trackData.tracks);
      if (plData.playlists) setPlaylists(plData.playlists);
    } catch (e) {
      console.error('Error fetching media data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Create new folder database
  const handleCreateDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDbName || !newDbFolderUrl) return;

    try {
      const res = await fetch('/api/media/databases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newDbName,
          folderUrl: newDbFolderUrl,
          source: newDbSource,
        }),
      });

      const data = await res.json();
      if (data.database) {
        setDatabases((prev) => [...prev, data.database]);
        setIsNewDbModalOpen(false);
        setNewDbName('');
        setNewDbFolderUrl('');
        setSyncStatus(`Database "${data.database.name}" connected!`);
        setTimeout(() => setSyncStatus(null), 3500);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Local folder picker using Directory Access API if supported
  const handlePickLocalDirectory = async () => {
    if ('showDirectoryPicker' in window) {
      try {
        const dirHandle = await (window as unknown as { showDirectoryPicker: () => Promise<{ name: string }> }).showDirectoryPicker();
        setNewDbSource('local');
        setNewDbName(dirHandle.name + ' (Local Library)');
        setNewDbFolderUrl(`local://${dirHandle.name}`);
      } catch (err) {
        console.warn('Directory picker cancelled or unsupported', err);
      }
    } else {
      fileInputRef.current?.click();
    }
  };

  // Sync / Rescan folder files
  const handleSyncDatabase = async (db: MediaDatabase) => {
    setSyncStatus(`Scanning "${db.name}" for MP3, CDG, MP4, WAV files...`);
    try {
      // Simulate/populate scanned media track files for this folder URL
      const sampleNewTracks: Partial<MediaTrack>[] = [
        { title: 'Rolling in the Deep', artist: 'Adele', format: 'cdg+mp3', key: 'C Min', bpm: 105, genre: 'Soul / Pop', era: '2010s', durationSec: 228 },
        { title: 'Wonderwall', artist: 'Oasis', format: 'mp4', key: 'F# Min', bpm: 87, genre: 'Britpop', era: '90s', durationSec: 258 },
        { title: 'Yeah!', artist: 'Usher ft. Lil Jon', format: 'mp3', key: 'G Maj', bpm: 105, genre: 'Hip-Hop', era: '2000s', durationSec: 250 },
        { title: 'Sweet Caroline', artist: 'Neil Diamond', format: 'wav', key: 'B Maj', bpm: 126, genre: 'Sing-Along', era: '70s', durationSec: 201 },
      ];

      const res = await fetch('/api/media/scan-folder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ databaseId: db.id, tracks: sampleNewTracks }),
      });
      const data = await res.json();
      if (data.database) {
        setSyncStatus(`Sync complete! Added ${data.addedCount} new tracks to ${db.name}`);
        fetchData();
        setTimeout(() => setSyncStatus(null), 3500);
      }
    } catch {
      setSyncStatus('Folder sync encountered an error');
    }
  };

  // Smart Playlist Generator
  const handleGeneratePlaylist = async () => {
    try {
      const res = await fetch('/api/playlists/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          era: genEra,
          format: genFormat,
          energyLevel: genEnergy,
          count: 5,
        }),
      });
      const data = await res.json();
      if (data.playlist) {
        setPlaylists((prev) => [data.playlist, ...prev]);
        setIsGeneratorOpen(false);
        setActiveTab('playlists');
        setSyncStatus(`Generated playlist "${data.playlist.name}"!`);
        setTimeout(() => setSyncStatus(null), 3500);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // 1-Click Queue Track to Live Karaoke
  const handleSendToLiveQueue = (track: MediaTrack) => {
    onQueueTrack({
      songTitle: track.title,
      artist: track.artist,
      genre: track.genre,
      era: track.era,
      singerName: 'DJ Vault Selection',
      keyShift: 0,
      notes: `Source: ${track.format.toUpperCase()} (${track.folderUrl})`,
    });
    setSyncStatus(`Queued "${track.title}" to Live Stage!`);
    setTimeout(() => setSyncStatus(null), 3000);
  };

  // Filtered tracks
  const filteredTracks = tracks.filter((t) => {
    if (selectedFormat !== 'all' && t.format !== selectedFormat) return false;
    if (selectedDbId !== 'all' && t.databaseId !== selectedDbId) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q) ||
        (t.key && t.key.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-5 md:p-6 shadow-2xl space-y-5">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20">
            <FolderSync className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-black text-white font-display">
              Media Vault &amp; Track Database
            </h2>
            <p className="text-xs text-neutral-400">
              Folder Syncing for MP3, CDG+MP3, MP4, WAV • Google Drive &amp; Local Storage
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsNewDbModalOpen(true)}
            className="py-2 px-3.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 border border-neutral-700 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-cyan-400" /> Connect Folder URL
          </button>
          <button
            onClick={() => setIsGeneratorOpen(true)}
            className="py-2 px-3.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-fuchsia-600/20 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Smart Playlist Generator
          </button>
        </div>
      </div>

      {/* Sync Status Banner */}
      {syncStatus && (
        <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{syncStatus}</span>
        </div>
      )}

      {/* TABS */}
      <div className="flex items-center gap-2 border-b border-neutral-800 pb-3">
        <button
          onClick={() => setActiveTab('tracks')}
          className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
            activeTab === 'tracks'
              ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <FileMusic className="w-3.5 h-3.5 text-cyan-400" /> Track Archive ({tracks.length})
        </button>
        <button
          onClick={() => setActiveTab('databases')}
          className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
            activeTab === 'databases'
              ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <HardDrive className="w-3.5 h-3.5 text-amber-400" /> Connected Folders ({databases.length})
        </button>
        <button
          onClick={() => setActiveTab('playlists')}
          className={`py-1.5 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
            activeTab === 'playlists'
              ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
              : 'text-neutral-400 hover:text-white'
          }`}
        >
          <ListPlus className="w-3.5 h-3.5 text-fuchsia-400" /> Playlists ({playlists.length})
        </button>
      </div>

      {/* TAB 1: TRACKS ARCHIVE */}
      {activeTab === 'tracks' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-neutral-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by song, artist, key, genre..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All Formats (MP3, CDG, MP4, WAV)</option>
                <option value="cdg+mp3">CDG+MP3 (Karaoke)</option>
                <option value="mp4">MP4 (Video Karaoke)</option>
                <option value="mp3">MP3 (Audio Tracks)</option>
                <option value="wav">WAV (Lossless Masters)</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={selectedDbId}
                onChange={(e) => setSelectedDbId(e.target.value)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-300 focus:outline-none focus:border-cyan-500"
              >
                <option value="all">All Connected Folders</option>
                {databases.map((db) => (
                  <option key={db.id} value={db.id}>
                    {db.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Tracks List */}
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {filteredTracks.map((track) => {
              const badge = FORMAT_BADGES[track.format] || FORMAT_BADGES.mp3;
              return (
                <div
                  key={track.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 hover:border-neutral-700 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 shrink-0 ${badge.color}`}
                    >
                      {badge.icon}
                      {badge.label}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white truncate">{track.title}</span>
                        {track.key && (
                          <span className="text-[10px] px-1.5 py-0.2 bg-neutral-800 text-amber-300 rounded">
                            {track.key}
                          </span>
                        )}
                        {track.bpm && (
                          <span className="text-[10px] px-1.5 py-0.2 bg-neutral-800 text-neutral-400 rounded">
                            {track.bpm} BPM
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-neutral-400 truncate">
                        <span className="text-neutral-300 font-medium">{track.artist}</span>
                        <span>•</span>
                        <span className="text-neutral-500 text-[11px] truncate">
                          {track.folderUrl}/{track.filePath}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-neutral-400 hidden sm:inline">
                      {Math.floor(track.durationSec / 60)}:{(track.durationSec % 60).toString().padStart(2, '0')}
                    </span>
                    <button
                      onClick={() => handleSendToLiveQueue(track)}
                      className="py-1.5 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1 shadow-sm transition active:scale-95 cursor-pointer"
                      title="Queue track straight to Live Karaoke Stage"
                    >
                      <Play className="w-3 h-3 fill-current" /> Queue to Stage
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CONNECTED FOLDERS & DATABASES */}
      {activeTab === 'databases' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {databases.map((db) => (
            <div
              key={db.id}
              className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {db.source === 'gdrive' ? (
                    <Cloud className="w-5 h-5 text-blue-400" />
                  ) : (
                    <HardDrive className="w-5 h-5 text-amber-400" />
                  )}
                  <h4 className="font-bold text-sm text-white">{db.name}</h4>
                </div>
                <button
                  onClick={() => handleSyncDatabase(db)}
                  className="py-1 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-[11px] font-semibold flex items-center gap-1 border border-neutral-700 transition cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 text-cyan-400" /> Rescan Folder
                </button>
              </div>

              <div className="p-2 rounded-xl bg-neutral-900 border border-neutral-800/80 text-[11px] font-mono text-neutral-400 truncate">
                {db.folderUrl}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-300">
                  {db.trackCount} Total Tracks
                </span>
                <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-300 border border-purple-500/20">
                  {db.formatCounts['cdg+mp3']} CDG
                </span>
                <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-300 border border-rose-500/20">
                  {db.formatCounts.mp4} MP4
                </span>
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  {db.formatCounts.mp3} MP3
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  {db.formatCounts.wav} WAV
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: PLAYLIST BUILDER */}
      {activeTab === 'playlists' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {playlists.map((pl) => (
              <div
                key={pl.id}
                className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-white">{pl.name}</h4>
                  <span className="text-xs font-mono text-fuchsia-400">{pl.trackIds.length} Tracks</span>
                </div>
                <p className="text-xs text-neutral-400">{pl.description}</p>
                {pl.tags && (
                  <div className="flex items-center gap-1.5">
                    {pl.tags.map((tag) => (
                      <span key={tag} className="px-2 py-0.5 rounded bg-neutral-800 text-[10px] text-neutral-400">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="pt-2 border-t border-neutral-800 flex items-center justify-between">
                  <span className="text-[11px] text-neutral-500">Est. Duration: ~{pl.targetDurationMin || 15} mins</span>
                  <button
                    onClick={() => {
                      pl.trackIds.forEach((tId) => {
                        const tr = tracks.find((t) => t.id === tId);
                        if (tr) handleSendToLiveQueue(tr);
                      });
                    }}
                    className="py-1 px-3 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" /> Send All to Queue
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: CONNECT NEW FOLDER / GOOGLE DRIVE */}
      {isNewDbModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
          <div className="relative w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl text-white space-y-4">
            <h3 className="text-lg font-bold font-display">Connect Storage Folder URL</h3>
            <p className="text-xs text-neutral-400">
              Reference local directories, NAS paths, or Google Drive shared folder URLs.
            </p>

            <form onSubmit={handleCreateDatabase} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Database Name</label>
                <input
                  type="text"
                  required
                  value={newDbName}
                  onChange={(e) => setNewDbName(e.target.value)}
                  placeholder="e.g. 90s CDG Karaoke Collection"
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Storage Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewDbSource('local')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      newDbSource === 'local'
                        ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                    }`}
                  >
                    <HardDrive className="w-3.5 h-3.5" /> Local Folder / NAS
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewDbSource('gdrive')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      newDbSource === 'gdrive'
                        ? 'border-blue-500 bg-blue-500/20 text-blue-300'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-400'
                    }`}
                  >
                    <Cloud className="w-3.5 h-3.5" /> Google Drive Link
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-neutral-300">
                    Folder URL or Path Reference
                  </label>
                  {newDbSource === 'local' && (
                    <button
                      type="button"
                      onClick={handlePickLocalDirectory}
                      className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1"
                    >
                      <FolderOpen className="w-3 h-3" /> Browse System
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={newDbFolderUrl}
                  onChange={(e) => setNewDbFolderUrl(e.target.value)}
                  placeholder={
                    newDbSource === 'gdrive'
                      ? 'https://drive.google.com/drive/folders/YOUR_FOLDER_ID'
                      : 'C:/Karaoke/Collection/ or file:///Volumes/Audio'
                  }
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsNewDbModalOpen(false)}
                  className="py-2 px-3 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition"
                >
                  Connect &amp; Create Database
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SMART PLAYLIST GENERATOR */}
      {isGeneratorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
          <div className="relative w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl text-white space-y-4">
            <h3 className="text-lg font-bold font-display flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-fuchsia-400" /> Smart Playlist Generator
            </h3>
            <p className="text-xs text-neutral-400">
              Instantly compile curated sets matching the crowd demographic, format, and energy.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Target Era Demographic</label>
                <select
                  value={genEra}
                  onChange={(e) => setGenEra(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="all">All Eras Combined</option>
                  <option value="70s">70s Rock &amp; Disco</option>
                  <option value="80s">80s Power Pop &amp; Hair Metal</option>
                  <option value="90s">90s Singalongs &amp; Boy Bands</option>
                  <option value="2000s">2000s Y2K Pop &amp; Indie Rock</option>
                  <option value="2020s">2020s TikTok Viral Chart Toppers</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Format Filter</label>
                <select
                  value={genFormat}
                  onChange={(e) => setGenFormat(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="all">Any Format (CDG, MP4, MP3, WAV)</option>
                  <option value="cdg+mp3">CDG+MP3 Karaoke Only</option>
                  <option value="mp4">MP4 Video Karaoke Only</option>
                  <option value="mp3">MP3 Instrumental Only</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Energy Vibe</label>
                <select
                  value={genEnergy}
                  onChange={(e) => setGenEnergy(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Peak Party">🔥 Peak Party &amp; Jumpers</option>
                  <option value="Crowd Singalong">🎤 Big Crowd Singalongs</option>
                  <option value="Warmup">🍸 Smooth Warmup &amp; Chill</option>
                  <option value="Late Night">🌙 Late Night Deep Cuts</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsGeneratorOpen(false)}
                  className="py-2 px-3 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGeneratePlaylist}
                  className="py-2 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white text-xs font-bold transition"
                >
                  Generate Playlist Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" multiple className="hidden" />
    </div>
  );
};
