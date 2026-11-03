import React, { useState } from 'react';
import {
  RackPresetId,
  RackModuleId,
  RackModuleDefinition,
  RACK_MODULES,
  PRESET_RACKS,
} from '../types/rack';
import {
  SlidersHorizontal,
  Layers,
  CheckSquare,
  Square,
  Search,
  RotateCcw,
  Sparkles,
  ChevronRight,
  X,
  Plus,
  Trash2,
  Bookmark,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface RackSideMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activePreset: RackPresetId;
  mountedModuleIds: RackModuleId[];
  activeModuleId: string;
  onSelectModule: (moduleId: RackModuleId) => void;
  onToggleModule: (moduleId: RackModuleId) => void;
  onSelectPreset: (presetId: RackPresetId) => void;
  onMountAll: () => void;
  onClearRack: () => void;
}

export const RackSideMenu: React.FC<RackSideMenuProps> = ({
  isOpen,
  onClose,
  activePreset,
  mountedModuleIds,
  activeModuleId,
  onSelectModule,
  onToggleModule,
  onSelectPreset,
  onMountAll,
  onClearRack,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'all' | 'karaoke' | 'dj' | 'gameshow'>('all');

  if (!isOpen) return null;

  const filteredModules = RACK_MODULES.filter((m) => {
    if (activeCategoryFilter !== 'all' && m.category !== activeCategoryFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        m.name.toLowerCase().includes(q) ||
        m.shortName.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const categories = [
    { id: 'all', label: 'All Modals', count: RACK_MODULES.length },
    { id: 'karaoke', label: '🎤 Karaoke', count: RACK_MODULES.filter((m) => m.category === 'karaoke').length },
    { id: 'dj', label: '🎧 DJ & Audio', count: RACK_MODULES.filter((m) => m.category === 'dj').length },
    { id: 'gameshow', label: '🏆 Game Shows', count: RACK_MODULES.filter((m) => m.category === 'gameshow').length },
  ];

  return (
    <div className="fixed inset-0 z-50 flex animate-fadeIn">
      {/* Dimmed backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Slide-out Sidebar Drawer */}
      <div className="relative w-full max-w-md sm:max-w-lg bg-neutral-950 border-r border-neutral-800 h-full shadow-2xl flex flex-col z-10 animate-slideInLeft text-white">
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-800 bg-neutral-900/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-amber-500 flex items-center justify-center text-neutral-950 font-black shadow-lg shadow-cyan-500/20">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black font-display text-white">Modular Rack Builder</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  {mountedModuleIds.length} Mounted
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Choose preorganized host racks or check modals to mount your custom rack
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white transition cursor-pointer"
            title="Close Rack Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content scroll area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          {/* SECTION 1: PREORGANIZED RACK PRESETS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                Preorganized Host Racks
              </h4>
              <span className="text-[10px] text-neutral-500">1-Click Layouts</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {/* Karaoke Host Preset */}
              <button
                type="button"
                onClick={() => onSelectPreset('karaoke')}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer relative ${
                  activePreset === 'karaoke'
                    ? 'bg-gradient-to-br from-pink-950/60 to-purple-950/40 border-pink-500 text-white shadow-lg shadow-pink-500/20'
                    : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                }`}
              >
                <div className="text-xl mb-1">🎤</div>
                <div className="text-xs font-black truncate">Karaoke Host</div>
                <div className="text-[10px] text-neutral-400 mt-0.5 line-clamp-2">
                  Queue, Vault, Streaming, Wheel &amp; Contest
                </div>
                {activePreset === 'karaoke' && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-pink-400 animate-ping" />
                )}
              </button>

              {/* DJ & Sound Producer Preset */}
              <button
                type="button"
                onClick={() => onSelectPreset('dj')}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer relative ${
                  activePreset === 'dj'
                    ? 'bg-gradient-to-br from-cyan-950/60 to-blue-950/40 border-cyan-400 text-white shadow-lg shadow-cyan-500/20'
                    : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                }`}
              >
                <div className="text-xl mb-1">🎧</div>
                <div className="text-xs font-black truncate">DJ / Producer</div>
                <div className="text-[10px] text-neutral-400 mt-0.5 line-clamp-2">
                  Mixer, Pads, Streaming, Webcam &amp; MIDI
                </div>
                {activePreset === 'dj' && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                )}
              </button>

              {/* Game Show Host Preset */}
              <button
                type="button"
                onClick={() => onSelectPreset('gameshow')}
                className={`p-3 rounded-2xl border text-left transition cursor-pointer relative ${
                  activePreset === 'gameshow'
                    ? 'bg-gradient-to-br from-amber-950/60 to-orange-950/40 border-amber-400 text-white shadow-lg shadow-amber-500/20'
                    : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                }`}
              >
                <div className="text-xl mb-1">🏆</div>
                <div className="text-xs font-black truncate">Game Show</div>
                <div className="text-[10px] text-neutral-400 mt-0.5 line-clamp-2">
                  Speed Trap, Balloons, Bingo &amp; Trivia
                </div>
                {activePreset === 'gameshow' && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                )}
              </button>
            </div>

            {/* Custom Rack indicator */}
            {activePreset === 'custom' && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold">
                  <span>⭐</span> Custom User Rack Active ({mountedModuleIds.length} Modals Mounted)
                </span>
                <span className="text-[10px] font-mono text-neutral-400">Personalized</span>
              </div>
            )}
          </div>

          {/* SECTION 2: CHECKBOX MODAL SELECTION */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5 text-cyan-400" />
                Modal Checkbox Rack Library
              </h4>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={onMountAll}
                  className="text-[11px] text-cyan-400 hover:underline cursor-pointer"
                >
                  Mount All
                </button>
                <span className="text-neutral-600">•</span>
                <button
                  type="button"
                  onClick={onClearRack}
                  className="text-[11px] text-neutral-400 hover:text-rose-400 transition cursor-pointer"
                >
                  Clear Rack
                </button>
              </div>
            </div>

            {/* Search & Category Filter */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search modals (e.g., Mixer, Balloons, Queue, Speed Trap)..."
                  className="w-full bg-neutral-900 border border-neutral-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-neutral-500 outline-none focus:border-cyan-500"
                />
              </div>

              <div className="flex items-center gap-1 overflow-x-auto pb-1 text-xs">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategoryFilter(cat.id as any)}
                    className={`py-1 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition cursor-pointer ${
                      activeCategoryFilter === cat.id
                        ? 'bg-neutral-800 text-white border border-neutral-700'
                        : 'text-neutral-500 hover:text-neutral-300'
                    }`}
                  >
                    {cat.label} ({cat.count})
                  </button>
                ))}
              </div>
            </div>

            {/* Modals List with Checkboxes */}
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {filteredModules.map((module) => {
                const isMounted = mountedModuleIds.includes(module.id);
                const isActiveView = activeModuleId === module.id;

                return (
                  <div
                    key={module.id}
                    className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 group ${
                      isMounted
                        ? 'bg-neutral-900/90 border-neutral-800 hover:border-neutral-700'
                        : 'bg-neutral-950/40 border-neutral-900 opacity-60 hover:opacity-100'
                    }`}
                  >
                    {/* Checkbox & Module Details */}
                    <div
                      className="flex items-start gap-3 min-w-0 cursor-pointer flex-1"
                      onClick={() => onToggleModule(module.id)}
                    >
                      {/* Checkbox Box */}
                      <button
                        type="button"
                        aria-label={`Toggle ${module.name} in rack`}
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 border transition cursor-pointer ${
                          isMounted
                            ? 'bg-cyan-500 border-cyan-400 text-neutral-950'
                            : 'border-neutral-700 bg-neutral-900 hover:border-neutral-500'
                        }`}
                      >
                        {isMounted && <CheckSquare className="w-4 h-4 fill-current stroke-[2.5]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base">{module.emoji}</span>
                          <span className={`text-xs font-bold truncate ${isMounted ? 'text-white' : 'text-neutral-400'}`}>
                            {module.name}
                          </span>
                          {module.badge && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-neutral-800 text-amber-300 font-mono">
                              {module.badge}
                            </span>
                          )}
                          {isActiveView && (
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold uppercase">
                              Active View
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-1">
                          {module.description}
                        </p>
                      </div>
                    </div>

                    {/* Direct Navigate Button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (!isMounted) onToggleModule(module.id);
                        onSelectModule(module.id);
                        onClose();
                      }}
                      className="py-1 px-2.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer shrink-0"
                      title="Jump directly to this module"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3 h-3 text-cyan-400" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Drawer Footer Actions */}
        <div className="p-4 border-t border-neutral-800 bg-neutral-900/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-neutral-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Layout auto-saved locally</span>
          </div>

          <button
            onClick={onClose}
            className="py-2 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-amber-500 hover:from-cyan-400 hover:to-amber-400 text-neutral-950 font-black text-xs uppercase tracking-wider transition cursor-pointer shadow-md"
          >
            Apply &amp; Close Rack
          </button>
        </div>
      </div>
    </div>
  );
};
