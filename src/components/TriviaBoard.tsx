import React, { useEffect, useState } from 'react';
import { TriviaState, TriviaTopic, EraTarget, PlayerScore } from '../types';
import { Timer, Award, CheckCircle, XCircle, Sparkles, HelpCircle, Flame, Play } from 'lucide-react';
import { soundEngine } from '../utils/audio';
import { TriviaStandingsOverlay } from './TriviaStandingsOverlay';
import { useCachedTriviaPack } from '../hooks/useCachedAssets';

interface TriviaBoardProps {
  triviaState: TriviaState;
  leaderboard?: PlayerScore[];
  currentUserId?: string;
  isHost?: boolean;
  selectedAnswerIndex?: number;
  onSelectAnswer?: (index: number, timeElapsedMs: number) => void;
  onStartQuestion?: (topic?: TriviaTopic, era?: EraTarget, questionId?: string) => void;
  onRevealAnswer?: () => void;
  onNextRound?: () => void;
  onResetTrivia?: () => void;
  crowdEraFilter?: EraTarget;
  onEraFilterChange?: (era: EraTarget) => void;
}

const TOPIC_LABELS: Record<TriviaTopic, { label: string; icon: string; color: string }> = {
  music: { label: 'Music Hits', icon: '🎵', color: 'from-pink-500 to-rose-600' },
  movies: { label: 'Movies & Cinema', icon: '🎬', color: 'from-amber-500 to-orange-600' },
  pop_trivia: { label: 'Pop Culture', icon: '⚡', color: 'from-purple-500 to-indigo-600' },
  netflix_series: { label: 'Netflix Shows', icon: '🍿', color: 'from-red-600 to-rose-700' },
  tv_series: { label: 'Iconic TV', icon: '📺', color: 'from-cyan-500 to-blue-600' },
  eras: { label: 'Era Decades', icon: '⏳', color: 'from-emerald-500 to-teal-600' },
};

