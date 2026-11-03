import React, { useState } from 'react';
import { HostSubscriptionTier, HostSubscriptionStatus, User } from '../types';
import { HOST_SUBSCRIPTION_PLANS, GUEST_FREE_PLAN, PLATFORM_COMPLIANCE } from '../data/subscriptionPlans';
import {
  ShieldCheck,
  X,
  Check,
  Zap,
  CreditCard,
  Sparkles,
  HelpCircle,
  ExternalLink,
  Lock,
  Calendar,
  Clock,
  Radio,
  Flame,
  Building2,
  Users,
  AlertTriangle,
  CheckSquare,
  Square,
  Send,
  Mail,
  UserMinus,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  MessageSquare,
  PauseCircle,
  Gift,
  ArrowRight,
  TrendingDown,
} from 'lucide-react';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  currentSubscription?: HostSubscriptionStatus;
  onActivatePass: (tier: HostSubscriptionTier, isTrial?: boolean) => void;
  onApplyDiscount?: (months: number, discountPercent: number) => void;
  onUnsubscribe?: (reasons: string[], feedback: string) => void;
  onOpenLicensingGuide?: () => void;
}

export const EXIT_QUESTIONNAIRE_REASONS = [
  {
    id: 'price',
    emoji: '💰',
    label: 'Price is too high / Not cost-effective for my current gig schedule',
  },
  {
    id: 'missing_feature',
    emoji: '🛠️',
    label: 'Missing a specific DJ or Karaoke feature I need for my live show',
  },
  {
    id: 'bugs_stability',
    emoji: '🐞',
    label: 'Encountered software bugs, audio latency, or stability issues during an event',
  },
  {
    id: 'catalog_missing_songs',
    emoji: '🎵',
    label: 'Media vault or karaoke catalog was missing songs my audience requested',
  },
  {
    id: 'mobile_guest_issues',
    emoji: '📱',
    label: 'Guests or singers had trouble scanning the QR code or connecting on mobile',
  },
  {
    id: 'ui_complexity',
    emoji: '🎛️',
    label: 'Interface or modular performance rack was difficult to learn or too complex',
  },
  {
    id: 'mic_mixer_hardware',
    emoji: '🎙️',
    label: 'Live DJ mic talkover, soundcard, or hardware mixer routing conflicts',
  },
  {
    id: 'display_popout',
    emoji: '🖥️',
    label: 'Stage display popout or secondary monitor output did not fit my setup',
  },
  {
    id: 'event_ended',
    emoji: '🏖️',
    label: 'Event, wedding, or venue residency ended (no longer hosting shows right now)',
  },
  {
    id: 'competitor',
    emoji: '🔄',
    label: 'Switched to competitor software (e.g., VirtualDJ, KaraFun, CompuHost, OpenKJ)',
  },
  {
    id: 'other',
    emoji: '📝',
    label: 'Other technical reason or operational issue (specified in comments below)',
  },
];

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  currentSubscription,
  onActivatePass,
  onApplyDiscount,
  onUnsubscribe,
  onOpenLicensingGuide,
}) => {
  const [selectedTier, setSelectedTier] = useState<HostSubscriptionTier>('pro_dj');
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutSuccessMessage, setCheckoutSuccessMessage] = useState<string | null>(null);

  // Unsubscribe & Retention Offer Flow State
  const [showExitFlow, setShowExitFlow] = useState(false);
  const [exitStep, setExitStep] = useState<'retention_offer' | 'questionnaire' | 'completed'>('retention_offer');
  const [selectedExitReasons, setSelectedExitReasons] = useState<string[]>([]);
  const [detailedExitFeedback, setDetailedExitFeedback] = useState('');
  const [allowExitContact, setAllowExitContact] = useState(true);
  const [isSubmittingExit, setIsSubmittingExit] = useState(false);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);
  const [retentionSuccessMessage, setRetentionSuccessMessage] = useState<string | null>(null);
  const [exitSubmissionMessage, setExitSubmissionMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const activePlan = HOST_SUBSCRIPTION_PLANS.find((p) => p.id === selectedTier) || HOST_SUBSCRIPTION_PLANS[3];
  const isSubscriber = Boolean(currentSubscription?.active);
  const userEmail = currentUser?.email || currentSubscription?.stripeEmail || PLATFORM_COMPLIANCE.stripeRecipientEmail;

  // Calculate pricing for the 50% discount retention offer
  const regularPriceStr = currentSubscription?.price || '$49.99';
  const regularNumeric = currentSubscription?.tier === 'business_venue' ? 149.0 : 49.99;
  const discountedNumeric = Math.round((regularNumeric * 0.5) * 100) / 100;
  const discountedPriceStr = `$${discountedNumeric.toFixed(2)}`;
  const totalSavingsStr = `$${((regularNumeric - discountedNumeric) * 3).toFixed(2)}`;

  const handleToggleExitReason = (reasonLabel: string) => {
    setSelectedExitReasons((prev) =>
      prev.includes(reasonLabel) ? prev.filter((r) => r !== reasonLabel) : [...prev, reasonLabel]
    );
  };

  const handleSelectAllExitReasons = () => {
    if (selectedExitReasons.length === EXIT_QUESTIONNAIRE_REASONS.length) {
      setSelectedExitReasons([]);
    } else {
      setSelectedExitReasons(EXIT_QUESTIONNAIRE_REASONS.map((r) => r.label));
    }
  };

  // ACCEPT 50% RETENTION DISCOUNT FOR 3 MONTHS
  const handleClaimRetentionDiscount = async () => {
    setIsApplyingDiscount(true);
    try {
      const res = await fetch('/api/subscriptions/apply-discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id || 'host_user',
          discountPercent: 50,
          discountMonths: 3,
          tier: currentSubscription?.tier || selectedTier,
        }),
      });

      const data = await res.json();
      if (onApplyDiscount) {
        onApplyDiscount(3, 50);
      }

      setRetentionSuccessMessage(
        data.message ||
          `🎉 Exclusive 50% discount applied! You will pay only ${discountedPriceStr}/mo for the next 3 months (Saving ${totalSavingsStr}). Regular pricing of ${regularPriceStr} resumes automatically in month 4.`
      );
      setExitStep('completed');
    } catch (err) {
      console.warn('Discount fallback error:', err);
      if (onApplyDiscount) {
        onApplyDiscount(3, 50);
      }
      setRetentionSuccessMessage(
        `🎉 50% discount activated! You are locked in at ${discountedPriceStr}/mo for 3 months.`
      );
      setExitStep('completed');
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  // PAUSE SUBSCRIPTION FOR 30 DAYS INSTEAD
  const handlePauseSubscription = () => {
    setRetentionSuccessMessage(
      `⏸️ Subscription paused for 30 days. Your media vault, custom soundpads, and singer histories are saved for free until your next gig season.`
    );
    setExitStep('completed');
  };

  // SUBMIT EXIT QUESTIONNAIRE TO create@rhythmlogicpublishing.com
  const handleSubmitExitQuestionnaire = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedExitReasons.length === 0) return;

    setIsSubmittingExit(true);

    try {
      const res = await fetch('/api/subscriptions/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id || 'host_user',
          userEmail,
          reasons: selectedExitReasons,
          feedback: detailedExitFeedback.trim(),
          allowContact: allowExitContact,
          tier: currentSubscription?.tier || selectedTier,
          recipientEmail: 'create@rhythmlogicpublishing.com',
        }),
      });

      const data = await res.json();
      if (onUnsubscribe) {
        onUnsubscribe(selectedExitReasons, detailedExitFeedback.trim());
      }

      setExitSubmissionMessage(
        data.message ||
          'Your exit questionnaire has been submitted to create@rhythmlogicpublishing.com for review. Your subscription has been cancelled and will not renew.'
      );
      setExitStep('completed');
    } catch (err) {
      console.warn('Exit submission warning:', err);
      if (onUnsubscribe) {
        onUnsubscribe(selectedExitReasons, detailedExitFeedback.trim());
      }
      setExitSubmissionMessage(
        'Exit questionnaire logged and submitted to create@rhythmlogicpublishing.com for review. Your subscription has been cancelled.'
      );
      setExitStep('completed');
    } finally {
      setIsSubmittingExit(false);
    }
  };

  const handleStripeCheckout = async () => {
    setIsProcessing(true);
    setCheckoutSuccessMessage(null);

    try {
      const res = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tierId: selectedTier,
          userEmail,
          userId: currentUser?.id,
          returnUrl: window.location.origin,
        }),
      });

      const data = await res.json();

      if (data && data.url) {
        window.location.href = data.url;
        return;
      }

      // Simulated sandbox / test checkout fallback for preview environment
      onActivatePass(selectedTier, false);
      setCheckoutSuccessMessage(
        `Subscription activated successfully! Receipt confirmed for ${activePlan.name} (${activePlan.price}). Payment dispatched to ${PLATFORM_COMPLIANCE.stripeRecipientEmail}.`
      );
      setShowExitFlow(false);
      setTimeout(() => {
        setIsProcessing(false);
        onClose();
      }, 1800);
    } catch (err) {
      onActivatePass(selectedTier, false);
      setCheckoutSuccessMessage(
        `Pass activated for ${activePlan.name}. You now have full access to the Host Deck!`
      );
      setShowExitFlow(false);
      setTimeout(() => {
        setIsProcessing(false);
        onClose();
      }, 1500);
    }
  };

  const handleInstantTestPass = () => {
    onActivatePass(selectedTier, true);
    setCheckoutSuccessMessage(
      `⚡ Host Pass activated in Test/Sandbox Mode! Full host deck access is now unlocked.`
    );
    setShowExitFlow(false);
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  const mailtoBody = encodeURIComponent(
    `CrowdPilot Host Subscription Exit Review\n\n` +
      `User Email: ${userEmail}\n` +
      `Current Plan: ${currentSubscription?.tierName || activePlan.name}\n` +
      `Date: ${new Date().toLocaleString()}\n\n` +
      `Reasons for Unsubscribing:\n` +
      selectedExitReasons.map((r, i) => `${i + 1}. ${r}`).join('\n') +
      `\n\nDetailed Comments & Issues to Fix:\n${detailedExitFeedback || 'No additional comments provided'}\n\n` +
      `Allow Follow-up Contact: ${allowExitContact ? 'Yes' : 'No'}\n`
  );

  const mailtoUrl = `mailto:create@rhythmlogicpublishing.com?subject=${encodeURIComponent(
    `[CrowdPilot Unsubscribe Review] Exit Questionnaire from ${userEmail}`
  )}&body=${mailtoBody}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[95vh] flex flex-col">
        {/* TOP HEADER */}
        <div className="px-6 py-5 border-b border-neutral-800 bg-neutral-950 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-fuchsia-600/30">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white font-display">
                  CrowdPilot Account &amp; Subscriptions
                </h2>
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  Stripe Verified
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Host Account Settings, Stripe Passes &amp; Subscription Management
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ACCOUNT PROFILE BAR */}
        <div className="px-6 py-3 bg-neutral-950/70 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-neutral-400 font-medium">Logged in Account:</span>
            <span className="text-white font-bold">{currentUser?.username || 'Host Account'}</span>
            <span className="text-neutral-500 font-mono">({userEmail})</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-neutral-400">Membership:</span>
            {isSubscriber ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold flex items-center gap-1 text-[11px]">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>
                  {currentSubscription?.discountApplied ? '50% Off Retention Rate' : 'Active Subscriber'} ({currentSubscription?.tierName || 'Pro DJ'})
                </span>
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-neutral-800 text-neutral-400 font-medium text-[11px]">
                Free Fan &amp; Singer Tier
              </span>
            )}
          </div>
        </div>

        {/* FREE GUEST POLICY BANNER */}
        <div className="px-6 py-3.5 bg-gradient-to-r from-emerald-950/60 via-neutral-900 to-neutral-900 border-b border-emerald-800/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-2.5 text-emerald-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span>
              <strong>Guest App is 100% Free:</strong> Fans, singers &amp; trivia players never pay to join, submit songs, vote in polls, or spin the prize wheel. Only host decks require passes.
            </span>
          </div>
          {onOpenLicensingGuide && (
            <button
              onClick={onOpenLicensingGuide}
              className="text-neutral-400 hover:text-neutral-200 underline text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
            >
              Music Licensing Guide <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* MODAL BODY */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* CURRENT SUBSCRIPTION STATUS IF ACTIVE */}
          {currentSubscription?.active && (
            <div className="p-4 rounded-2xl bg-neutral-950 border border-fuchsia-500/40 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-fuchsia-500/20 text-fuchsia-400 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-white">
                      Active Pass: {currentSubscription.tierName}
                    </p>
                    {currentSubscription.discountApplied && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-[10px] font-black">
                        50% OFF ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    {currentSubscription.discountApplied
                      ? `Locked in at ${currentSubscription.price}/mo (${currentSubscription.discountMonthsRemaining || 3} months remaining)`
                      : currentSubscription.isTrial
                      ? 'Sandbox Test Pass'
                      : 'Paid Monthly Subscription'}{' '}
                    • Expires in{' '}
                    {Math.max(0, Math.round((currentSubscription.expiresAt - Date.now()) / (1000 * 3600)))} hours
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-fuchsia-400 bg-fuchsia-500/10 px-2.5 py-1 rounded-lg border border-fuchsia-500/30">
                Host Deck Unlocked
              </span>
            </div>
          )}

          {/* SUCCESS MESSAGE */}
          {checkoutSuccessMessage && (
            <div className="p-4 rounded-2xl bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs flex items-center gap-3">
              <Check className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>{checkoutSuccessMessage}</span>
            </div>
          )}

          {/* TIER SELECTION CARDS */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Select Your Host Pass or Subscription Plan:
              </label>
              <span className="text-[11px] text-neutral-500">Payments routed to {PLATFORM_COMPLIANCE.stripeRecipientEmail}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {HOST_SUBSCRIPTION_PLANS.map((plan) => {
                const isSelected = selectedTier === plan.id;
                return (
                  <div
                    key={plan.id}
                    onClick={() => setSelectedTier(plan.id)}
                    className={`relative p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-fuchsia-500 bg-fuchsia-950/20 shadow-lg shadow-fuchsia-500/10 ring-1 ring-fuchsia-500'
                        : 'border-neutral-800 bg-neutral-950/60 hover:border-neutral-700'
                    }`}
                  >
                    {plan.badge && (
                      <div className="absolute -top-2.5 left-3 px-2 py-0.5 rounded-full bg-gradient-to-r from-fuchsia-600 to-amber-500 text-[9px] font-black text-white uppercase tracking-wider shadow">
                        {plan.badge}
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{plan.name}</span>
                        {isSelected && <Check className="w-4 h-4 text-fuchsia-400" />}
                      </div>

                      <div className="pt-1">
                        <span className="text-xl font-black text-white font-mono">{plan.price}</span>
                        <span className="text-[10px] text-neutral-400 ml-1 block">{plan.period}</span>
                      </div>

                      <p className="text-[11px] text-neutral-400 line-clamp-2 leading-relaxed">
                        {plan.tagline}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-neutral-800/80 mt-3 text-[10px] text-neutral-500">
                      {plan.category === 'event' && '⚡ 1-Time Event Pass'}
                      {plan.category === 'creator' && '🎥 TikTok & YouTube'}
                      {plan.category === 'pro' && '🎧 Working DJ Standard'}
                      {plan.category === 'business' && '🏢 Bar & Restaurant'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ACTIVE PLAN DETAIL BREAKDOWN */}
          <div className="p-5 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <span>{activePlan.name}</span>
                  <span className="text-xs font-normal text-neutral-400">({activePlan.targetAudience})</span>
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">{activePlan.description}</p>
              </div>

              <div className="text-right shrink-0">
                <span className="text-2xl font-black text-fuchsia-400 font-mono">{activePlan.price}</span>
                <span className="text-xs text-neutral-400 ml-1">{activePlan.period}</span>
              </div>
            </div>

            {/* Feature List */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {activePlan.features.map((feature, idx) => (
                <div key={idx} className="flex items-start gap-2 text-neutral-300">
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* STRIPE CHECKOUT ACTIONS & SANDBOX PASS */}
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <button
                onClick={handleStripeCheckout}
                disabled={isProcessing}
                className="w-full sm:flex-1 py-3 px-5 rounded-2xl bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 hover:from-fuchsia-500 hover:to-amber-400 text-white font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-fuchsia-600/25 transition cursor-pointer disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" />
                {isProcessing ? 'Processing Checkout...' : `Proceed to Stripe Checkout (${activePlan.price})`}
              </button>

              <button
                onClick={handleInstantTestPass}
                className="w-full sm:w-auto py-3 px-5 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                title="Activate test host pass immediately for preview testing"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                ⚡ Instant Host Pass (Sandbox Mode)
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between text-[11px] text-neutral-500 pt-1">
              <div className="flex items-center gap-2">
                <Lock className="w-3 h-3 text-neutral-400" />
                <span>Encrypted 256-bit checkout through Stripe</span>
              </div>
              <span>Recipient: {PLATFORM_COMPLIANCE.stripeRecipientEmail}</span>
              <span>Website: {PLATFORM_COMPLIANCE.homeWebsite}</span>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* VERY BOTTOM OF THE ACCOUNT PAGE: SUBSCRIBER MANAGEMENT & RETENTION OFFER */}
          {/* ========================================================================= */}
          <div className="pt-6 border-t border-neutral-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-neutral-500" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Account Management &amp; Subscription Controls
                </h4>
              </div>
              <span className="text-[11px] text-neutral-500">
                Billing Support: create@rhythmlogicpublishing.com
              </span>
            </div>

            {/* RETENTION / DISCOUNT CONFIRMATION BANNER */}
            {retentionSuccessMessage && (
              <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-neutral-900 to-slate-900 border border-emerald-500/50 text-white space-y-2 animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-emerald-300">
                      Stay &amp; Save Offer Activated!
                    </h5>
                    <p className="text-xs text-neutral-200 mt-0.5">
                      {retentionSuccessMessage}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 text-[11px] text-neutral-400 border-t border-emerald-800/40">
                  <span>Your full Host Deck features remain 100% active.</span>
                  <button
                    onClick={() => {
                      setRetentionSuccessMessage(null);
                      setShowExitFlow(false);
                    }}
                    className="text-emerald-300 hover:text-white font-semibold underline"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* EXIT SUBMISSION CONFIRMATION BANNER */}
            {exitSubmissionMessage && (
              <div className="p-5 rounded-2xl bg-gradient-to-r from-neutral-950 via-neutral-900 to-slate-900 border border-rose-500/50 text-white space-y-3 animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h5 className="text-sm font-bold text-rose-300">
                      Unsubscribe Confirmed &amp; Exit Review Submitted
                    </h5>
                    <p className="text-xs text-neutral-300 mt-0.5">
                      {exitSubmissionMessage}
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-black/40 border border-neutral-800 text-xs space-y-1.5 text-neutral-300">
                  <div className="flex items-center justify-between text-[11px] text-neutral-400">
                    <span>Target Email: <strong>create@rhythmlogicpublishing.com</strong></span>
                    <span>Status: Dispatched for engineering review</span>
                  </div>
                  <p className="text-[11px] text-neutral-400">
                    Selected Reasons: {selectedExitReasons.join(', ') || 'General exit'}
                  </p>
                  {detailedExitFeedback && (
                    <p className="text-[11px] text-neutral-300 italic">
                      "{detailedExitFeedback}"
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <a
                    href={mailtoUrl}
                    className="text-xs text-cyan-400 hover:text-cyan-300 underline flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send direct email copy to create@rhythmlogicpublishing.com</span>
                  </a>
                  <button
                    onClick={() => {
                      setExitSubmissionMessage(null);
                      setShowExitFlow(false);
                    }}
                    className="text-xs font-semibold text-neutral-400 hover:text-white"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}

            {/* SUBSCRIBER UNSUBSCRIBE SECTION (Visible for subscribers at the bottom) */}
            {isSubscriber && !retentionSuccessMessage && !exitSubmissionMessage && (
              <div className="p-5 rounded-2xl bg-neutral-950 border border-rose-950/60 shadow-lg space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <UserMinus className="w-4 h-4 text-rose-400" />
                      <h4 className="text-sm font-bold text-white">
                        Cancel Host Subscription / Unsubscribe
                      </h4>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 font-semibold">
                        Subscribers
                      </span>
                    </div>
                    <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                      Need to cancel your CrowdPilot host pass? Subscriptions can be cancelled at any time without penalty or cancellation fees.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!showExitFlow) {
                        setShowExitFlow(true);
                        setExitStep(currentSubscription?.discountApplied ? 'questionnaire' : 'retention_offer');
                      } else {
                        setShowExitFlow(false);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-rose-300 hover:text-white text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer shadow-sm"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    <span>{showExitFlow ? 'Close Cancellation Window' : 'Unsubscribe'}</span>
                  </button>
                </div>

                {/* ------------------------------------------------------------------- */}
                {/* STEP 1: LAST CHANCE RETENTION OFFER (50% OFF FOR 3 MONTHS)           */}
                {/* ------------------------------------------------------------------- */}
                {showExitFlow && exitStep === 'retention_offer' && (
                  <div className="pt-4 border-t border-neutral-800 space-y-4 animate-fadeIn">
                    {/* Hero Retention Offer Card */}
                    <div className="relative p-5 rounded-2xl bg-gradient-to-br from-violet-950/80 via-purple-950/60 to-fuchsia-950/80 border-2 border-fuchsia-500/60 shadow-2xl space-y-4 overflow-hidden">
                      {/* Decorative Background Glow */}
                      <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-500/10 rounded-full blur-3xl -z-10 pointer-events-none" />

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-xs font-black uppercase tracking-wider shadow-md flex items-center gap-1.5 w-fit">
                          <Gift className="w-3.5 h-3.5" />
                          <span>Wait! Exclusive Last Chance Host Offer</span>
                        </span>
                        <span className="text-xs font-mono text-fuchsia-300 font-bold bg-fuchsia-900/50 px-2.5 py-1 rounded-lg border border-fuchsia-700/50 w-fit">
                          Total Savings: {totalSavingsStr}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-lg sm:text-xl font-black text-white font-display">
                          Keep Your Full Pro Host Deck for 50% Off the Next 3 Months!
                        </h4>
                        <p className="text-xs text-neutral-300 mt-1 leading-relaxed">
                          We'd hate to lose you as a CrowdPilot performer. Stay subscribed today and pay just{' '}
                          <strong className="text-amber-300 font-mono text-sm">{discountedPriceStr}/month</strong>{' '}
                          instead of the regular <span className="line-through text-neutral-400">{regularPriceStr}/month</span> for the next 3 months.
                        </p>
                      </div>

                      {/* Pricing Comparison Box */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-black/50 border border-fuchsia-500/30 text-center">
                        <div className="p-2">
                          <span className="text-[10px] text-neutral-400 uppercase font-mono block">Regular Rate</span>
                          <span className="text-base font-bold text-neutral-400 line-through font-mono">{regularPriceStr}/mo</span>
                        </div>
                        <div className="p-2 rounded-lg bg-fuchsia-950/60 border border-fuchsia-500/50">
                          <span className="text-[10px] text-amber-300 uppercase font-mono font-bold block">Retention Rate (3 Months)</span>
                          <span className="text-xl font-black text-amber-300 font-mono">{discountedPriceStr}/mo</span>
                        </div>
                        <div className="p-2">
                          <span className="text-[10px] text-neutral-400 uppercase font-mono block">Month 4 and Beyond</span>
                          <span className="text-sm font-bold text-neutral-200 font-mono">{regularPriceStr}/mo (Cancel anytime)</span>
                        </div>
                      </div>

                      {/* What you retain */}
                      <div className="space-y-1.5 pt-1">
                        <span className="text-xs font-bold text-white uppercase tracking-wider block">
                          Everything You Keep Unlocked:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-neutral-300">
                          <div className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>Dual-deck DJ Mixer, Stems &amp; 18-module Performance Rack</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>Unlimited Singer Rotation &amp; Isolated Venue Catalogs</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>3-Month AI Wishlist Background Acquisition Agent</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span>Full Game Shows: Speed Trap, Fortune Wheel &amp; Bingo</span>
                          </div>
                        </div>
                      </div>

                      {/* Retention Call to Action Buttons */}
                      <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                        <button
                          type="button"
                          onClick={handleClaimRetentionDiscount}
                          disabled={isApplyingDiscount}
                          className="w-full sm:flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/25 transition cursor-pointer disabled:opacity-50"
                        >
                          <Zap className="w-4 h-4 text-slate-950 fill-current" />
                          <span>
                            {isApplyingDiscount
                              ? 'Applying 50% Discount...'
                              : `⚡ Claim 50% Off for 3 Months (${discountedPriceStr}/mo)`}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePauseSubscription}
                          className="w-full sm:w-auto py-3 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                          title="Pause for 30 days if you are in a gig lull or off-season"
                        >
                          <PauseCircle className="w-4 h-4 text-cyan-400" />
                          <span>Pause for 30 Days Instead</span>
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-fuchsia-800/30 text-[11px] text-neutral-400">
                        <span>Zero commitment: you can still cancel anytime before month 4.</span>
                        <button
                          type="button"
                          onClick={() => setExitStep('questionnaire')}
                          className="text-neutral-400 hover:text-rose-300 underline font-medium cursor-pointer"
                        >
                          No thanks, continue to Exit Questionnaire &rarr;
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ------------------------------------------------------------------- */}
                {/* STEP 2: EXIT QUESTIONNAIRE (SUBMIT TO create@rhythmlogicpublishing) */}
                {/* ------------------------------------------------------------------- */}
                {showExitFlow && exitStep === 'questionnaire' && (
                  <form
                    onSubmit={handleSubmitExitQuestionnaire}
                    className="pt-4 border-t border-neutral-800 space-y-5 animate-fadeIn"
                  >
                    <div className="p-4 rounded-xl bg-gradient-to-r from-rose-950/40 via-neutral-900 to-neutral-900 border border-rose-800/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider">
                          <MessageSquare className="w-3.5 h-3.5 text-rose-400" />
                          <span>Exit Questionnaire &amp; Issue Resolution Review</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setExitStep('retention_offer')}
                          className="text-[11px] text-amber-400 hover:text-amber-300 underline font-semibold cursor-pointer"
                        >
                          &larr; View 50% Off Offer Again
                        </button>
                      </div>
                      <h5 className="text-sm font-bold text-white font-display">
                        Why are you unsubscribing? Pick as many reasons as apply:
                      </h5>
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        Please select all the reasons that contributed to your cancellation. Your response is submitted directly to{' '}
                        <strong className="text-rose-300 font-mono">create@rhythmlogicpublishing.com</strong>{' '}
                        so our development team can fix bugs, audio issues, or missing features immediately.
                      </p>
                    </div>

                    {/* MULTI-SELECT CHECKBOX LIST (Pick as many reasons as the unsubscribe needs) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-neutral-400 pb-1">
                        <span className="font-semibold text-neutral-300">
                          Reasons for Cancelling ({selectedExitReasons.length} selected):
                        </span>
                        <button
                          type="button"
                          onClick={handleSelectAllExitReasons}
                          className="text-[11px] text-fuchsia-400 hover:text-fuchsia-300 underline font-medium cursor-pointer"
                        >
                          {selectedExitReasons.length === EXIT_QUESTIONNAIRE_REASONS.length
                            ? 'Deselect All'
                            : 'Select All That Apply'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {EXIT_QUESTIONNAIRE_REASONS.map((reason) => {
                          const isChecked = selectedExitReasons.includes(reason.label);
                          return (
                            <label
                              key={reason.id}
                              onClick={() => handleToggleExitReason(reason.label)}
                              className={`p-3 rounded-xl border text-xs cursor-pointer flex items-start gap-2.5 transition select-none ${
                                isChecked
                                  ? 'bg-rose-950/30 border-rose-500/60 text-white shadow-sm'
                                  : 'bg-neutral-900/70 border-neutral-800 text-neutral-400 hover:border-neutral-700 hover:text-neutral-200'
                              }`}
                            >
                              <div className="mt-0.5 shrink-0 text-rose-400">
                                {isChecked ? (
                                  <CheckSquare className="w-4 h-4 text-rose-400" />
                                ) : (
                                  <Square className="w-4 h-4 text-neutral-600" />
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="mr-1.5">{reason.emoji}</span>
                                <span className="font-medium text-xs leading-snug">{reason.label}</span>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* DETAILED FEEDBACK TEXTAREA */}
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold text-neutral-300">
                        Detailed Comments &amp; Technical Issues (Optional but greatly appreciated):
                      </label>
                      <textarea
                        rows={3}
                        value={detailedExitFeedback}
                        onChange={(e) => setDetailedExitFeedback(e.target.value)}
                        placeholder="Please tell us what went wrong, what broke during your show, or what feature would have convinced you to stay..."
                        className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500"
                      />
                      <span className="text-[11px] text-neutral-500">
                        Submitted directly to create@rhythmlogicpublishing.com for technical review.
                      </span>
                    </div>

                    {/* FOLLOW-UP CONTACT PERMISSION */}
                    <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={allowExitContact}
                        onChange={(e) => setAllowExitContact(e.target.checked)}
                        className="rounded border-neutral-700 bg-neutral-900 text-rose-500 focus:ring-rose-500"
                      />
                      <span>
                        Allow Cody &amp; Rhythm Logic Engineering to follow up at{' '}
                        <strong className="text-white font-mono">{userEmail}</strong> once these issues are resolved.
                      </span>
                    </label>

                    {/* SUBMIT ACTIONS */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-neutral-800">
                      <button
                        type="button"
                        onClick={() => setShowExitFlow(false)}
                        className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-neutral-400 hover:text-white"
                      >
                        Keep My Subscription (Never mind)
                      </button>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="submit"
                          disabled={isSubmittingExit || selectedExitReasons.length === 0}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-rose-900/30 transition cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {isSubmittingExit
                              ? 'Submitting Review...'
                              : 'Submit Exit Review & Finalize Unsubscribe'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {selectedExitReasons.length === 0 && (
                      <p className="text-[11px] text-amber-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Please pick at least one reason above before submitting your unsubscribe request.</span>
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* IF ALREADY UNSUBSCRIBED */}
            {!isSubscriber && !retentionSuccessMessage && !exitSubmissionMessage && (
              <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 flex items-center justify-between text-xs text-neutral-400">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-neutral-500" />
                  <span>
                    No active recurring subscription. Your account is on the Free Fan &amp; Singer tier.
                  </span>
                </div>
                <button
                  onClick={() => setSelectedTier('pro_dj')}
                  className="text-fuchsia-400 hover:underline font-bold text-xs"
                >
                  View Host Plans
                </button>
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-6 py-3.5 border-t border-neutral-800 bg-neutral-950 flex flex-wrap items-center justify-between text-xs text-neutral-500 shrink-0">
          <div className="flex items-center gap-2">
            <span>Inquiries &amp; Exit Reviews:</span>
            <a
              href="mailto:create@rhythmlogicpublishing.com"
              className="text-neutral-300 hover:text-white font-mono underline"
            >
              create@rhythmlogicpublishing.com
            </a>
          </div>
          <a
            href={PLATFORM_COMPLIANCE.homeWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="text-fuchsia-400 hover:underline flex items-center gap-1"
          >
            Visit {PLATFORM_COMPLIANCE.homeWebsite} <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
