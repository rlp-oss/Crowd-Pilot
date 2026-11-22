/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SongRequest } from '../types';

export type LoudnessTargetPreset = 'lounge_16' | 'standard_14' | 'club_11';

export interface LoudnessTargetConfig {
  id: LoudnessTargetPreset;
  label: string;
  shortLabel: string;
  targetLufs: number;
  targetRmsDbfs: number;
  headroomBoostDb: number;
}

export const LOUDNESS_TARGETS: Record<LoudnessTargetPreset, LoudnessTargetConfig> = {
  lounge_16: {
    id: 'lounge_16',
    label: 'Lounge / Bar (-16 LUFS)',
    shortLabel: '-16 LUFS',
    targetLufs: -16,
    targetRmsDbfs: -19,
    headroomBoostDb: -2.0,
  },
  standard_14: {
    id: 'standard_14',
    label: 'Live Karaoke Standard (-14 LUFS)',
    shortLabel: '-14 LUFS',
    targetLufs: -14,
    targetRmsDbfs: -16,
    headroomBoostDb: 0.0,
  },
  club_11: {
    id: 'club_11',
    label: 'High-Energy Club (-11 LUFS)',
    shortLabel: '-11 LUFS',
    targetLufs: -11,
    targetRmsDbfs: -13,
    headroomBoostDb: 2.5,
  },
};

export interface SourceGainProfile {
  sourceKey: string;
  label: string;
  estimatedLufs: number;
  baselineTrimDb: number;
  supportsWebAudioRms: boolean;
}

/**
 * Calibrated baseline gain-staging profiles per incoming karaoke source.
 * Aligns typical mastering loudness differences across CDG/local rips, YouTube,
 * Karafun, Google Drive uploads, and streaming platforms toward -14 LUFS.
 */
const SOURCE_PROFILES: Record<string, SourceGainProfile> = {
  youtube: {
    sourceKey: 'youtube',
    label: 'YouTube',
    estimatedLufs: -14.5,
    baselineTrimDb: 0.5,
    supportsWebAudioRms: false,
  },
  local: {
    sourceKey: 'local',
    label: 'Local Vault',
    estimatedLufs: -11.5,
    baselineTrimDb: -2.5,
    supportsWebAudioRms: true,
  },
  local_file: {
    sourceKey: 'local_file',
    label: 'Local File',
    estimatedLufs: -11.5,
    baselineTrimDb: -2.5,
    supportsWebAudioRms: true,
  },
  gdrive: {
    sourceKey: 'gdrive',
    label: 'Google Drive',
    estimatedLufs: -12.0,
    baselineTrimDb: -2.0,
    supportsWebAudioRms: true,
  },
  karafun: {
    sourceKey: 'karafun',
    label: 'KaraFun',
    estimatedLufs: -12.0,
    baselineTrimDb: -2.0,
    supportsWebAudioRms: false,
  },
  spotify: {
    sourceKey: 'spotify',
    label: 'Spotify',
    estimatedLufs: -14.0,
    baselineTrimDb: 0.0,
    supportsWebAudioRms: false,
  },
  apple_music: {
    sourceKey: 'apple_music',
    label: 'Apple Music',
    estimatedLufs: -16.0,
    baselineTrimDb: 2.0,
    supportsWebAudioRms: false,
  },
  amazon_music: {
    sourceKey: 'amazon_music',
    label: 'Amazon Music',
    estimatedLufs: -14.0,
    baselineTrimDb: 0.0,
    supportsWebAudioRms: false,
  },
  soundcloud: {
    sourceKey: 'soundcloud',
    label: 'SoundCloud',
    estimatedLufs: -10.5,
    baselineTrimDb: -3.5,
    supportsWebAudioRms: false,
  },
};

export interface NormalizationPreferences {
  enabled: boolean;
  targetPreset: LoudnessTargetPreset;
  limiterEnabled: boolean;
}

export interface GainStagingSnapshot {
  sourceLabel: string;
  baselineTrimDb: number;
  eraGenreTrimDb: number;
  trackTrimDb: number;
  autoRmsGainDb: number;
  totalGainDb: number;
  effectiveOutputPercent: number;
  liveRmsDbfs: number | null;
  limiterReductionDb: number;
  mode: 'bypass' | 'web_audio_rms' | 'source_gain_stage';
}