const ERA_LABELS: Record<EraTarget, string> = {
  all: 'All Eras',
  '70s_80s': '70s & 80s Classics',
  '90s_00s': '90s & 2000s Millennials',
  '2010s_2020s': '2010s & 2020s Gen-Z',
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export const TriviaBoard: React.FC<TriviaBoardProps> = ({
  triviaState,
  leaderboard = [],
  currentUserId,
  isHost = false,
  selectedAnswerIndex,
  onSelectAnswer,
  onStartQuestion,
  onRevealAnswer,
  onNextRound,
  onResetTrivia,
  crowdEraFilter = 'all',
  onEraFilterChange,
}) => {
  const { currentQuestion, status, roundNumber, totalRounds, endsAt, durationSec, answersCount, answersDistribution } =
    triviaState;

  const [timeLeft, setTimeLeft] = useState<number>(durationSec || 15);
  const [selectedTopic, setSelectedTopic] = useState<TriviaTopic>('music');
  const { questions: cachedTopicQuestions, topicsMeta, erasMeta } = useCachedTriviaPack(selectedTopic, crowdEraFilter);

  useEffect(() => {
    if (status !== 'round_active') {
      if (status === 'idle') setTimeLeft(durationSec || 15);
      return;
    }

    const interval = setInterval(() => {
      const remainingMs = Math.max(0, endsAt - Date.now());
      const remainingSec = Math.ceil(remainingMs / 1000);
      setTimeLeft(remainingSec);

      if (remainingSec <= 5 && remainingSec > 0) {
        soundEngine.play('clock');
      }

      if (remainingSec <= 0) {
        clearInterval(interval);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [status, endsAt, durationSec]);

  const handleOptionClick = (idx: number) => {
    if (selectedAnswerIndex !== undefined) return;

    // If idle, launch question first if available or answer directly
    if (status === 'idle' && onStartQuestion) {
      onStartQuestion(selectedTopic, crowdEraFilter, currentQuestion?.id);
    }

    const elapsed = Math.max(0, Date.now() - (triviaState.startedAt || Date.now()));
    if (onSelectAnswer) {
      onSelectAnswer(idx, elapsed);
    }
  };

  const progressPercent = durationSec > 0 ? Math.max(0, Math.min(100, (timeLeft / durationSec) * 100)) : 0;

  return (
    <div className="space-y-4">
      {/* HOST CONTROLS BAR */}
      {isHost && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-fuchsia-400 font-display flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Trivia Host Control Deck
              </h3>
              <p className="text-[11px] text-neutral-400">
                Tailor topics and eras to target your crowd&apos;s demographic
              </p>
            </div>

            {/* Crowd Era Demographic Filter */}
            {onEraFilterChange && (
              <div className="flex items-center gap-1.5 bg-neutral-950 p-1 rounded-xl border border-neutral-800">
                <span className="text-[10px] uppercase font-bold text-neutral-500 pl-2">Era Focus:</span>
                {erasMeta.map((eraItem) => (
                  <button
                    key={eraItem.id}
                    onClick={() => onEraFilterChange(eraItem.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                      crowdEraFilter === eraItem.id
                        ? 'bg-fuchsia-600 text-white shadow-sm'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {eraItem.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Topics selection & launch buttons */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-800/80">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
              {topicsMeta.map((topicItem) => (
                <button
                  key={topicItem.id}
                  onClick={() => setSelectedTopic(topicItem.id)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition shrink-0 cursor-pointer ${
                    selectedTopic === topicItem.id
                      ? 'bg-neutral-800 border-fuchsia-500 text-fuchsia-300 shadow-md'
                      : 'border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-white'
                  }`}
                >
                  <span>{topicItem.icon}</span>
                  <span>{topicItem.label}</span>
                </button>
              ))}
            </div>

            <div className="ml-auto flex items-center gap-2 shrink-0">
              {status === 'idle' && onStartQuestion && (
                <button
                  onClick={() => onStartQuestion(selectedTopic, crowdEraFilter, cachedTopicQuestions[0]?.id)}
                  className="py-2 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white font-bold text-xs shadow-lg shadow-fuchsia-600/30 flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" /> Launch Round Question ({cachedTopicQuestions.length})
                </button>
              )}

              {status === 'round_active' && onRevealAnswer && (
                <button
                  onClick={() => onRevealAnswer()}
                  className="py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs shadow-lg shadow-amber-500/30 flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" /> Reveal Answer Now
                </button>
              )}

              {status === 'revealed' && onNextRound && (
                <button
                  onClick={() => onNextRound()}
                  className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5" /> Next Round
                </button>
              )}

              {onResetTrivia && (
                <button
                  onClick={() => onResetTrivia()}
                  className="py-2 px-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white text-xs border border-neutral-700 transition cursor-pointer"
                  title="Reset Trivia Session"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE QUESTION BOARD */}
      {currentQuestion ? (
        <div className="relative overflow-hidden rounded-3xl bg-neutral-900 border border-neutral-800 p-5 md:p-7 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-xl bg-fuchsia-500/20 border border-fuchsia-500/30 text-fuchsia-300 text-xs font-bold">
                Round {roundNumber} of {totalRounds}
              </span>
              <span className="px-3 py-1 rounded-xl bg-neutral-800 text-neutral-300 text-xs font-semibold">
                {TOPIC_LABELS[currentQuestion.topic]?.icon} {TOPIC_LABELS[currentQuestion.topic]?.label}
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-medium">
                {ERA_LABELS[currentQuestion.era]}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-amber-400">+{currentQuestion.points} pts</span>
              <div
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl font-mono text-sm font-bold border transition-colors ${
                  status === 'round_active'
                    ? timeLeft <= 5
                      ? 'bg-red-500/20 border-red-500 text-red-400 animate-pulse'
                      : 'bg-neutral-800 border-neutral-700 text-white'
                    : 'bg-neutral-800/60 border-neutral-800 text-neutral-300'
                }`}
              >
                <Timer className="w-4 h-4" />
                <span>{status === 'round_active' ? `${timeLeft}s` : status === 'revealed' ? 'Time Up' : 'Ready (Click to Answer)'}</span>
              </div>
            </div>
          </div>

          {/* Dynamic timer progress bar */}
          {status === 'round_active' && (
            <div className="w-full bg-neutral-800 h-2 rounded-full overflow-hidden mb-5">
              <div
                className={`h-full transition-all duration-300 ${
                  timeLeft <= 5 ? 'bg-red-500' : timeLeft <= 10 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          )}

          {/* Live Top 5 Standings Overlay */}
          <TriviaStandingsOverlay
            leaderboard={leaderboard}
            triviaStatus={status}
            currentUserId={currentUserId}
            className="mb-4"
          />

          {/* Question Text */}
          <h2 className="text-xl md:text-2xl font-extrabold text-white font-display mb-6 leading-relaxed">
            {currentQuestion.question}
          </h2>

          {/* 4 Options Grid: Clickable immediately */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = selectedAnswerIndex === idx;
              const isCorrect = idx === currentQuestion.correctAnswerIndex;
              const isRevealed = status === 'revealed';
              const distributionCount = answersDistribution[idx] || 0;

              let btnStyle =
                'border-neutral-800 bg-neutral-950/80 hover:border-fuchsia-500/80 hover:bg-neutral-800/80 text-neutral-200 cursor-pointer';

              if (isRevealed) {
                if (isCorrect) {
                  btnStyle =
                    'border-emerald-500 bg-emerald-500/20 text-emerald-300 ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-500/20 cursor-default animate-pulse-correct';
                } else if (isSelected && !isCorrect) {
                  btnStyle = 'border-red-500 bg-red-500/20 text-red-300 cursor-default animate-shake-incorrect';
                } else {
                  btnStyle = 'border-neutral-800/60 bg-neutral-950/40 text-neutral-500 opacity-60 cursor-default';
                }
              } else if (isSelected) {
                btnStyle =
                  'border-fuchsia-500 bg-fuchsia-500/30 text-white ring-2 ring-fuchsia-500/60 shadow-lg shadow-fuchsia-500/30 scale-[1.01] cursor-default';
              }

              return (
                <button
                  key={idx}
                  disabled={selectedAnswerIndex !== undefined || isRevealed}
                  onClick={() => handleOptionClick(idx)}
                  className={`relative p-4 rounded-2xl border text-left flex items-start gap-3.5 transition-all active:scale-[0.98] ${btnStyle}`}
                >
                  <span
                    className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center shrink-0 text-sm transition ${
                      isRevealed && isCorrect
                        ? 'bg-emerald-500 text-black'
                        : isSelected
                        ? 'bg-fuchsia-500 text-white'
                        : 'bg-neutral-800 text-neutral-300 group-hover:bg-fuchsia-600'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>

                  <div className="flex-1 min-w-0 pt-0.5">
                    <p className="font-semibold text-sm md:text-base leading-snug">{option}</p>

                    {/* Reveal stats */}
                    {isRevealed && (
                      <div className="mt-2 flex items-center gap-2 text-xs font-medium">
                        {isCorrect ? (
                          <span className="flex items-center gap-1 text-emerald-400">
                            <CheckCircle className="w-3.5 h-3.5" /> Correct Answer
                          </span>
                        ) : isSelected ? (
                          <span className="flex items-center gap-1 text-red-400">
                            <XCircle className="w-3.5 h-3.5" /> Your Choice
                          </span>
                        ) : null}
                        <span className="text-neutral-500 ml-auto">{distributionCount} votes</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Explanation Banner on Reveal */}
          {status === 'revealed' && (
            <div className="mt-5 p-4 rounded-2xl bg-neutral-950 border border-emerald-500/30 text-xs md:text-sm text-neutral-300 flex items-start gap-3 animate-fadeIn">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-emerald-400 font-bold mb-0.5">Trivia Fact &amp; Explanation</strong>
                <p>{currentQuestion.explanation}</p>
              </div>
            </div>
          )}

          {/* Live response ticker during round */}
          <div className="mt-4 flex items-center justify-between text-xs text-neutral-400 pt-3 border-t border-neutral-800">
            <span>Crowd Responses: {answersCount} submitted</span>
            {selectedAnswerIndex !== undefined ? (
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Option {OPTION_LETTERS[selectedAnswerIndex]} Selected &amp; Locked In!
              </span>
            ) : status === 'idle' ? (
              <span className="text-fuchsia-400 font-medium">
                Tap any option above to submit your answer!
              </span>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="p-8 rounded-3xl bg-neutral-900 border border-dashed border-neutral-800 text-center">
          <Award className="w-10 h-10 mx-auto mb-2 text-neutral-600" />
          <h3 className="text-base font-bold text-white mb-1">Trivia Game Standby</h3>
          <p className="text-xs text-neutral-400 max-w-sm mx-auto">
            {isHost
              ? 'Select a topic and launch the first question when the crowd is ready!'
              : 'Waiting for the DJ Host to launch the next trivia question...'}
          </p>
          {isHost && onStartQuestion && (
            <button
              onClick={() => onStartQuestion('music', crowdEraFilter)}
              className="mt-4 py-2 px-4 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold text-xs shadow-lg shadow-fuchsia-600/30 transition cursor-pointer"
            >
              Start Round 1
            </button>
          )}
        </div>
      )}
    </div>
  );
};
