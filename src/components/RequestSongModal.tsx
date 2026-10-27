import React, { useState } from 'react';
import { KARAOKE_CATALOG, CatalogSong } from '../data/karaokeCatalog';
import { X, Search, Music2, Mic2, Plus, Sparkles } from 'lucide-react';
import { SongRequest } from '../types';

interface RequestSongModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmitSong: (song: Omit<SongRequest, 'id' | 'upvotes' | 'upvotedBy' | 'status' | 'requestedAt'>) => void;
  defaultSingerName?: string;
  defaultSingerId?: string;
}

export const RequestSongModal: React.FC<RequestSongModalProps> = ({
  isOpen,
  onClose,
  onSubmitSong,
  defaultSingerName = '',
  defaultSingerId = '',
}) => {
  const [activeTab, setActiveTab] = useState<'catalog' | 'custom'>('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [singerName, setSingerName] = useState(defaultSingerName || 'Karaoke Fan');
  const [customTitle, setCustomTitle] = useState('');
  const [customArtist, setCustomArtist] = useState('');
  const [genre, setGenre] = useState('Pop');
  const [era, setEra] = useState('2000s');
  const [keyShift, setKeyShift] = useState(0);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const filteredCatalog = KARAOKE_CATALOG.filter(
    (item) =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.artist.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.genre.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectCatalogSong = (item: CatalogSong) => {
    onSubmitSong({
      songTitle: item.title,
      artist: item.artist,
      genre: item.genre,
      era: item.era,
      singerName: singerName.trim() || 'Karaoke Star',
      singerId: defaultSingerId,
      keyShift,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle || !customArtist) return;

    onSubmitSong({
      songTitle: customTitle.trim(),
      artist: customArtist.trim(),
      genre,
      era,
      singerName: singerName.trim() || 'Karaoke Star',
      singerId: defaultSingerId,
      keyShift,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="relative w-full max-w-xl bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl text-white max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-fuchsia-600/20 border border-fuchsia-500/30 flex items-center justify-center text-fuchsia-400">
              <Mic2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-display">Request a Karaoke Song</h2>
              <p className="text-xs text-neutral-400">Join the live queue and get ready to sing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-white p-2 rounded-full hover:bg-neutral-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Singer Name & Key Adjustments Bar */}
        <div className="py-4 border-b border-neutral-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-neutral-300 mb-1">Your Performer Alias</label>
            <input
              type="text"
              value={singerName}
              onChange={(e) => setSingerName(e.target.value)}
              placeholder="e.g. Jamie Rocket"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-fuchsia-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-neutral-300 mb-1">
              Key Pitch Shift: <span className="text-fuchsia-400 font-mono">{keyShift > 0 ? `+${keyShift}` : keyShift} Semitones</span>
            </label>
            <div className="flex items-center gap-1.5 bg-neutral-950 border border-neutral-800 rounded-xl p-1">
              {[-3, -2, -1, 0, 1, 2, 3].map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setKeyShift(step)}
                  className={`flex-1 py-1 rounded-lg font-mono text-[11px] font-bold transition ${
                    keyShift === step
                      ? 'bg-fuchsia-600 text-white shadow-sm'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {step > 0 ? `+${step}` : step}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tabs: Catalog vs Custom */}
        <div className="flex items-center gap-2 pt-3 pb-2">
          <button
            onClick={() => setActiveTab('catalog')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'catalog'
                ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Music2 className="w-3.5 h-3.5 text-fuchsia-400" /> Browse Hit Catalog
          </button>
          <button
            onClick={() => setActiveTab('custom')}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'custom'
                ? 'bg-neutral-800 text-white border border-neutral-700 shadow-sm'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" /> Custom Song Entry
          </button>
        </div>

        {/* Catalog Tab */}
        {activeTab === 'catalog' ? (
          <div className="flex-1 flex flex-col min-h-0 pt-2">
            <div className="relative mb-3">
              <Search className="w-4 h-4 absolute left-3 top-3 text-neutral-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, artist, genre..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-fuchsia-500"
              />
            </div>

            <div className="overflow-y-auto space-y-2 pr-1 flex-1">
              {filteredCatalog.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectCatalogSong(item)}
                  className="flex items-center justify-between p-3 rounded-xl bg-neutral-950/70 border border-neutral-800 hover:border-fuchsia-500/50 hover:bg-neutral-800/50 cursor-pointer transition group"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white group-hover:text-fuchsia-300 transition">
                        {item.title}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-neutral-800 text-neutral-400">
                        {item.era}
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400">{item.artist} • <span className="text-neutral-500">{item.genre}</span></p>
                    <p className="text-[11px] text-neutral-500 italic mt-0.5 truncate">{item.lyricsHook}</p>
                  </div>

                  <button
                    type="button"
                    className="shrink-0 px-3 py-1.5 rounded-xl bg-fuchsia-600/20 group-hover:bg-fuchsia-600 text-fuchsia-300 group-hover:text-white text-xs font-semibold transition"
                  >
                    Request
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Custom Song Entry */
          <form onSubmit={handleCustomSubmit} className="space-y-3 pt-2">
            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Song Title *</label>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g. Uptown Funk"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-fuchsia-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Artist / Band *</label>
              <input
                type="text"
                required
                value={customArtist}
                onChange={(e) => setCustomArtist(e.target.value)}
                placeholder="e.g. Bruno Mars"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-fuchsia-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Genre</label>
                <select
                  value={genre}
                  onChange={(e) => setGenre(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="Pop">Pop</option>
                  <option value="Rock">Rock</option>
                  <option value="Hip-Hop">Hip-Hop / R&amp;B</option>
                  <option value="Country">Country</option>
                  <option value="Latin">Latin / Reggaeton</option>
                  <option value="Disco / Dance">Disco / Dance</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1">Era</label>
                <select
                  value={era}
                  onChange={(e) => setEra(e.target.value)}
                  className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                >
                  <option value="70s">70s</option>
                  <option value="80s">80s</option>
                  <option value="90s">90s</option>
                  <option value="2000s">2000s</option>
                  <option value="2010s">2010s</option>
                  <option value="2020s">2020s</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-300 mb-1">Special Notes for the DJ Host (Optional)</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Please bring out the second microphone for a duet!"
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-fuchsia-500"
              />
            </div>

            <button
              type="submit"
              className="w-full mt-3 py-2.5 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white font-bold text-xs shadow-lg shadow-fuchsia-600/30 transition cursor-pointer"
            >
              Submit Custom Song Request
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
