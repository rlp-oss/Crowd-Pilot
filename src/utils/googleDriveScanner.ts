/**
 * Google Drive Client-Side Auth (Firebase Auth) & Deep Recursive Folder Scanner.
 * Traverses arbitrarily deep subdirectory trees, folder shortcuts, Shared Drives,
 * and multi-page folders using the Google Drive v3 API with in-memory token caching only.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const GOOGLE_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
];

const FOLDER_MIME_TYPE = 'application/vnd.google-apps.folder';
const SHORTCUT_MIME_TYPE = 'application/vnd.google-apps.shortcut';

const SUPPORTED_MEDIA_EXTS = [
  '.zip',
  '.cdg',
  '.mp3',
  '.mp4',
  '.mkv',
  '.webm',
  '.wav',
  '.m4a',
  '.flac',
  '.avi',
  '.wmv',
  '.ogg',
  '.aac',
];

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const driveProvider = new GoogleAuthProvider();
GOOGLE_DRIVE_SCOPES.forEach((scope) => driveProvider.addScope(scope));
driveProvider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
// In-memory access token cache ONLY (never persisted to localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let cachedUser: FirebaseUser | null = null;

export class GoogleDriveAuthError extends Error {
  constructor(message = 'Google Drive authorization expired or missing. Please sign in with Google again.') {
    super(message);
    this.name = 'GoogleDriveAuthError';
  }
}

export interface GoogleDriveScannedFile {
  id: string;
  name: string;
  relativePath: string;
  mimeType: string;
  fileSizeBytes?: number;
  webViewLink?: string;
}

export interface GoogleDriveScanProgress {
  filesFound: number;
  foldersScanned: number;
  foldersQueued: number;
  maxDepthSeen: number;
  currentPath: string;
}

export function initGoogleDriveAuth(
  onAuthSuccess?: (user: FirebaseUser, token: string) => void,
  onAuthFailure?: () => void
): () => void {
  return onAuthStateChanged(auth, (user: FirebaseUser | null) => {
    cachedUser = user;
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) {
        cachedAccessToken = null;
      }
      onAuthFailure?.();
    }
  });
}

export async function signInWithGoogleDrive(): Promise<{
  user: FirebaseUser;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, driveProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain a Google Drive access token. Please allow Drive read access and try again.');
    }
    cachedAccessToken = credential.accessToken;
    cachedUser = result.user;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function getGoogleDriveUser(): FirebaseUser | null {
  return cachedUser;
}

export async function signOutGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  cachedUser = null;
  await auth.signOut();
}

/**
 * Extracts a Google Drive folder ID from any standard share URL or raw folder ID.
 */
export function extractGoogleDriveFolderId(input: string): string | null {
  const trimmed = (input || '').trim();
  if (!trimmed) return null;

  // Match /folders/<ID> (handles /drive/folders/, /drive/u/0/folders/, query params like ?usp=drive_link)
  const folderPathMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderPathMatch?.[1]) return folderPathMatch[1];

  // Match ?id=<ID> or &id=<ID> (handles /open?id=... and /folderview?id=...)
  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (queryIdMatch?.[1]) return queryIdMatch[1];

  // Accept raw Drive folder ID directly if pasted without URL wrapper
  if (/^[a-zA-Z0-9_-]{15,64}$/.test(trimmed) && !trimmed.includes('/') && !trimmed.includes(' ')) {
    return trimmed;
  }

  return null;
}

function isSupportedDriveMediaName(name: string, mimeType?: string): boolean {
  const lower = (name || '').toLowerCase();
  for (let i = 0; i < SUPPORTED_MEDIA_EXTS.length; i++) {
    if (lower.endsWith(SUPPORTED_MEDIA_EXTS[i])) return true;
  }
  const mt = (mimeType || '').toLowerCase();
  if (
    mt.startsWith('audio/') ||
    mt.startsWith('video/') ||
    mt === 'application/zip' ||
    mt === 'application/x-zip-compressed'
  ) {
    return true;
  }
  return false;
}

interface DriveApiFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  webViewLink?: string;
  shortcutDetails?: {
    targetId?: string;
    targetMimeType?: string;
  };
}

