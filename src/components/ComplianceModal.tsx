import React, { useState } from 'react';
import { PLATFORM_COMPLIANCE } from '../data/subscriptionPlans';
import {
  X,
  ShieldCheck,
  FileText,
  Lock,
  ExternalLink,
  Mail,
  Scale,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface ComplianceModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'terms' | 'privacy' | 'music_disclaimer' | 'cookies';
}

export const ComplianceModal: React.FC<ComplianceModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms',
}) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy' | 'music_disclaimer' | 'cookies'>(initialTab);

  if (!isOpen) return null;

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
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white font-display">
                  Platform Compliance &amp; Legal Center
                </h2>
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  Updated 2026
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Official terms, privacy standards, and public performance operating disclaimers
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

        {/* TABS */}
        <div className="px-6 py-2.5 bg-neutral-950/80 border-b border-neutral-800 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('terms')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'terms'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
            }`}
          >
            Terms of Service
          </button>
          <button
            onClick={() => setActiveTab('privacy')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'privacy'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
            }`}
          >
            Privacy Policy (GDPR/CCPA)
          </button>
          <button
            onClick={() => setActiveTab('music_disclaimer')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'music_disclaimer'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
            }`}
          >
            Music &amp; Performance Rights
          </button>
          <button
            onClick={() => setActiveTab('cookies')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'cookies'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800'
            }`}
          >
            Cookies &amp; Storage
          </button>
        </div>

        {/* BODY */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs text-neutral-300 leading-relaxed">
          {activeTab === 'terms' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">1. Master Terms of Service &amp; Host Operating Agreement</h3>
              <p>
                Welcome to CrowdPilot Live, an interactive live event, multi-console DJ mixer, crowd trivia, and karaoke broadcast system provided through{' '}
                <a href={PLATFORM_COMPLIANCE.homeWebsite} target="_blank" rel="noopener noreferrer" className="text-emerald-400 underline">
                  {PLATFORM_COMPLIANCE.homeWebsite}
                </a>{' '}
                by Rhythm Logic Publishing.
              </p>

              <h4 className="text-xs font-bold text-white pt-2">2. Free Guest Console vs. Host Deck Subscriptions</h4>
              <p>
                The CrowdPilot mobile guest application is provided completely <strong>free of charge</strong> to audience members, fans, trivia competitors, and karaoke singers. Audience members do not require a paid pass to scan room QR codes, submit song requests, vote in polls, rate performers, or spin prize wheels.
              </p>
              <p>
                Authoritative host operations, including dual-deck DJ controls, crossfader blending, custom soundpad synthesizer triggers, video drops, automated Autopilot sequencing, and tournament management, require an active Host Pass or Subscription (Party Pass, One-Week Pass, Creator/Streaming, Pro DJ, or Business Tier).
              </p>

              <h4 className="text-xs font-bold text-white pt-2">3. Acceptable Use &amp; Audio Integrity</h4>
              <p>
                Hosts agree to utilize the platform in compliance with all applicable local, national, and international laws. Unauthorized distribution of pirated stem tracks or copyright-infringing media files is strictly prohibited. CrowdPilot provides real-time signal mixing and event coordination tools; users retain sole responsibility for media played through local audio inputs.
              </p>

              <h4 className="text-xs font-bold text-white pt-2">4. Payment Processing</h4>
              <p>
                Subscription billing is processed securely through Stripe. Charges for subscriptions and passes will reflect the recipient account designated for the application ({PLATFORM_COMPLIANCE.stripeRecipientEmail}). Inquiries regarding refunds or billing cancellations may be directed to{' '}
                <a href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}`} className="text-emerald-400 underline">
                  {PLATFORM_COMPLIANCE.contactEmail}
                </a>.
              </p>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">Privacy Policy &amp; Data Protection (GDPR / CCPA / PIPEDA)</h3>
              <p>
                Rhythm Logic Publishing respects your privacy. This policy describes how we collect, protect, and handle data transmitted across CrowdPilot Live sessions.
              </p>

              <h4 className="text-xs font-bold text-white pt-2">1. Anonymous Audience Polling &amp; Voting</h4>
              <p>
                To preserve audience trust during vocal competitions and game shows, <strong>all crowd ratings (1–10 star ratings) are collected anonymously</strong>. Audience member IDs are salted and hashed solely to enforce a single-vote-per-device rule without linking personal identities to specific voting records.
              </p>

              <h4 className="text-xs font-bold text-white pt-2">2. Data Security &amp; Storage Isolation</h4>
              <p>
                Registered host passwords and credentials are cryptographically protected using bcrypt and stored in compliance with AES-256-GCM standards. We never sell, lease, or monetize user data with third-party data brokers.
              </p>

              <h4 className="text-xs font-bold text-white pt-2">3. User Rights &amp; Data Deletion</h4>
              <p>
                Users across the European Union (GDPR), California (CCPA), and Canada (PIPEDA) have the right to request access to or deletion of their account profile and visit history at any time. Simply email{' '}
                <a href={`mailto:${PLATFORM_COMPLIANCE.contactEmail}`} className="text-emerald-400 underline">
                  {PLATFORM_COMPLIANCE.contactEmail}
                </a>{' '}
                with your registered username.
              </p>
            </div>
          )}

          {activeTab === 'music_disclaimer' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">Music Copyright &amp; Public Performance Disclaimer</h3>
              <div className="p-4 rounded-2xl bg-neutral-950 border border-amber-500/40 text-amber-200">
                <div className="flex items-center gap-2 font-bold mb-1">
                  <AlertCircle className="w-4 h-4 text-amber-400" />
                  <span>Important Legal Notice</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  CrowdPilot Live is a technology platform for event coordination, dual-deck audio signal routing, crowd trivia, and live karaoke queue management. It does not sell musical compositions, master recordings, or blanket public performance exemptions.
                </p>
              </div>

              <p>
                Under copyright legislation globally (including the U.S. Copyright Act, Canadian Copyright Act, UK Copyright Designs and Patents Act, and Australian Copyright Act), <strong>the commercial venue or event organizer</strong> hosting a public performance of copyrighted musical works is responsible for maintaining blanket public performance licenses with applicable local societies (e.g. ASCAP, BMI, SESAC, Entandem/SOCAN, PPL PRS, OneMusic).
              </p>
              <p>
                Hosts and DJs are responsible for ensuring that all karaoke backing tracks (MP3+G, WAV, MP4) operated during their sets have been legitimately purchased and licensed from authorized commercial producers.
              </p>
            </div>
          )}

          {activeTab === 'cookies' && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-white">Cookies &amp; Local Session Storage Notice</h3>
              <p>
                CrowdPilot Live utilizes minimal browser local storage strictly for essential functional operations:
              </p>
              <ul className="space-y-2 list-disc pl-5 text-neutral-300">
                <li>
                  <strong>Session Tokens:</strong> Storing JWT authentication tokens so hosts and singers remain signed into their active sessions.
                </li>
                <li>
                  <strong>Device Nickname:</strong> Remembering your chosen performer handle and guest player ID so you don't have to re-type it during rapid trivia battles.
                </li>
                <li>
                  <strong>Audio Volume &amp; Sound Mute:</strong> Saving your local DJ monitor volume and stage speaker settings.
                </li>
              </ul>
              <p>
                We do NOT deploy third-party advertising cookies, ad tracking beacons, or cross-site fingerprinting scripts.
              </p>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex flex-wrap items-center justify-between text-xs text-neutral-500 shrink-0 gap-2">
          <div className="flex items-center gap-2">
            <span>Direct legal correspondence:</span>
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
