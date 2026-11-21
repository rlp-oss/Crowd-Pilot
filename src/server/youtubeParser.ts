import { StreamingPlaylistItem } from '../types/index.js';

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
]);

const PLAYLIST_ID_RE = /^[A-Za-z0-9_-]{10,80}$/;
const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

export interface YouTubeParseResult {
  success: boolean;
  platform: 'youtube';
  playlistTitle?: string;
  sourceUrl: string;
  trackCount?: number;
  estimatedDurationMin?: number;
  tracks?: StreamingPlaylistItem[];
  error?: string;
}

function sanitizeText(value: unknown, maxLen = 180): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function parseDurationText(text: string): number {
  const parts = text
    .trim()
    .split(':')
    .map((p) => Number.parseInt(p, 10));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 210;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1 && parts[0] > 0) return parts[0];
  return 210;
}

function parseArtistAndTitle(rawTitle: string, channelName?: string): { title: string; artist: string } {
  const cleaned = sanitizeText(rawTitle, 180);
  const fallbackChannel = sanitizeText(channelName || 'YouTube Karaoke', 80);

  // Strip common karaoke channel tails after "|" or "//"
  const mainPart = cleaned.split(/\s+\|\s+|\s+\/\/\s+/)[0].trim();

  // Split on " - " or " – " or " — "
  const dashMatch = mainPart.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (dashMatch) {
    const left = dashMatch[1].trim();
    const right = dashMatch[2].trim();

    // Detect Sing King / Karafun patterns: "Artist - Song (Karaoke Version)" vs "Song - Artist (Karaoke)"
    const rightHasKaraokeTag = /\((?:official\s+)?(?:karaoke|instrumental|lyrics|sing\s*king|backing)[^)]*\)/i.test(right)
      || /\[(?:karaoke|instrumental|lyrics)[^\]]*\]/i.test(right);

    if (rightHasKaraokeTag) {
      // Usually "Artist - Song (Karaoke Version)"
      return {
        artist: left,
        title: right,
      };
    }

    return {
      artist: left,
      title: right,
    };
  }

  return {
    title: mainPart || cleaned || 'Untitled YouTube Track',
    artist: fallbackChannel || 'YouTube Karaoke',
  };
}

/**
 * Validates that a user-supplied URL is strictly an HTTPS YouTube URL
 * and extracts validated playlistId and/or videoId.
 */
export function extractValidatedYouTubeIds(rawUrl: string): {
  valid: boolean;
  playlistId?: string;
  videoId?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please paste a YouTube playlist or video URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid URL format. Paste a full https://youtube.com/... or https://youtu.be/... link.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTPS YouTube URLs are allowed.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: 'URLs with embedded credentials are not allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return {
      valid: false,
      error: 'Only official YouTube links (youtube.com, music.youtube.com, youtu.be) are supported.',
    };
  }

  let playlistId: string | undefined;
  let videoId: string | undefined;

  const listParam = parsed.searchParams.get('list');
  if (listParam && PLAYLIST_ID_RE.test(listParam)) {
    playlistId = listParam;
  }

  if (host === 'youtu.be') {
    const seg = parsed.pathname.split('/').filter(Boolean)[0];
    if (seg && VIDEO_ID_RE.test(seg)) {
      videoId = seg;
    }
  } else {
    const vParam = parsed.searchParams.get('v');
    if (vParam && VIDEO_ID_RE.test(vParam)) {
      videoId = vParam;
    } else {
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live') &&
        VIDEO_ID_RE.test(segments[1])
      ) {
        videoId = segments[1];
      }
    }
  }

  if (!playlistId && !videoId) {
    return {
      valid: false,
      error: 'Could not find a valid YouTube playlist ID (?list=...) or video ID (?v=...) in that URL.',
    };
  }

  return { valid: true, playlistId, videoId };
}

/**
 * Safely fetches from a canonical https://www.youtube.com/ URL only,
 * refusing redirects to non-YouTube origins.
 */
