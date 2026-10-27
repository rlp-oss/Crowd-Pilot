import React from 'react';
import { SingerProfile } from '../types';
import { X, Trophy, Users, Eye, Mic2, Star, Flame, CheckCircle2, Heart } from 'lucide-react';

interface SingerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: SingerProfile | null;
  currentUserId?: string;
  onToggleFollow?: (singerId: string) => void;
}

export const SingerProfileModal: React.FC<SingerProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  currentUserId = '',
  onToggleFollow,
}) => {
  if (!isOpen || !profile) return null;

  const isFollowing = profile.followers.includes(currentUserId);
  const totalUpvotes = profile.performances.reduce((acc, p) => acc + p.upvotes, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl text-white max-h-[90vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-neutral-400 hover:text-white p-2 rounded-full hover:bg-neutral-800 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Singer Header Card */}
        <div className="flex items-center gap-4 pb-5 border-b border-neutral-800">
          <div
            className={`w-16 h-16 rounded-2xl bg-gradient-to-tr ${
              profile.avatarColor || 'from-fuchsia-600 to-amber-500'
            } flex items-center justify-center text-white text-xl font-black shadow-lg shadow-fuchsia-600/30 shrink-0`}
          >
            {profile.username.slice(0, 2).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white font-display truncate">{profile.username}</h2>
              {profile.visitsCount >= 10 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold">
                  👑 VIP SINGER
                </span>
              )}
            </div>

            {/* Visits & Followers Stats */}
            <div className="flex items-center gap-3 mt-1.5 text-xs text-neutral-400">
              <span className="flex items-center gap-1 text-cyan-400">
                <Eye className="w-3.5 h-3.5" />
                <strong>{profile.visitsCount}</strong> Profile Visits
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-fuchsia-400">
                <Users className="w-3.5 h-3.5" />
                <strong>{profile.followersCount}</strong> Followers
              </span>
            </div>
          </div>

          {/* Follow Button */}
          {onToggleFollow && currentUserId !== profile.id && (
            <button
              onClick={() => onToggleFollow(profile.id)}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 transition active:scale-95 cursor-pointer ${
                isFollowing
                  ? 'bg-fuchsia-600/20 border border-fuchsia-500 text-fuchsia-300'
                  : 'bg-fuchsia-600 hover:bg-fuchsia-500 text-white shadow-md'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFollowing ? 'fill-current text-fuchsia-400' : ''}`} />
              <span>{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto space-y-5 pt-4 pr-1 flex-1">
          {/* BADGES SHOWCASE */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" /> Unlockable Follower &amp; Visit Badges ({profile.badges.length})
              </h3>
              <span className="text-[10px] text-neutral-500">Earned via venue visits &amp; performances</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {profile.badges.map((badge) => (
                <div
                  key={badge.id}
                  className="p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center gap-2.5"
                >
                  <span className="text-2xl">{badge.icon}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs text-white truncate">{badge.name}</span>
                      <span
                        className={`text-[9px] uppercase font-bold px-1 rounded ${
                          badge.tier === 'platinum'
                            ? 'bg-purple-500/20 text-purple-300'
                            : badge.tier === 'gold'
                            ? 'bg-amber-400/20 text-amber-300'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {badge.tier}
                      </span>
                    </div>
                    <p className="text-[10px] text-neutral-400 leading-tight mt-0.5">{badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SINGER PERFORMANCE HISTORY */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1">
                <Mic2 className="w-3.5 h-3.5 text-fuchsia-400" /> Performance History ({profile.performances.length} Songs, {totalUpvotes} Upvotes)
              </h3>
            </div>

            {profile.performances.length === 0 ? (
              <div className="p-4 rounded-xl bg-neutral-950 text-center text-xs text-neutral-500">
                No performances logged yet. Next completed song will be archived here!
              </div>
            ) : (
              <div className="space-y-2">
                {profile.performances.map((perf) => (
                  <div
                    key={perf.id}
                    className="p-3 rounded-xl bg-neutral-950/80 border border-neutral-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-xs text-white block truncate">{perf.songTitle}</span>
                      <span className="text-[11px] text-neutral-400">
                        {perf.artist} {perf.genre && `• ${perf.genre}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 text-xs">
                      {perf.keyShift !== 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-neutral-800 text-[10px] text-neutral-400 font-mono">
                          Key: {perf.keyShift > 0 ? `+${perf.keyShift}` : perf.keyShift}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-md bg-fuchsia-500/10 border border-fuchsia-500/20 text-fuchsia-300 font-semibold text-[11px] flex items-center gap-1">
                        <Star className="w-3 h-3 fill-current text-fuchsia-400" /> {perf.upvotes}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