const PREFS_STORAGE_KEY = 'crowdpilot_karaoke_norm_prefs_v1';
const TRACK_TRIMS_STORAGE_KEY = 'crowdpilot_karaoke_track_trims_v1';

export function loadNormalizationPrefs(): NormalizationPreferences {
  const defaults: NormalizationPreferences = {
    enabled: true,
    targetPreset: 'standard_14',
    limiterEnabled: true,
  };
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<NormalizationPreferences>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : defaults.enabled,
      targetPreset:
        parsed.targetPreset && parsed.targetPreset in LOUDNESS_TARGETS
          ? parsed.targetPreset
          : defaults.targetPreset,
      limiterEnabled: typeof parsed.limiterEnabled === 'boolean' ? parsed.limiterEnabled : true,
    };
  } catch {
    return defaults;
  }
}

export function saveNormalizationPrefs(prefs: NormalizationPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

export function loadSavedTrackTrims(): Record<string, number> {
  try {
    const raw = localStorage.getItem(TRACK_TRIMS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTrackTrim(trackKey: string, trimDb: number): Record<string, number> {
  const current = loadSavedTrackTrims();
  const clamped = Math.max(-6, Math.min(6, Math.round(trimDb * 2) / 2));
  if (clamped === 0) {
    delete current[trackKey];
  } else {
    current[trackKey] = clamped;
  }
  try {
    // Keep map bounded to latest 250 tracks
    const entries = Object.entries(current).slice(-250);
    localStorage.setItem(TRACK_TRIMS_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
  return current;
}

export function getTrackNormalizationKey(song: SongRequest | null, resolvedYoutubeId?: string | null): string {
  if (!song) return '';
  if (resolvedYoutubeId) return `yt:${resolvedYoutubeId}`;
  if (song.youtubeId) return `yt:${song.youtubeId}`;
  const cleanTitle = (song.songTitle || '').trim().toLowerCase();
  const cleanArtist = (song.artist || '').trim().toLowerCase();
  return `track:${cleanArtist}::${cleanTitle}`;
}

export function isDirectPlayableMediaUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:audio/') || trimmed.startsWith('data:video/')) {
    return true;
  }
  if (/^\/(uploads|media|audio)\//i.test(trimmed)) return true;
  return /\.(mp3|wav|flac|m4a|ogg|aac|mp4|webm)(\?.*)?$/i.test(trimmed);
}

export function getSourceGainProfile(song: SongRequest | null, hasYoutubeId: boolean): SourceGainProfile {
  if (!song) return SOURCE_PROFILES.local;
  if (hasYoutubeId || song.source === 'youtube') return SOURCE_PROFILES.youtube;
  if (song.source && SOURCE_PROFILES[song.source]) return SOURCE_PROFILES[song.source];
  return SOURCE_PROFILES.local;
}

/**
 * Estimates gentle mastering loudness compensation based on song era/genre
 * (e.g., 70s/80s & acoustic ballads typically sit 1.5–2 dB quieter than modern
 * hyper-compressed pop/EDM/hip-hop karaoke tracks).
 */
export function estimateEraGenreTrimDb(song: SongRequest | null): number {
  if (!song) return 0;
  const era = (song.era || '').toLowerCase();
  const genre = (song.genre || '').toLowerCase();
  const title = (song.songTitle || '').toLowerCase();

  let trim = 0;
  if (/50s|60s|70s|classic|oldies|motown/.test(era) || /acoustic|piano|ballad|jazz|crooner/.test(genre) || /acoustic|piano version|stripped/.test(title)) {
    trim += 1.5;
  } else if (/80s|90s/.test(era)) {
    trim += 0.5;
  } else if (/edm|electronic|metal|hip[\s-]?hop|rap|trap|dubstep|club|dance/.test(genre)) {
    trim -= 1.5;
  }

  return Math.max(-3, Math.min(3, trim));
}

export function dbToLinearGain(db: number): number {
  return Math.pow(10, db / 20);
}

/**
 * Computes the gain-staged 0..100 player volume for cross-origin iframe players (YouTube).
 * Applies target LUFS headroom, source profile trim, era/genre mastering offset,
 * and per-track host trim while preserving headroom so loud peaks never clip.
 */
export function computeStagedPlayerVolume(params: {
  masterVolume: number; // 0..100
  isMuted: boolean;
  prefs: NormalizationPreferences;
  song: SongRequest | null;
  hasYoutubeId: boolean;
  trackTrimDb: number;
  autoRmsGainDb?: number;
  useWebAudioEngine?: boolean;
}): GainStagingSnapshot {
  const {
    masterVolume,
    isMuted,
    prefs,
    song,
    hasYoutubeId,
    trackTrimDb,
    autoRmsGainDb = 0,
    useWebAudioEngine = false,
  } = params;

  const profile = getSourceGainProfile(song, hasYoutubeId);
  const clampedMaster = Math.max(0, Math.min(100, masterVolume));

  if (!prefs.enabled || !song) {
    return {
      sourceLabel: profile.label,
      baselineTrimDb: 0,
      eraGenreTrimDb: 0,
      trackTrimDb: 0,
      autoRmsGainDb: 0,
      totalGainDb: 0,
      effectiveOutputPercent: isMuted ? 0 : clampedMaster,
      liveRmsDbfs: null,
      limiterReductionDb: 0,
      mode: 'bypass',
    };
  }

  const targetCfg = LOUDNESS_TARGETS[prefs.targetPreset] || LOUDNESS_TARGETS.standard_14;
  const eraGenreTrimDb = estimateEraGenreTrimDb(song);
  const clampedTrackTrim = Math.max(-6, Math.min(6, trackTrimDb));

  // Keep YouTube baseline headroom (-2.5 dB reference ceiling) so positive trims actually have room to boost quiet songs!
  const youtubeHeadroomRefDb = useWebAudioEngine ? 0 : -2.0;
  const totalGainDb = Math.max(
    -12,
    Math.min(
      12,
      profile.baselineTrimDb +
        eraGenreTrimDb +
        targetCfg.headroomBoostDb +
        clampedTrackTrim +
        (useWebAudioEngine ? autoRmsGainDb : youtubeHeadroomRefDb)
    )
  );

  const linear = dbToLinearGain(totalGainDb);
  const stagedPercent = isMuted
    ? 0
    : Math.max(0, Math.min(100, Math.round(clampedMaster * linear)));

  return {
    sourceLabel: profile.label,
    baselineTrimDb: profile.baselineTrimDb,
    eraGenreTrimDb,
    trackTrimDb: clampedTrackTrim,
    autoRmsGainDb: useWebAudioEngine ? autoRmsGainDb : 0,
    totalGainDb: Math.round(totalGainDb * 10) / 10,
    effectiveOutputPercent: stagedPercent,
    liveRmsDbfs: null,
    limiterReductionDb: 0,
    mode: useWebAudioEngine ? 'web_audio_rms' : 'source_gain_stage',
  };
}

/**
 * Real-time Web Audio API Gain-Staging + RMS Auto-Leveling + Brickwall Limiter Graph
 * for direct local/vault/cloud HTMLAudioElement playback inside the Karaoke Master Deck.
 */
export class KaraokeWebAudioGainStager {
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private inputTrimGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private attachedEl: HTMLAudioElement | null = null;
  private timeDomainBuffer: Float32Array<ArrayBuffer> | null = null;
  private smoothedRmsGainDb = 0;

  public attach(audioEl: HTMLAudioElement): boolean {
    if (this.attachedEl === audioEl && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;

      const ctx = new AudioCtx();
      const sourceNode = ctx.createMediaElementSource(audioEl);

      const inputTrimGain = ctx.createGain();
      inputTrimGain.gain.value = 1.0;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.85;

      // Studio brickwall safety limiter to prevent digital clipping on sudden peaks
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -2.0;
      limiter.knee.value = 4.0;
      limiter.ratio.value = 12.0;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;

      sourceNode.connect(inputTrimGain);
      inputTrimGain.connect(analyser);
      analyser.connect(limiter);
      limiter.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.ctx = ctx;
      this.sourceNode = sourceNode;
      this.inputTrimGain = inputTrimGain;
      this.analyser = analyser;
      this.limiter = limiter;
      this.masterGain = masterGain;
      this.attachedEl = audioEl;
      this.timeDomainBuffer = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      this.smoothedRmsGainDb = 0;
      return true;
    } catch {
      return false;
    }
  }

  public resetAutoLeveler(): void {
    this.smoothedRmsGainDb = 0;
  }

  public setOutputParams(params: {
    masterVolume: number; // 0..100
    isMuted: boolean;
    fadeMultiplier?: number; // 0..1
    normalizationEnabled: boolean;
    limiterEnabled: boolean;
    staticTrimDb: number;
  }): void {
    if (!this.ctx || !this.inputTrimGain || !this.masterGain || !this.limiter) return;
    const now = this.ctx.currentTime;
    const fade = params.fadeMultiplier ?? 1;
    const linearMaster = params.isMuted ? 0 : Math.max(0, Math.min(1, (params.masterVolume / 100) * fade));

    this.masterGain.gain.setTargetAtTime(linearMaster, now, 0.025);

    if (params.normalizationEnabled) {
      const combinedDb = Math.max(-12, Math.min(12, params.staticTrimDb + this.smoothedRmsGainDb));
      this.inputTrimGain.gain.setTargetAtTime(dbToLinearGain(combinedDb), now, 0.08);
    } else {
      this.inputTrimGain.gain.setTargetAtTime(1.0, now, 0.04);
    }

    // Toggle safety limiter compression ratio cleanly
    if (params.normalizationEnabled && params.limiterEnabled) {
      this.limiter.threshold.setTargetAtTime(-2.0, now, 0.03);
      this.limiter.ratio.setTargetAtTime(12.0, now, 0.03);
    } else {
      this.limiter.threshold.setTargetAtTime(0.0, now, 0.03);
      this.limiter.ratio.setTargetAtTime(1.0, now, 0.03);
    }
  }

  /**
   * Samples current RMS loudness and updates automatic gain-staging smoothly.
   * Ignores silence/quiet intros below -48 dBFS to prevent noise-floor pumping.
   */
  public sampleAndAdjust(params: {
    targetPreset: LoudnessTargetPreset;
    normalizationEnabled: boolean;
    staticTrimDb: number;
  }): { rmsDbfs: number; autoRmsGainDb: number; limiterReductionDb: number } {
    if (!this.ctx || !this.analyser || !this.timeDomainBuffer || !this.inputTrimGain || !this.limiter) {
      return { rmsDbfs: -60, autoRmsGainDb: 0, limiterReductionDb: 0 };
    }

    this.analyser.getFloatTimeDomainData(this.timeDomainBuffer);
    let sumSq = 0;
    for (let i = 0; i < this.timeDomainBuffer.length; i += 1) {
      const s = this.timeDomainBuffer[i];
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / this.timeDomainBuffer.length);
    const rmsDbfs = rms > 1e-5 ? Math.max(-60, 20 * Math.log10(rms)) : -60;

    if (params.normalizationEnabled && rmsDbfs > -48) {
      const targetRms = LOUDNESS_TARGETS[params.targetPreset]?.targetRmsDbfs ?? -16;
      const desiredDeltaDb = Math.max(-9, Math.min(9, targetRms - rmsDbfs));
      // Smooth attack (faster down on loud tracks, gentle upward lift on quiet tracks)
      const alpha = desiredDeltaDb < this.smoothedRmsGainDb ? 0.18 : 0.06;
      this.smoothedRmsGainDb = this.smoothedRmsGainDb + (desiredDeltaDb - this.smoothedRmsGainDb) * alpha;

      const combinedDb = Math.max(-12, Math.min(12, params.staticTrimDb + this.smoothedRmsGainDb));
      this.inputTrimGain.gain.setTargetAtTime(dbToLinearGain(combinedDb), this.ctx.currentTime, 0.12);
    }

    const reduction = Number.isFinite(this.limiter.reduction) ? Math.min(0, this.limiter.reduction) : 0;
    return {
      rmsDbfs: Math.round(rmsDbfs * 10) / 10,
      autoRmsGainDb: Math.round(this.smoothedRmsGainDb * 10) / 10,
      limiterReductionDb: Math.round(reduction * 10) / 10,
    };
  }

  public dispose(): void {
    try {
      this.sourceNode?.disconnect();
      this.inputTrimGain?.disconnect();
      this.analyser?.disconnect();
      this.limiter?.disconnect();
      this.masterGain?.disconnect();
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close().catch(() => {});
      }
    } catch {}
    this.ctx = null;
    this.sourceNode = null;
    this.inputTrimGain = null;
    this.analyser = null;
    this.limiter = null;
    this.masterGain = null;
    this.attachedEl = null;
  }
}