async function safeFetchYouTube(canonicalUrl: string): Promise<globalThis.Response> {
  let currentUrl = canonicalUrl;
  for (let hop = 0; hop < 3; hop++) {
    const parsed = new URL(currentUrl);
    if (parsed.protocol !== 'https:' || !ALLOWED_YOUTUBE_HOSTS.has(parsed.hostname.toLowerCase())) {
      throw new Error('Blocked redirect outside YouTube allowlist');
    }

    const response = await fetch(currentUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
        Cookie: 'CONSENT=YES+cb.20210328-17-p0.en+FX+678',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get('location');
      if (!loc) return response;
      const nextUrl = new URL(loc, currentUrl).toString();
      currentUrl = nextUrl;
      continue;
    }

    return response;
  }

  throw new Error('Too many redirects while contacting YouTube');
}

/**
 * Extracts a balanced JSON object starting at the first `{` after a marker in HTML.
 */
function extractJsonObjectAfterMarker(html: string, markers: string[]): any | null {
  for (const marker of markers) {
    const markerIdx = html.indexOf(marker);
    if (markerIdx === -1) continue;

    const startIdx = html.indexOf('{', markerIdx + marker.length - 1);
    if (startIdx === -1) continue;

    let depth = 0;
    let inString = false;
    let escaped = false;
    let endIdx = -1;

    for (let i = startIdx; i < html.length; i++) {
      const ch = html[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }

      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          endIdx = i + 1;
          break;
        }
      }
    }

    if (endIdx > startIdx) {
      try {
        return JSON.parse(html.slice(startIdx, endIdx));
      } catch {
        // Try next marker
      }
    }
  }
  return null;
}

function readYouTubeText(obj: any): string {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  if (typeof obj.simpleText === 'string') return obj.simpleText;
  if (Array.isArray(obj.runs)) {
    return obj.runs.map((r: any) => (typeof r?.text === 'string' ? r.text : '')).join('');
  }
  return '';
}

interface RawExtractedTrack {
  videoId: string;
  rawTitle: string;
  channelName: string;
  durationSec: number;
}

function extractDurationFromLockup(lm: any): number {
  const overlays = lm?.contentImage?.thumbnailViewModel?.overlays;
  if (Array.isArray(overlays)) {
    for (const ov of overlays) {
      const badges = ov?.thumbnailBottomOverlayViewModel?.badges;
      if (Array.isArray(badges)) {
        for (const b of badges) {
          const text = b?.thumbnailBadgeViewModel?.text;
          if (typeof text === 'string' && /^\d{1,2}:\d{2}(:\d{2})?$/.test(text.trim())) {
            return parseDurationText(text);
          }
        }
      }
    }
  }
  return 210;
}

