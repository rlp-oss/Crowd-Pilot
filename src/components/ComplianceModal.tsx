import React, { useState, useEffect } from 'react';
import { PLATFORM_COMPLIANCE } from '../data/subscriptionPlans';
import type { ComplianceModalTab, User } from '../types';
import {
  X,
  ExternalLink,
  Mail,
  Scale,
  AlertCircle,
  Download,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  BellOff,
  Bell,
} from 'lucide-react';

interface ComplianceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: ComplianceModalTab;
  currentUser?: User | null;
  onUserUpdated?: (user: User) => void;
  onAccountDeleted?: () => void;
}

export const ComplianceModal: React.FC<ComplianceModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms',
  currentUser = null,
  onUserUpdated,
  onAccountDeleted,
}) => {
  const [activeTab, setActiveTab] = useState<ComplianceModalTab>(initialTab);
  const [caslOptIn, setCaslOptIn] = useState<boolean>(Boolean(currentUser?.caslMarketingOptIn));
  const [caslLoading, setCaslLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [deleteStepOpen, setDeleteStepOpen] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setCaslOptIn(Boolean(currentUser?.caslMarketingOptIn));
      setStatusNotice(null);
      setDeleteStepOpen(false);
      setDeleteConfirmInput('');
    }
  }, [isOpen, initialTab, currentUser]);

  if (!isOpen) return null;

  const getToken = () => localStorage.getItem('pulsebeat_token') || '';
  const isRegisteredAccount = Boolean(currentUser && getToken() && getToken() !== 'demo_guest_token');

  const handleToggleCaslConsent = async (nextOptIn: boolean) => {
    setStatusNotice(null);
    const token = getToken();
    if (!token || token === 'demo_guest_token') {
      setStatusNotice({ type: 'error', text: 'Sign in with a registered account to manage CASL email preferences.' });
      return;
    }

    setCaslLoading(true);
    try {
      const res = await fetch('/api/privacy/marketing-consent', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ optIn: nextOptIn }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update CASL preference.');
      }
      setCaslOptIn(Boolean(data.caslMarketingOptIn));
      if (data.user && onUserUpdated) {
        onUserUpdated(data.user);
      }
      setStatusNotice({ type: 'success', text: data.message });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update email consent right now.',
      });
    } finally {
      setCaslLoading(false);
    }
  };

  const handleExportPersonalData = async () => {
    setStatusNotice(null);
    const token = getToken();
    if (!token || token === 'demo_guest_token') {
      setStatusNotice({ type: 'error', text: 'Sign in with a registered account to download your personal data.' });
      return;
    }

    setExportLoading(true);
    try {
      const res = await fetch('/api/privacy/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Could not generate personal data export.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `crowdpilot-personal-data-${currentUser?.id || 'export'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusNotice({
        type: 'success',
        text: 'Your personal data portability export (JSON) has been downloaded under PIPEDA & Quebec Law 25.',
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Data export failed.',
      });
    } finally {
      setExportLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setStatusNotice(null);
    if (deleteConfirmInput.trim().toUpperCase() !== 'DELETE') {
      setStatusNotice({ type: 'error', text: 'Type DELETE to confirm permanent account erasure.' });
      return;
    }
    const token = getToken();
    if (!token || token === 'demo_guest_token') {
      setStatusNotice({ type: 'error', text: 'Sign in with a registered account to delete it.' });
      return;
    }

    setDeleteLoading(true);
    try {
      const res = await fetch('/api/privacy/account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ confirmDelete: 'DELETE' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not delete account.');
      }
      localStorage.removeItem('pulsebeat_token');
      localStorage.removeItem('crowdpilot_saved_email');
      if (onAccountDeleted) onAccountDeleted();
      onClose();
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Account deletion failed.',
      });
    } finally {
      setDeleteLoading(false);
    }
  };

  const tabs: Array<{ id: ComplianceModalTab; label: string }> = [
    { id: 'terms', label: 'Terms & Canadian Law' },
    { id: 'privacy', label: 'Privacy (PIPEDA & Law 25)' },
    { id: 'casl', label: 'CASL Anti-Spam' },
    { id: 'music_disclaimer', label: 'Music & Copyright' },
    { id: 'rights', label: 'Your Data & Rights' },
    { id: 'cookies', label: 'Cookies & Storage' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[95vh] flex flex-col">
        {/* MODAL HEADER */}
        <div className="px-6 py-5 border-b border-neutral-800 bg-neutral-950 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-600/30">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-black text-white font-display">
                  Canadian Legal &amp; Privacy Compliance Center
                </h2>
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  Canada · 2026
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                PIPEDA, Quebec Law 25, CASL, Canadian Copyright Act &amp; Consumer Protection disclosures
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close legal center"
            className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-neutral-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* TABS */}
        <div className="px-6 py-2.5 bg-neutral-950/80 border-b border-neutral-800 flex items-center gap-2 overflow-x-auto shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-neutral-300 leading-relaxed">
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">1. Terms of Service &amp; Canadian Governing Law</h3>
              <p>
                Welcome to CrowdPilot ({' '}
                <a href={PLATFORM_COMPLIANCE.homeWebsite} target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">
                  {PLATFORM_COMPLIANCE.homeWebsite}
                </a>
                ), operated by <strong>{PLATFORM_COMPLIANCE.publisher}</strong>. These Terms are governed by the federal laws of Canada and the applicable provincial laws of Canada where you reside, without limiting any non-waivable statutory rights under provincial Consumer Protection Acts (including Ontario, British Columbia, Alberta, and the Quebec Consumer Protection Act).
              </p>

              <h4 className="text-xs font-bold text-white pt-1">2. Free Player Access vs. Paid Host Plans (All-In CAD Pricing)</h4>
              <p>
                Audience members, karaoke singers, and trivia players access CrowdPilot <strong>100% free of charge</strong> with no credit card required. Paid Host plans unlock the Host Console, built-in YouTube Karaoke Search, and commercial features.
              </p>
              <p>
                In compliance with the <strong>Competition Act (Canada)</strong> all-in pricing rules, all plan prices are clearly displayed in <strong>Canadian Dollars (CAD)</strong> with no hidden platform surcharges. Applicable Canadian sales taxes (<strong>GST, HST, QST, or PST</strong>) are displayed transparently at Stripe Checkout prior to payment confirmation.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-neutral-300">
                <li>
                  <strong>One-Time Event Passes (Party Pass 24h &amp; One Week Pass 7d):</strong> Non-renewing one-time CAD payments that expire automatically at the end of the pass window.
                </li>
                <li>
                  <strong>Monthly Subscriptions (Creator, Pro DJ, Commercial Business):</strong> Auto-renew monthly in CAD until cancelled. You may cancel anytime with one click via <strong>Manage Billing</strong> (Stripe Customer Portal) or by emailing{' '}
                  <a href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}`} className="text-emerald-400 underline">
                    {PLATFORM_COMPLIANCE.contactEmail}
                  </a>
                  ; access remains active until the end of your current paid billing cycle.
                </li>
                <li>
                  <strong>Age of Majority:</strong> Purchasing a paid Host Pass or Subscription requires that you have reached the legal age of majority in your province or territory (18 or 19).
                </li>
              </ul>

              <h4 className="text-xs font-bold text-white pt-1">3. Live Contests, Prize Wheels &amp; Trivia (Criminal Code s. 206 &amp; Competition Act s. 74.06)</h4>
              <div className="p-3.5 rounded-xl bg-neutral-950 border border-amber-500/30 text-neutral-200 space-y-1.5">
                <p className="font-bold text-amber-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Important Notice for Canadian Hosts Running Giveaways or Prizes</span>
                </p>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  CrowdPilot provides interactive software tools (Trivia, Singer Fortune Wheel, Music Bingo, Vocal Competitions) for entertainment. If a host or venue awards real prizes, bar tabs, or cash in Canada, <strong>the host or venue is solely responsible</strong> for complying with Canadian contest laws—including ensuring &ldquo;No Purchase Necessary&rdquo; entry where required, administering a <strong>time-limited mathematical skill-testing question</strong> before awarding chance-based prizes under <em>Criminal Code</em> s. 206, disclosing material odds and rules under <em>Competition Act</em> s. 74.06, and complying with any applicable provincial gaming or Quebec contest regulations.
                </p>
              </div>

              <h4 className="text-xs font-bold text-white pt-1">4. Third-Party Hardware, MIDI Controllers &amp; Trademarks</h4>
              <p>
                CrowdPilot supports standard class-compliant USB MIDI controllers via the W3C Web MIDI API and provides convenience mapping presets for common DJ hardware. All brand names, product names, and controller models are trademarks of their respective owners. CrowdPilot is not affiliated with or endorsed by them.
              </p>

              <h4 className="text-xs font-bold text-white pt-1">5. Billing &amp; Legal Contact</h4>
              <p>
                Payments are processed securely via Stripe. For billing support, refund requests, or legal notices, email{' '}
                <a href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}`} className="text-emerald-400 underline">
                  {PLATFORM_COMPLIANCE.contactEmail}
                </a>
                .
              </p>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">
                Canadian Privacy Policy (PIPEDA, Quebec Law 25, AB/BC PIPA)
              </h3>
              <p>
                <strong>{PLATFORM_COMPLIANCE.publisher}</strong> is committed to protecting personal information in accordance with Canada&rsquo;s federal <strong>Personal Information Protection and Electronic Documents Act (PIPEDA)</strong>, Quebec&rsquo;s <strong>Act respecting the protection of personal information in the private sector (Law 25)</strong>, and substantially similar provincial privacy laws (Alberta PIPA and British Columbia PIPA).
              </p>

              <h4 className="text-xs font-bold text-white pt-1">1. Designated Privacy Officer</h4>
              <p>
                Our Privacy Officer oversees compliance with PIPEDA and Quebec Law 25. To exercise privacy rights, report a concern, or request manual assistance, contact:{' '}
                <a href={`mailto:${PLATFORM_COMPLIANCE.privacyOfficerEmail}`} className="text-emerald-400 underline font-semibold">
                  {PLATFORM_COMPLIANCE.privacyOfficerEmail}
                </a>
                .
              </p>

              <h4 className="text-xs font-bold text-white pt-1">2. Personal Information Collected &amp; Purpose Limitation</h4>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Registered Accounts (Hosts &amp; Players):</strong> Display name/stage alias, email address, hashed password (bcrypt), consent timestamps, and optional gameplay stats—used solely to operate your account, verify paid host access, and run live room sessions.
                </li>
                <li>
                  <strong>Anonymous Crowd Voting:</strong> All 1–10 karaoke crowd ratings are anonymized using salted one-way hashes to prevent duplicate voting without exposing individual voter identities.
                </li>
                <li>
                  <strong>No Data Selling:</strong> We never sell, rent, or trade personal information to data brokers or third-party ad networks.
                </li>
              </ul>

              <h4 className="text-xs font-bold text-white pt-1">3. Canadian Hosting &amp; Cross-Border Transfer Disclosure</h4>
              <p>
                Core CrowdPilot application hosting and PostgreSQL storage are provisioned on Canadian cloud infrastructure (Canner.ca). Certain essential third-party processors—specifically <strong>Stripe</strong> (payment processing) and <strong>YouTube / Google</strong> (embedded media playback and optional YouTube Data API search)—may process technical or billing data outside Canada or Quebec, where it may be subject to foreign laws.
              </p>

              <h4 className="text-xs font-bold text-white pt-1">4. Security Safeguards, Retention &amp; Breach Reporting</h4>
              <p>
                Passwords are salted and hashed with bcrypt and user profile records are encrypted at rest with AES-256-GCM. Personal data is retained only as long as your account remains active (or as required by CRA tax/accounting retention rules for paid invoices, typically 6 years). In the event of a breach of security safeguards posing a <strong>real risk of significant harm (RROSH)</strong>, we follow PIPEDA and Quebec Law 25 mandatory notification rules by notifying affected individuals and the Office of the Privacy Commissioner of Canada (OPC) / Commission d&rsquo;accès à l&rsquo;information (CAI) as soon as feasible and maintaining a breach register.
              </p>
            </div>
          )}

          {activeTab === 'casl' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">
                Canada&rsquo;s Anti-Spam Legislation (CASL — S.C. 2010, c. 23)
              </h3>
              <p>
                CrowdPilot strictly complies with <strong>Canada&rsquo;s Anti-Spam Legislation (CASL)</strong> for all Commercial Electronic Messages (CEMs):
              </p>

              <ul className="list-disc pl-5 space-y-2">
                <li>
                  <strong>Express Opt-In Only (Never Pre-Checked):</strong> Promotional product updates, seasonal offers, and win-back messages are strictly opt-in. Our sign-up checkbox for promotional emails is unchecked by default and separate from Terms &amp; Privacy acceptance.
                </li>
                <li>
                  <strong>Transactional Messages Exempt Under CASL:</strong> Essential service communications—such as Stripe payment receipts, security notices, and account-requested verifications—are sent solely to fulfill your requested service.
                </li>
                <li>
                  <strong>Clear Sender Identification:</strong> Every message identifies <strong>Great Canadian Hub / CrowdPilot</strong>, our website ({PLATFORM_COMPLIANCE.homeWebsite}), and our direct contact email ({PLATFORM_COMPLIANCE.contactEmail}).
                </li>
                <li>
                  <strong>Instant, Zero-Cost Unsubscribe:</strong> You may withdraw marketing consent at any time inside the{' '}
                  <button
                    type="button"
                    onClick={() => setActiveTab('rights')}
                    className="text-emerald-400 underline font-semibold cursor-pointer"
                  >
                    Your Data &amp; Rights
                  </button>{' '}
                  tab (processed immediately) or by emailing{' '}
                  <a href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}?subject=UNSUBSCRIBE`} className="text-emerald-400 underline">
                    {PLATFORM_COMPLIANCE.contactEmail}
                  </a>{' '}
                  (honoured well within CASL&rsquo;s 10-business-day statutory limit).
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'music_disclaimer' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">
                Canadian Copyright Act &amp; Public Performance Licensing
              </h3>
              <div className="p-4 rounded-2xl bg-neutral-950 border border-amber-500/40 text-amber-200">
                <div className="flex items-center gap-2 font-bold mb-1">
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  <span>Canadian Venue &amp; Host Licensing Notice</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  CrowdPilot is a software console for karaoke queue management, dual-deck DJ routing, and crowd games. It does not grant blanket public performance licences, sell copyrighted master recordings, or replace commercial music licensing.
                </p>
              </div>

              <p>
                Under the <strong>Copyright Act (Canada)</strong> (R.S.C., 1985, c. C-42), any Canadian business, bar, restaurant, lounge, hall, or commercial event organizer playing recorded music or hosting live karaoke in public must maintain active public performance licences through{' '}
                <strong>Entandem</strong> (the joint licensing agency for <strong>SOCAN</strong>—including SOCAN Tariff 19 for karaoke bars/restaurants and Tariff 18/21 for events—and <strong>Re:Sound</strong>).
              </p>
              <p>
                <strong>Built-In YouTube Search &amp; Playback:</strong> Paid Host plans stream YouTube videos strictly through the official YouTube IFrame Player API without downloading, ripping, or stripping YouTube&rsquo;s player or advertisements. Commercial venues and hosts remain solely responsible for verifying compliance with YouTube&rsquo;s Terms of Service and maintaining required local commercial music/AV licences for public display.
              </p>
              <p>
                <strong>Canadian Notice-and-Notice Copyright Reporting:</strong> Copyright owners or agents wishing to send a notice under Canada&rsquo;s Copyright Act Notice-and-Notice regime may direct correspondence to{' '}
                <a href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}`} className="text-emerald-400 underline font-semibold">
                  {PLATFORM_COMPLIANCE.contactEmail}
                </a>
                .
              </p>
            </div>
          )}

          {activeTab === 'rights' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">
                  Your Canadian Privacy &amp; CASL Self-Service Controls
                </h3>
              </div>
              <p>
                Under <strong>PIPEDA</strong> and <strong>Quebec Law 25</strong>, you have the right to access and export your personal data in a structured, portable format, withdraw CASL marketing consent immediately, or permanently delete your account.
              </p>

              {statusNotice && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    statusNotice.type === 'success'
                      ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {statusNotice.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  )}
                  <span>{statusNotice.text}</span>
                </div>
              )}

              {!isRegisteredAccount ? (
                <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-2">
                  <p className="font-semibold text-white">Sign in to use instant self-service privacy tools</p>
                  <p className="text-neutral-400">
                    Guest sessions do not create a server account. If you have a registered CrowdPilot account, sign in to download your JSON data export, update CASL email preferences, or permanently erase your account—or email our Privacy Officer directly at{' '}
                    <a href={`mailto:${PLATFORM_COMPLIANCE.privacyOfficerEmail}`} className="text-emerald-400 underline">
                      {PLATFORM_COMPLIANCE.privacyOfficerEmail}
                    </a>
                    .
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* 1. CASL Consent Toggle */}
                  <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-bold text-white flex items-center gap-1.5">
                        {caslOptIn ? (
                          <Bell className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <BellOff className="w-3.5 h-3.5 text-neutral-400" />
                        )}
                        <span>CASL Promotional Email Consent</span>
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        Status:{' '}
                        <strong className={caslOptIn ? 'text-emerald-400' : 'text-neutral-300'}>
                          {caslOptIn ? 'Opted In (Updates Enabled)' : 'Unsubscribed (Essential Account Notices Only)'}
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={caslLoading}
                      onClick={() => handleToggleCaslConsent(!caslOptIn)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                        caslOptIn
                          ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {caslLoading
                        ? 'Saving...'
                        : caslOptIn
                          ? 'Unsubscribe Now (CASL)'
                          : 'Opt In to Product Updates'}
                    </button>
                  </div>

                  {/* 2. Data Export */}
                  <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-bold text-white">Download My Personal Data (PIPEDA / Law 25 Portability)</p>
                      <p className="text-[11px] text-neutral-400">
                        Export a machine-readable JSON copy of your profile, consent timestamps, and plan history for{' '}
                        <span className="text-neutral-200 font-mono">{currentUser?.email}</span>.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={exportLoading}
                      onClick={handleExportPersonalData}
                      className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap disabled:opacity-50"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{exportLoading ? 'Exporting...' : 'Download JSON'}</span>
                    </button>
                  </div>

                  {/* 3. Permanent Account Deletion */}
                  <div className="p-4 rounded-2xl bg-neutral-950 border border-rose-900/50 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-bold text-rose-300">Permanently Delete Account &amp; Personal Data</p>
                        <p className="text-[11px] text-neutral-400">
                          Cancels any active recurring Stripe subscription and permanently removes your account profile from CrowdPilot servers.
                        </p>
                      </div>
                      {!deleteStepOpen && (
                        <button
                          type="button"
                          onClick={() => setDeleteStepOpen(true)}
                          className="px-3.5 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/50 text-rose-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete My Account</span>
                        </button>
                      )}
                    </div>

                    {deleteStepOpen && (
                      <div className="pt-3 border-t border-rose-900/40 space-y-2.5">
                        <p className="text-[11px] text-rose-200">
                          This action cannot be undone. Type <strong className="font-mono text-white">DELETE</strong> below to confirm permanent erasure:
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={deleteConfirmInput}
                            onChange={(e) => setDeleteConfirmInput(e.target.value)}
                            placeholder="Type DELETE"
                            className="flex-1 bg-neutral-900 border border-rose-800/60 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-rose-500"
                          />
                          <button
                            type="button"
                            disabled={deleteLoading}
                            onClick={handleDeleteAccount}
                            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            {deleteLoading ? 'Deleting...' : 'Confirm Permanent Deletion'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteStepOpen(false);
                              setDeleteConfirmInput('');
                            }}
                            className="px-3 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'cookies' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">Cookies &amp; Essential Local Storage Notice</h3>
              <p>
                In keeping with Quebec Law 25 and PIPEDA privacy-by-default standards, CrowdPilot deploys <strong>zero third-party advertising trackers, behavioral profiling pixels, or cross-site ad cookies</strong>. Local browser storage is used strictly for essential functionality:
              </p>
              <ul className="space-y-2 list-disc pl-5 text-neutral-300">
                <li>
                  <strong>Authentication Session:</strong> Keeps hosts and players signed into their active live session.
                </li>
                <li>
                  <strong>Performer Handle &amp; Room Preference:</strong> Remembers your chosen guest nickname so you do not have to re-enter it between trivia rounds.
                </li>
                <li>
                  <strong>Console Audio &amp; Layout Settings:</strong> Saves your local DJ booth panel layout and monitor volume preferences.
                </li>
              </ul>
              <p>
                When a paid Host loads a YouTube video inside the embedded YouTube IFrame Player or clicks through to Stripe Checkout, YouTube/Google and Stripe apply their own strictly necessary session/fraud-prevention cookies on their domains.
              </p>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex flex-wrap items-center justify-between text-xs text-neutral-500 shrink-0 gap-2">
          <div className="flex items-center gap-2">
            <span>Privacy Officer &amp; Legal Contact:</span>
            <a
              href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}`}
              className="text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
            >
              <Mail className="w-3.5 h-3.5" />
              {PLATFORM_COMPLIANCE.contactEmail}
            </a>
          </div>

          <a
            href={PLATFORM_COMPLIANCE.homeWebsite}
            target="_blank"
            rel="noopener noreferrer"
            className="text-neutral-400 hover:text-white flex items-center gap-1"
          >
            {PLATFORM_COMPLIANCE.homeWebsite} <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>
    </div>
  );
};
