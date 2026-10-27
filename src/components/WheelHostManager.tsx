import React, { useState } from 'react';
import { WheelGameState, WheelPrizeTier, WheelWinner, RoomState } from '../types';
import { SingerWheel } from './SingerWheel';
import { Trophy, Sparkles, RefreshCw, Play, RotateCcw, Award, Users, AlertCircle, CheckCircle, Gift, Flame } from 'lucide-react';

interface WheelHostManagerProps {
  wheelState: WheelGameState;
  songQueue: RoomState['songQueue'];
  currentSong: RoomState['currentSong'];
  onStartWheelGame: (roundNumber?: number) => void;
  onChooseSpinner: (singerId?: string) => void;
  onSpinWheel: (initiatedBy: string) => void;
  onResetWheelGame: (resetNightWinners?: boolean) => void;
  onUpdatePrizes?: (prizeLadder: WheelPrizeTier[]) => void;
}

export const WheelHostManager: React.FC<WheelHostManagerProps> = ({
  wheelState,
  songQueue,
  currentSong,
  onStartWheelGame,
  onChooseSpinner,
  onSpinWheel,
  onResetWheelGame,
}) => {
  const { status, roundNumber, totalRounds, currentPrize, prizeLadder, chosenSpinner, nightWinners, candidates } = wheelState;
  const [selectedRoundToStart, setSelectedRoundToStart] = useState<number>(roundNumber || 1);

  const isSpinning = status === 'spinning';

  // Singers currently in the cue
  const cueSingers = [
    ...(currentSong ? [{ id: currentSong.singerId, name: currentSong.singerName, song: currentSong.songTitle, current: true }] : []),
    ...songQueue.map((s) => ({ id: s.singerId, name: s.singerName, song: s.songTitle, current: false })),
  ];

  return (
    <div className="space-y-6">
      {/* HEADER BANNER */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-950/80 via-neutral-900 to-fuchsia-950/80 border-2 border-amber-500/50 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="px-3 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Live Performer Game
            </span>
            <span className="px-3 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-xs font-bold uppercase tracking-wider">
              1 Win Per Person Tonight
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white font-display flex items-center gap-2">
            🎡 SINGER FORTUNE WHEEL
          </h2>
          <p className="text-xs md:text-sm text-neutral-300 mt-1 max-w-2xl">
            Randomly picks a singer in the cue to spin for escalating progressive prizes. The first winner receives the smallest prize, and the value increases as the night goes on to the top prize on the final spin!
          </p>
        </div>

        {/* PRIMARY HOST ACTION BUTTONS */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => onStartWheelGame(roundNumber)}
            disabled={isSpinning}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 text-neutral-950 font-black text-sm uppercase tracking-wider shadow-lg shadow-amber-500/25 transition cursor-pointer flex items-center gap-2 active:scale-95"
          >
            <Play className="w-4 h-4 fill-current" />
            {status === 'idle' ? 'Launch Wheel Round' : 'Reroll Cue Spinner'}
          </button>

          <button
            onClick={() => onSpinWheel('host_override')}
            disabled={isSpinning || status !== 'waiting_for_spin'}
            className="px-4 py-3 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-pink-600 hover:from-fuchsia-500 hover:to-pink-500 disabled:opacity-40 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg transition cursor-pointer flex items-center gap-1.5 active:scale-95"
            title="Force spin if the chosen singer is on stage or slow to respond"
          >
            <Flame className="w-4 h-4 text-amber-300" />
            Host Force Spin
          </button>

          <button
            onClick={() => onResetWheelGame(false)}
            disabled={isSpinning}
            className="p-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition cursor-pointer"
            title="Reset Wheel to Idle"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* MAIN TWO-COLUMN DECK */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: LIVE WHEEL & CHOSEN SPINNER STATUS */}
        <div className="lg:col-span-7 bg-neutral-900/90 border border-neutral-800 rounded-3xl p-6 shadow-xl flex flex-col items-center">
          <div className="w-full flex items-center justify-between pb-4 mb-4 border-b border-neutral-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-neutral-200">
                Live Wheel Broadcast Preview
              </h3>
            </div>
            <span className="text-xs font-mono text-amber-400 font-bold">
              STATUS: <span className="uppercase text-white">{status.replace('_', ' ')}</span>
            </span>
          </div>

          {/* SINGER WHEEL COMPONENT */}
          <SingerWheel
            wheelState={wheelState}
            onSpin={() => onSpinWheel('host_deck')}
            canSpin={status === 'waiting_for_spin'}
            isHostOverride={true}
            size="lg"
            showPrizeBanner={true}
          />

          {/* CHOSEN SPINNER CARD */}
          {chosenSpinner && (
            <div className="w-full mt-6 p-4 rounded-2xl bg-purple-950/40 border border-purple-500/40 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-fuchsia-500 flex items-center justify-center text-xl shadow-lg">
                  🎤
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-300 block">
                    Active Spinner Chosen From Cue
                  </span>
                  <h4 className="text-base font-extrabold text-white">{chosenSpinner.singerName}</h4>
                  <p className="text-xs text-neutral-400">
                    Notified on phone via audio alert & popup banner
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onChooseSpinner()}
                  disabled={isSpinning}
                  className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold transition cursor-pointer"
                >
                  Pick Someone Else
                </button>
                <button
                  onClick={() => onSpinWheel('host_deck')}
                  disabled={isSpinning || status !== 'waiting_for_spin'}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-black uppercase tracking-wider transition cursor-pointer active:scale-95 shadow-md shadow-amber-500/20"
                >
                  Spin Now
                </button>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: PROGRESSIVE PRIZE LADDER & NIGHT'S WINNERS */}
        <div className="lg:col-span-5 space-y-6">
          {/* PROGRESSIVE PRIZE LADDER */}
          <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                  Progressive Prize Ladder
                </h3>
              </div>
              <span className="text-[10px] font-mono text-neutral-400 uppercase">
                Values Increase Night-Long
              </span>
            </div>

            <div className="space-y-2.5">
              {prizeLadder.map((tier) => {
                const isCurrent = roundNumber === tier.tierNumber;
                const isPassed = roundNumber > tier.tierNumber;
                const isFinal = tier.tierNumber === totalRounds;

                return (
                  <div
                    key={tier.tierNumber}
                    className={`p-3 rounded-2xl border transition ${
                      isCurrent
                        ? 'bg-gradient-to-r from-amber-500/20 via-purple-950/40 to-amber-500/20 border-amber-500/80 shadow-md shadow-amber-500/10'
                        : isPassed
                        ? 'bg-neutral-950/40 border-neutral-800/60 opacity-60'
                        : 'bg-neutral-950/70 border-neutral-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0">{tier.icon}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-white truncate">
                              Round {tier.tierNumber}: {tier.name}
                            </span>
                            {isFinal && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-black text-[9px] font-black uppercase">
                                Top Prize
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-neutral-400 truncate">{tier.description}</p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs font-black text-amber-400 block">{tier.valueEstimate}</span>
                        {isCurrent ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/30 text-amber-300 text-[9px] font-black uppercase animate-pulse">
                            Active Spin
                          </span>
                        ) : isPassed ? (
                          <span className="text-[9px] font-bold text-neutral-400">Awarded</span>
                        ) : (
                          <span className="text-[9px] font-bold text-neutral-500">Upcoming</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TONIGHT'S WHEEL WINNERS (ONE WIN PER PERSON TONIGHT) */}
          <div className="bg-neutral-900/90 border border-neutral-800 rounded-3xl p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3 pb-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
                  Tonight's Winners ({nightWinners.length})
                </h3>
              </div>
              {nightWinners.length > 0 && (
                <button
                  onClick={() => onResetWheelGame(true)}
                  className="text-[10px] text-rose-400 hover:text-rose-300 font-bold uppercase transition cursor-pointer"
                  title="Clear night's winners list for a new event"
                >
                  Reset Night
                </button>
              )}
            </div>

            {nightWinners.length === 0 ? (
              <div className="text-center py-6 text-neutral-500 text-xs">
                <Gift className="w-6 h-6 mx-auto mb-1.5 opacity-40" />
                No winners crowned yet tonight! Launch Round 1 to award the first prize.
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {nightWinners.map((winner, idx) => (
                  <div
                    key={winner.id || idx}
                    className="p-3 rounded-2xl bg-neutral-950 border border-neutral-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg">{winner.prizeIcon}</span>
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-white block truncate">
                          {winner.singerName}
                        </span>
                        <span className="text-[10px] text-emerald-400 font-semibold truncate block">
                          Round {winner.roundNumber}: {winner.prizeName}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-mono font-bold text-amber-400">
                        {winner.prizeValue}
                      </span>
                      <span className="text-[9px] text-neutral-500 block">
                        {new Date(winner.wonAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