function collectPlaylistTracks(node: any, out: RawExtractedTrack[], visited = new Set<any>()): void {
  if (!node || typeof node !== 'object' || out.length >= 100) return;
  if (visited.has(node)) return;
  visited.add(node);

  if (Array.isArray(node)) {
    for (const item of node) {
      collectPlaylistTracks(item, out, visited);
      if (out.length >= 100) return;
    }
    return;
  }

  // Modern YouTube playlist renderer (2025/2026 lockupViewModel)
  if (node.lockupViewModel && typeof node.lockupViewModel === 'object') {
    const lm = node.lockupViewModel;
    const vid = typeof lm.contentId === 'string' ? lm.contentId.trim() : '';
    const titleContent =
      lm?.metadata?.lockupMetadataViewModel?.title?.content ||
      readYouTubeText(lm?.metadata?.lockupMetadataViewModel?.title);
    const channelContent =
      lm?.metadata?.lockupMetadataViewModel?.metadata?.contentMetadataViewModel?.metadataRows?.[0]
        ?.metadataParts?.[0]?.text?.content || '';

    if (VIDEO_ID_RE.test(vid) && typeof titleContent === 'string' && titleContent.trim()) {
      out.push({
        videoId: vid,
        rawTitle: sanitizeText(titleContent),
        channelName: sanitizeText(channelContent),
        durationSec: extractDurationFromLockup(lm),
      });
      if (out.length >= 100) return;
    }
  }

  // Classic YouTube playlistVideoRenderer / playlistPanelVideoRenderer
  const legacy = node.playlistVideoRenderer || node.playlistPanelVideoRenderer;
  if (legacy && typeof legacy === 'object') {
    const vid = typeof legacy.videoId === 'string' ? legacy.videoId.trim() : '';
    const rawTitle = sanitizeText(readYouTubeText(legacy.title));
    if (VIDEO_ID_RE.test(vid) && rawTitle) {
      const channelName = sanitizeText(
        readYouTubeText(legacy.shortBylineText) || readYouTubeText(legacy.longBylineText)
      );
      let durationSec = 210;
      const lenSecNum = Number.parseInt(String(legacy.lengthSeconds || ''), 10);
      if (Number.isFinite(lenSecNum) && lenSecNum > 0) {
        durationSec = lenSecNum;
      } else {
        const lenText = readYouTubeText(legacy.lengthText);
        if (lenText) durationSec = parseDurationText(lenText);
      }
      out.push({ videoId: vid, rawTitle, channelName, durationSec });
      if (out.length >= 100) return;
    }
  }

  for (const key of Object.keys(node)) {
    if (key === 'lockupViewModel' || key === 'playlistVideoRenderer' || key === 'playlistPanelVideoRenderer') {
      continue;
    }
    collectPlaylistTracks(node[key], out, visited);
    if (out.length >= 100) return;
  }
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

async function fetchPlaylistViaAtomFeed(
  playlistId: string
): Promise<{ playlistTitle: string; tracks: StreamingPlaylistItem[] } | null> {
  const feedUrl = `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`;
  const resp = await safeFetchYouTube(feedUrl);
  if (!resp.ok) return null;
  const xml = await resp.text();
  if (!xml.includes('<entry>')) return null;

  const feedTitleMatch = xml.match(/<feed[\s\S]*?<title>([\s\S]*?)<\/title>/);
  const playlistTitle = sanitizeText(decodeXmlEntities(feedTitleMatch?.[1] || '')) || `YouTube Playlist (${playlistId.slice(0, 12)})`;

  const entryRe = /<entry>([\s\S]*?)<\/entry>/g;
  const seen = new Set<string>();
  const tracks: StreamingPlaylistItem[] = [];
  let match: RegExpExecArray | null;

  while ((match = entryRe.exec(xml)) !== null && tracks.length < 100) {
    const block = match[1];
    const vidMatch = block.match(/<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const authorMatch = block.match(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>/);

    const vid = vidMatch?.[1];
    if (!vid || seen.has(vid)) continue;
    const rawTitle = sanitizeText(decodeXmlEntities(titleMatch?.[1] || ''));
    if (!rawTitle || /^\[(private|deleted)\s+video\]$/i.test(rawTitle)) continue;

    const channel = sanitizeText(decodeXmlEntities(authorMatch?.[1] || 'YouTube'));
    const { title, artist } = parseArtistAndTitle(rawTitle, channel);
    seen.add(vid);
    tracks.push({
      id: `yt_${vid}_${tracks.length + 1}`,
      title,
      artist,
      durationSec: 210,
      source: 'youtube',
      streamUrl: `https://www.youtube.com/watch?v=${vid}`,
      youtubeId: vid,
      thumbnailUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      genre: 'YouTube Karaoke',
      era: 'YouTube',
    });
  }

  return tracks.length > 0 ? { playlistTitle, tracks } : null;
}

async function fetchSingleVideoViaOEmbed(videoId: string): Promise<StreamingPlaylistItem | null> {
  const canonicalOEmbed = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${videoId}`
  )}&format=json`;

  const resp = await safeFetchYouTube(canonicalOEmbed);
  if (resp.ok) {
    const data = (await resp.json()) as {
      title?: string;
      author_name?: string;
    };

    const rawTitle = sanitizeText(data.title || 'YouTube Karaoke Track');
    const channel = sanitizeText(data.author_name || 'YouTube');
    const { title, artist } = parseArtistAndTitle(rawTitle, channel);

    return {
      id: `yt_${videoId}`,
      title,
      artist,
      durationSec: 210,
      source: 'youtube',
      streamUrl: `https://www.youtube.com/watch?v=${videoId}`,
      youtubeId: videoId,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      genre: 'YouTube Karaoke',
      era: 'YouTube',
    };
  }

  // Fallback for embed-restricted single videos (oEmbed 401): parse public watch page metadata
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&hl=en`;
  const watchResp = await safeFetchYouTube(watchUrl);
  if (!watchResp.ok) return null;
  const html = await watchResp.text();

  const playerData = extractJsonObjectAfterMarker(html, [
    'var ytInitialPlayerResponse = ',
    'ytInitialPlayerResponse = ',
  ]);
  const vd = playerData?.videoDetails;
  const rawTitle = sanitizeText(
    vd?.title ||
      decodeXmlEntities((html.match(/<meta\s+name="title"\s+content="([^"]+)"/i)?.[1] || '').trim())
  );
  if (!rawTitle) return null;

  const channel = sanitizeText(vd?.author || 'YouTube');
  const lenSec = Number.parseInt(String(vd?.lengthSeconds || ''), 10);
  const durationSec = Number.isFinite(lenSec) && lenSec > 0 ? lenSec : 210;
  const { title, artist } = parseArtistAndTitle(rawTitle, channel);

  return {
    id: `yt_${videoId}`,
    title,
    artist,
    durationSec,
    source: 'youtube',
    streamUrl: `https://www.youtube.com/watch?v=${videoId}`,
    youtubeId: videoId,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    genre: 'YouTube Karaoke',
    era: 'YouTube',
  };
}

export async function parseYouTubeUrl(rawUrl: string): Promise<YouTubeParseResult> {
  const cleanUrl = rawUrl.trim();
  const extracted = extractValidatedYouTubeIds(cleanUrl);
  if (!extracted.valid) {
    return {
      success: false,
      platform: 'youtube',
      sourceUrl: cleanUrl,
      error: extracted.error || 'Invalid YouTube URL.',
    };
  }

  const { playlistId, videoId } = extracted;

  // 1. Playlist fetch path (if ?list=... is present)
  if (playlistId) {
    try {
      const canonicalPlaylistUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}&hl=en`;
      const resp = await safeFetchYouTube(canonicalPlaylistUrl);

      if (resp.ok) {
        const html = await resp.text();
        const ytData = extractJsonObjectAfterMarker(html, [
          'var ytInitialData = ',
          'window["ytInitialData"] = ',
          'ytInitialData = ',
        ]);

        if (ytData) {
          const playlistTitle =
            sanitizeText(ytData?.metadata?.playlistMetadataRenderer?.title) ||
            sanitizeText(readYouTubeText(ytData?.header?.playlistHeaderRenderer?.title)) ||
            sanitizeText(ytData?.header?.pageHeaderRenderer?.pageTitle) ||
            sanitizeText(readYouTubeText(ytData?.header?.pageHeaderRenderer?.pageTitle)) ||
            `YouTube Playlist (${playlistId.slice(0, 12)})`;

          const extractedRaw: RawExtractedTrack[] = [];
          collectPlaylistTracks(ytData, extractedRaw);

          const seenIds = new Set<string>();
          const tracks: StreamingPlaylistItem[] = [];

          for (const item of extractedRaw) {
            if (seenIds.has(item.videoId)) continue;
            if (!item.rawTitle || /^\[(private|deleted)\s+video\]$/i.test(item.rawTitle)) continue;

            const { title, artist } = parseArtistAndTitle(item.rawTitle, item.channelName);
            seenIds.add(item.videoId);
            tracks.push({
              id: `yt_${item.videoId}_${tracks.length + 1}`,
              title,
              artist,
              durationSec: item.durationSec,
              source: 'youtube',
              streamUrl: `https://www.youtube.com/watch?v=${item.videoId}`,
              youtubeId: item.videoId,
              thumbnailUrl: `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
              genre: 'YouTube Karaoke',
              era: 'YouTube',
            });

            if (tracks.length >= 100) break;
          }

          if (tracks.length > 0) {
            return {
              success: true,
              platform: 'youtube',
              playlistTitle,
              sourceUrl: cleanUrl,
              trackCount: tracks.length,
              estimatedDurationMin: Math.max(1, Math.round(tracks.reduce((sum, t) => sum + t.durationSec, 0) / 60)),
              tracks,
            };
          }
        }
      }
    } catch (err) {
      console.error('[CrowdPilot YouTube Parser] Playlist HTML fetch error:', err instanceof Error ? err.message : err);
    }

    // Fallback to official YouTube Atom XML feed for public playlists
    try {
      const feedResult = await fetchPlaylistViaAtomFeed(playlistId);
      if (feedResult && feedResult.tracks.length > 0) {
        return {
          success: true,
          platform: 'youtube',
          playlistTitle: feedResult.playlistTitle,
          sourceUrl: cleanUrl,
          trackCount: feedResult.tracks.length,
          estimatedDurationMin: Math.max(
            1,
            Math.round(feedResult.tracks.reduce((sum, t) => sum + t.durationSec, 0) / 60)
          ),
          tracks: feedResult.tracks,
        };
      }
    } catch (err) {
      console.error('[CrowdPilot YouTube Parser] Atom feed fallback error:', err instanceof Error ? err.message : err);
    }

    // If playlist had no accessible public items, check if URL also had a specific videoId
    if (!videoId) {
      return {
        success: false,
        platform: 'youtube',
        sourceUrl: cleanUrl,
        error:
          'Could not load tracks from that YouTube playlist. Make sure the playlist is Public or Unlisted (not Private or a personalized Mix) and try again.',
      };
    }
  }

  // 2. Single video fetch path via public oEmbed (or fallback when watch?v=...&list=RD... Mix)
  if (videoId) {
    try {
      const singleTrack = await fetchSingleVideoViaOEmbed(videoId);
      if (singleTrack) {
        return {
          success: true,
          platform: 'youtube',
          playlistTitle: `${singleTrack.artist} — ${singleTrack.title}`,
          sourceUrl: cleanUrl,
          trackCount: 1,
          estimatedDurationMin: Math.max(1, Math.round(singleTrack.durationSec / 60)),
          tracks: [singleTrack],
        };
      }
    } catch (err) {
      console.error('[CrowdPilot YouTube Parser] oEmbed error:', err instanceof Error ? err.message : err);
    }

    return {
      success: false,
      platform: 'youtube',
      sourceUrl: cleanUrl,
      error: 'That YouTube video appears unavailable or private. Verify the link works in a browser and try again.',
    };
  }

  return {
    success: false,
    platform: 'youtube',
    sourceUrl: cleanUrl,
    error: 'No playable YouTube tracks were found at that URL.',
  };
}

// ============================================================================
// BUILT-IN YOUTUBE SEARCH ENGINE (PAID PLANS)
// Uses official YouTube Data API v3 when YOUTUBE_API_KEY is configured,
// with automatic SSRF-safe public YouTube search fallback.
// ============================================================================

export interface YouTubeSearchResult {
  success: boolean;
  engine: 'youtube_data_api_v3' | 'youtube_web';
  query: string;
  tracks: StreamingPlaylistItem[];
  error?: string;
}

function parseIso8601Duration(iso: string): number {
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!m) return 210;
  const h = Number.parseInt(m[1] || '0', 10);
  const min = Number.parseInt(m[2] || '0', 10);
  const s = Number.parseInt(m[3] || '0', 10);
  const total = h * 3600 + min * 60 + s;
  return total > 0 ? total : 210;
}

function collectSearchVideos(node: any, out: RawExtractedTrack[], maxItems: number, visited = new Set<any>()): void {
  if (!node || typeof node !== 'object' || out.length >= maxItems) return;
  if (visited.has(node)) return;
  visited.add(node);

  if (Array.isArray(node)) {
    for (const item of node) {
      collectSearchVideos(item, out, maxItems, visited);
      if (out.length >= maxItems) return;
    }
    return;
  }

  if (node.videoRenderer && typeof node.videoRenderer === 'object') {
    const vr = node.videoRenderer;
    const vid = typeof vr.videoId === 'string' ? vr.videoId.trim() : '';
    const rawTitle = sanitizeText(readYouTubeText(vr.title));
    if (VIDEO_ID_RE.test(vid) && rawTitle) {
      const channelName = sanitizeText(
        readYouTubeText(vr.ownerText) || readYouTubeText(vr.shortBylineText) || readYouTubeText(vr.longBylineText)
      );
      const lenText = readYouTubeText(vr.lengthText);
      const durationSec = lenText ? parseDurationText(lenText) : 210;
      out.push({ videoId: vid, rawTitle, channelName, durationSec });
      if (out.length >= maxItems) return;
    }
  }

  for (const key of Object.keys(node)) {
    if (key === 'videoRenderer') continue;
    collectSearchVideos(node[key], out, maxItems, visited);
    if (out.length >= maxItems) return;
  }
}

async function searchViaYouTubeDataApiV3(
  searchQuery: string,
  maxResults: number,
  apiKey: string
): Promise<StreamingPlaylistItem[]> {
  const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
  searchUrl.searchParams.set('part', 'snippet');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('videoEmbeddable', 'true');
  searchUrl.searchParams.set('safeSearch', 'moderate');
  searchUrl.searchParams.set('maxResults', String(maxResults));
  searchUrl.searchParams.set('q', searchQuery);
  searchUrl.searchParams.set('key', apiKey);

  const resp = await fetch(searchUrl.toString(), {
    method: 'GET',
    signal: AbortSignal.timeout(10000),
    headers: { Accept: 'application/json' },
  });

  if (!resp.ok) {
    throw new Error(`YouTube Data API returned HTTP ${resp.status}`);
  }

  const data = (await resp.json()) as {
    items?: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        channelTitle?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
      };
    }>;
  };

  const items = Array.isArray(data.items) ? data.items : [];
  const videoIds = items
    .map((it) => it.id?.videoId || '')
    .filter((id) => VIDEO_ID_RE.test(id));

  if (videoIds.length === 0) return [];

  // Fetch exact durations via videos.list (single cheap 1-unit API call)
  const durationMap = new Map<string, number>();
  try {
    const detailsUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
    detailsUrl.searchParams.set('part', 'contentDetails');
    detailsUrl.searchParams.set('id', videoIds.join(','));
    detailsUrl.searchParams.set('key', apiKey);

    const detResp = await fetch(detailsUrl.toString(), {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
      headers: { Accept: 'application/json' },
    });
    if (detResp.ok) {
      const detJson = (await detResp.json()) as {
        items?: Array<{ id?: string; contentDetails?: { duration?: string } }>;
      };
      for (const item of detJson.items || []) {
        if (item.id && item.contentDetails?.duration) {
          durationMap.set(item.id, parseIso8601Duration(item.contentDetails.duration));
        }
      }
    }
  } catch {
    // Keep default durations if details lookup fails
  }

  const seen = new Set<string>();
  const tracks: StreamingPlaylistItem[] = [];

  for (const it of items) {
    const vid = it.id?.videoId || '';
    if (!VIDEO_ID_RE.test(vid) || seen.has(vid)) continue;
    seen.add(vid);

    const rawTitle = sanitizeText(decodeXmlEntities(it.snippet?.title || 'YouTube Track'));
    const channel = sanitizeText(decodeXmlEntities(it.snippet?.channelTitle || 'YouTube'));
    const { title, artist } = parseArtistAndTitle(rawTitle, channel);

    tracks.push({
      id: `yt_search_${vid}`,
      title,
      artist,
      durationSec: durationMap.get(vid) || 210,
      source: 'youtube',
      streamUrl: `https://www.youtube.com/watch?v=${vid}`,
      youtubeId: vid,
      thumbnailUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
      genre: 'YouTube Karaoke',
      era: 'YouTube',
    });
  }

  return tracks;
}