async function driveApiFetchJson<T>(url: string, accessToken: string, maxRetries = 4): Promise<T> {
  let attempt = 0;
  while (true) {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
    });

    if (res.status === 401) {
      cachedAccessToken = null;
      throw new GoogleDriveAuthError();
    }

    if ((res.status === 429 || res.status === 500 || res.status === 503) && attempt < maxRetries) {
      attempt += 1;
      const delayMs = Math.min(4000, 350 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 200));
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      continue;
    }

    if (!res.ok) {
      let errDetail = `Google Drive API error (${res.status})`;
      try {
        const body = await res.json();
        if (body?.error?.message) errDetail = body.error.message;
      } catch {
        // ignore non-JSON error bodies
      }
      throw new Error(errDetail);
    }

    return (await res.json()) as T;
  }
}

async function listAllChildrenInFolder(
  folderId: string,
  accessToken: string,
  shouldCancel?: () => boolean
): Promise<DriveApiFile[]> {
  const children: DriveApiFile[] = [];
  let pageToken: string | undefined;

  // Escape single quotes just in case (Drive IDs are base64url, safe by spec)
  const safeId = folderId.replace(/'/g, "\\'");
  const q = `'${safeId}' in parents and trashed = false`;
  const fields = 'nextPageToken,files(id,name,mimeType,size,webViewLink,shortcutDetails(targetId,targetMimeType))';

  do {
    if (shouldCancel?.()) break;
    const params = new URLSearchParams({
      q,
      fields,
      pageSize: '1000',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
      corpora: 'allDrives',
    });
    if (pageToken) params.set('pageToken', pageToken);

    const data = await driveApiFetchJson<{
      files?: DriveApiFile[];
      nextPageToken?: string;
    }>(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, accessToken);

    if (Array.isArray(data.files) && data.files.length > 0) {
      for (let i = 0; i < data.files.length; i++) {
        children.push(data.files[i]);
      }
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  return children;
}

/**
 * Recursively traverses a Google Drive folder across ALL nested subdirectories (unlimited branch depth),
 * resolving folder shortcuts and paginating every folder completely.
 */
export async function scanGoogleDriveFolderRecursively(
  folderUrlOrId: string,
  accessToken: string,
  options?: {
    onProgress?: (progress: GoogleDriveScanProgress) => void;
    shouldCancel?: () => boolean;
    concurrency?: number;
  }
): Promise<{
  rootFolderId: string;
  rootFolderName: string;
  files: GoogleDriveScannedFile[];
  foldersScanned: number;
  maxDepthSeen: number;
}> {
  const extractedId = extractGoogleDriveFolderId(folderUrlOrId);
  if (!extractedId) {
    throw new Error('Could not find a valid Google Drive folder ID in that link.');
  }

  // Fetch root folder metadata (also resolves if the link points to a shortcut)
  let rootFolderId = extractedId;
  let rootFolderName = 'Google Drive Folder';
  try {
    const metaParams = new URLSearchParams({
      fields: 'id,name,mimeType,shortcutDetails(targetId,targetMimeType)',
      supportsAllDrives: 'true',
    });
    const meta = await driveApiFetchJson<DriveApiFile>(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(extractedId)}?${metaParams.toString()}`,
      accessToken
    );
    if (meta?.name) rootFolderName = meta.name;
    if (meta?.mimeType === SHORTCUT_MIME_TYPE && meta.shortcutDetails?.targetId) {
      rootFolderId = meta.shortcutDetails.targetId;
    }
  } catch (err) {
    if (err instanceof GoogleDriveAuthError) throw err;
    throw new Error(
      `Cannot access Google Drive folder (${(err as Error).message}). Make sure your Google account has view access to this folder.`
    );
  }

  const visitedFolderIds = new Set<string>([rootFolderId]);
  const visitedFileIds = new Set<string>();
  const queue: Array<{ folderId: string; path: string; depth: number }> = [
    { folderId: rootFolderId, path: '', depth: 0 },
  ];

  const foundFiles: GoogleDriveScannedFile[] = [];
  let foldersScanned = 0;
  let maxDepthSeen = 0;
  let activeWorkers = 0;
  let fatalError: Error | null = null;
  let lastProgressAt = 0;

  const reportProgress = (currentPath: string, force = false) => {
    const now = Date.now();
    if (!force && now - lastProgressAt < 180) return;
    lastProgressAt = now;
    options?.onProgress?.({
      filesFound: foundFiles.length,
      foldersScanned,
      foldersQueued: queue.length,
      maxDepthSeen,
      currentPath: currentPath || rootFolderName,
    });
  };

  reportProgress(rootFolderName, true);

  const concurrency = Math.max(1, Math.min(6, options?.concurrency ?? 4));

  await new Promise<void>((resolve, reject) => {
    const scheduleNext = () => {
      if (fatalError) {
        if (activeWorkers === 0) reject(fatalError);
        return;
      }

      if (options?.shouldCancel?.()) {
        if (activeWorkers === 0) resolve();
        return;
      }

      while (activeWorkers < concurrency && queue.length > 0 && !options?.shouldCancel?.() && !fatalError) {
        const nextFolder = queue.shift()!;
        activeWorkers += 1;

        listAllChildrenInFolder(nextFolder.folderId, accessToken, options?.shouldCancel)
          .then((children) => {
            foldersScanned += 1;
            if (nextFolder.depth > maxDepthSeen) {
              maxDepthSeen = nextFolder.depth;
            }

            for (let i = 0; i < children.length; i++) {
              const item = children[i];
              const itemPath = nextFolder.path ? `${nextFolder.path}/${item.name}` : item.name;

              // Subdirectory
              if (item.mimeType === FOLDER_MIME_TYPE) {
                if (!visitedFolderIds.has(item.id)) {
                  visitedFolderIds.add(item.id);
                  queue.push({
                    folderId: item.id,
                    path: itemPath,
                    depth: nextFolder.depth + 1,
                  });
                }
                continue;
              }

              // Shortcut to a subdirectory or media file
              if (item.mimeType === SHORTCUT_MIME_TYPE && item.shortcutDetails?.targetId) {
                const targetId = item.shortcutDetails.targetId;
                const targetMime = item.shortcutDetails.targetMimeType || '';
                if (targetMime === FOLDER_MIME_TYPE) {
                  if (!visitedFolderIds.has(targetId)) {
                    visitedFolderIds.add(targetId);
                    queue.push({
                      folderId: targetId,
                      path: itemPath,
                      depth: nextFolder.depth + 1,
                    });
                  }
                } else if (isSupportedDriveMediaName(item.name, targetMime) && !visitedFileIds.has(targetId)) {
                  visitedFileIds.add(targetId);
                  foundFiles.push({
                    id: targetId,
                    name: item.name,
                    relativePath: itemPath,
                    mimeType: targetMime,
                    fileSizeBytes: item.size ? Number(item.size) || undefined : undefined,
                    webViewLink: item.webViewLink || `https://drive.google.com/file/d/${targetId}/view`,
                  });
                }
                continue;
              }

              // Regular media file
              if (isSupportedDriveMediaName(item.name, item.mimeType) && !visitedFileIds.has(item.id)) {
                visitedFileIds.add(item.id);
                foundFiles.push({
                  id: item.id,
                  name: item.name,
                  relativePath: itemPath,
                  mimeType: item.mimeType,
                  fileSizeBytes: item.size ? Number(item.size) || undefined : undefined,
                  webViewLink: item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
                });
              }
            }

            reportProgress(nextFolder.path || rootFolderName);
          })
          .catch((err: unknown) => {
            // Stop entire scan immediately on 401 auth expiry; skip isolated unreadable subfolders
            if (err instanceof GoogleDriveAuthError) {
              fatalError = err;
            } else {
              console.warn('[GoogleDriveScanner] Skipping unreadable subfolder:', nextFolder.path, err);
            }
          })
          .finally(() => {
            activeWorkers -= 1;
            if (fatalError) {
              if (activeWorkers === 0) reject(fatalError);
              return;
            }
            if (options?.shouldCancel?.()) {
              if (activeWorkers === 0) resolve();
              return;
            }
            if (queue.length === 0 && activeWorkers === 0) {
              reportProgress(rootFolderName, true);
              resolve();
            } else {
              scheduleNext();
            }
          });
      }

      if (queue.length === 0 && activeWorkers === 0) {
        resolve();
      }
    };

    scheduleNext();
  });

  return {
    rootFolderId,
    rootFolderName,
    files: foundFiles,
    foldersScanned,
    maxDepthSeen,
  };
}