async function searchViaPublicYouTubeWeb(
  searchQuery: string,
  maxResults: number
): Promise<StreamingPlaylistItem[]> {
  const canonicalSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(searchQuery)}&hl=en`;
  const resp = await safeFetchYouTube(canonicalSearchUrl);
  if (!resp.ok) {
    throw new Error(`YouTube search returned HTTP ${resp.status}`);
  }

  const html = await resp.text();
  const ytData = extractJsonObjectAfterMarker(html, [
    'var ytInitialData = ',
    'window["ytInitialData"] = ',
    'ytInitialData = ',
  ]);

  if (!ytData) return [];

  const extractedRaw: RawExtractedTrack[] = [];
  collectSearchVideos(ytData, extractedRaw, maxResults * 2);

  const seen = new Set<string>();
  const tracks: StreamingPlaylistItem[] = [];

  for (const item of extractedRaw) {
    if (seen.has(item.videoId)) continue;
    if (!item.rawTitle) continue;
    seen.add(item.videoId);

    const { title, artist } = parseArtistAndTitle(item.rawTitle, item.channelName);
    tracks.push({
      id: `yt_search_${item.videoId}`,
      title,
      artist,
      durationSec: item.durationSec,
      source: 'youtube',
      streamUrl: `https://www.youtube.com/watch?v=${item.videoId}`,
      youtubeId: item.videoId,
      thumbnailUrl: `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
      genre: 'YouTube Karaoke',
      era: 'YouTube',
    });

    if (tracks.length >= maxResults) break;
  }

  return tracks;
}

export function isYouTubeDataApiConfigured(): boolean {
  return Boolean((process.env.YOUTUBE_API_KEY || '').trim());
}

export async function searchYouTubeVideos(
  rawQuery: string,
  opts?: { mode?: 'karaoke' | 'music'; maxResults?: number }
): Promise<YouTubeSearchResult> {
  const cleanQuery = sanitizeText(rawQuery, 120);
  if (cleanQuery.length < 2) {
    return {
      success: false,
      engine: isYouTubeDataApiConfigured() ? 'youtube_data_api_v3' : 'youtube_web',
      query: cleanQuery,
      tracks: [],
      error: 'Enter at least 2 characters to search YouTube.',
    };
  }

  const mode = opts?.mode === 'music' ? 'music' : 'karaoke';
  const maxResults = Math.max(1, Math.min(20, Math.floor(opts?.maxResults || 12)));
  const alreadyHasKaraokeWord = /\b(karaoke|instrumental|lyrics)\b/i.test(cleanQuery);
  const effectiveQuery = mode === 'karaoke' && !alreadyHasKaraokeWord ? `${cleanQuery} karaoke` : cleanQuery;

  const apiKey = (process.env.YOUTUBE_API_KEY || '').trim();
  if (apiKey) {
    try {
      const tracks = await searchViaYouTubeDataApiV3(effectiveQuery, maxResults, apiKey);
      return {
        success: true,
        engine: 'youtube_data_api_v3',
        query: cleanQuery,
        tracks,
      };
    } catch (err) {
      console.error(
        '[CrowdPilot YouTube Search] Data API v3 error, falling back to public search:',
        err instanceof Error ? err.message : err
      );
    }
  }

  try {
    const tracks = await searchViaPublicYouTubeWeb(effectiveQuery, maxResults);
    return {
      success: true,
      engine: 'youtube_web',
      query: cleanQuery,
      tracks,
    };
  } catch (err) {
    console.error('[CrowdPilot YouTube Search] Public search error:', err instanceof Error ? err.message : err);
    return {
      success: false,
      engine: 'youtube_web',
      query: cleanQuery,
      tracks: [],
      error: 'Unable to reach YouTube search right now. Try again in a moment.',
    };
  }
}
