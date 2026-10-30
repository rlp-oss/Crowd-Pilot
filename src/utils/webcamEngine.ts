/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HostWebcamConfig, WebcamStageFilter, WebcamSourceType } from '../types';

export interface ConnectedVideoDevice {
  deviceId: string;
  label: string;
  isObsVirtualCam: boolean;
  isUsbDevice: boolean;
}

export const DEFAULT_HOST_WEBCAM_CONFIG: HostWebcamConfig = {
  enabled: false,
  sourceType: 'usb_webcam',
  isMirrored: true,
  displayMode: 'pip_corner',
  pipPosition: 'bottom_right',
  pipSize: 'medium',
  opacity: 1.0,
  aspectRatio: '16:9',
  resolution: '720p',
  frameRate: 30,
  isObsDetected: false,
  activeFilter: 'none',
  audioMuted: true,
  broadcastToAudience: true,
  broadcastToGuests: true,
};

export const WEBCAM_STAGE_FILTERS: Record<
  WebcamStageFilter,
  { name: string; css: string; description: string; previewColor: string }
> = {
  none: {
    name: 'Natural Stage',
    css: 'none',
    description: 'Clean uncompressed camera feed without color processing',
    previewColor: '#ffffff',
  },
  stage_glow: {
    name: 'Stage Glow & Hype',
    css: 'brightness(1.1) contrast(1.15) saturate(1.3) drop-shadow(0 0 16px rgba(236,72,153,0.35))',
    description: 'Vibrant concert lighting with subtle stage halo & boosted saturation',
    previewColor: '#ec4899',
  },
  cyberpunk: {
    name: 'Cyberpunk Neon',
    css: 'contrast(1.3) saturate(1.6) hue-rotate(-20deg)',
    description: 'Electrifying neon magenta and cyan grade for party anthems',
    previewColor: '#06b6d4',
  },
  vintage: {
    name: 'Vintage Lounge 70s',
    css: 'sepia(0.65) contrast(1.15) brightness(0.95)',
    description: 'Warm analog tape aesthetic for classic rock & golden oldies',
    previewColor: '#f59e0b',
  },
  monochrome: {
    name: 'Noir Silver Screen',
    css: 'grayscale(1) contrast(1.35) brightness(1.05)',
    description: 'Dramatic black & white high-contrast stage spotlight',
    previewColor: '#9ca3af',
  },
  warm_venue: {
    name: 'Cozy Pub Warmth',
    css: 'sepia(0.2) saturate(1.35) brightness(1.05)',
    description: 'Warm pub amber ambience ideal for acoustic and ballad sets',
    previewColor: '#ea580c',
  },
};

export const POPULAR_STREAM_PRESETS = [
  {
    name: 'Main Stage POV (HLS / m3u8)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    category: 'Stage',
  },
  {
    name: 'Local Venue IP Cam (RTSP/HTTP)',
    url: 'http://192.168.1.150:8080/live/stream.m3u8',
    category: 'IP Cam',
  },
  {
    name: 'Crowd & Dancefloor Cam',
    url: 'http://192.168.1.151:8080/video',
    category: 'Crowd',
  },
  {
    name: 'OBS Studio WebRTC / RTSP Bridge',
    url: 'http://localhost:8889/live/obs',
    category: 'OBS Remote',
  },
];

class WebcamEngine {
  private activeStream: MediaStream | null = null;
  private currentDeviceId: string | null = null;

  /**
   * Enumerate all connected video input devices, identifying USB cameras and OBS Virtual Camera
   */
  public async getConnectedVideoDevices(): Promise<{
    devices: ConnectedVideoDevice[];
    isObsDetected: boolean;
    obsDevice?: ConnectedVideoDevice;
  }> {
    if (typeof window === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return { devices: [], isObsDetected: false };
    }

    try {
      // If devices haven't been given permission yet, labels will be empty.
      // We check if labels are present; if not, do a quick prompt to unlock device names.
      let deviceList = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = deviceList.filter((d) => d.kind === 'videoinput');

      const hasLabels = videoInputs.some((d) => d.label && d.label.trim().length > 0);
      if (!hasLabels && videoInputs.length > 0) {
        try {
          const tempStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
          tempStream.getTracks().forEach((t) => t.stop());
          deviceList = await navigator.mediaDevices.enumerateDevices();
        } catch {
          // Ignore permission rejection; proceed with deviceId identifiers
        }
      }

      const connected: ConnectedVideoDevice[] = [];
      let isObsDetected = false;
      let obsDevice: ConnectedVideoDevice | undefined;

      const finalVideoInputs = deviceList.filter((d) => d.kind === 'videoinput');
      finalVideoInputs.forEach((dev, idx) => {
        const label = dev.label || `Camera ${idx + 1} (${dev.deviceId.slice(0, 8)})`;
        const lowerLabel = label.toLowerCase();
        const isObs =
          lowerLabel.includes('obs') ||
          lowerLabel.includes('virtual') ||
          lowerLabel.includes('ndi') ||
          lowerLabel.includes('streamlabs');
        const isUsb =
          lowerLabel.includes('usb') ||
          lowerLabel.includes('logitech') ||
          lowerLabel.includes('brio') ||
          lowerLabel.includes('c920') ||
          lowerLabel.includes('c922') ||
          lowerLabel.includes('elgato') ||
          lowerLabel.includes('cam link') ||
          lowerLabel.includes('razer') ||
          lowerLabel.includes('avermedia');

        const deviceObj: ConnectedVideoDevice = {
          deviceId: dev.deviceId,
          label,
          isObsVirtualCam: isObs,
          isUsbDevice: isUsb,
        };

        connected.push(deviceObj);

        if (isObs && !isObsDetected) {
          isObsDetected = true;
          obsDevice = deviceObj;
        }
      });

      return { devices: connected, isObsDetected, obsDevice };
    } catch (err) {
      console.warn('Error enumerating video input devices:', err);
      return { devices: [], isObsDetected: false };
    }
  }

  /**
   * Acquire camera MediaStream from USB Camera or OBS Virtual Camera
   */
  public async startCameraStream(options: {
    deviceId?: string;
    resolution?: '1080p' | '720p' | '480p';
    frameRate?: 30 | 60;
    audioMuted?: boolean;
  }): Promise<MediaStream> {
    this.stopCameraStream();

    const { deviceId, resolution = '720p', frameRate = 30, audioMuted = true } = options;

    let width = { ideal: 1280, max: 1920 };
    let height = { ideal: 720, max: 1080 };

    if (resolution === '1080p') {
      width = { ideal: 1920, max: 1920 };
      height = { ideal: 1080, max: 1080 };
    } else if (resolution === '480p') {
      width = { ideal: 854, max: 854 };
      height = { ideal: 480, max: 480 };
    }

    const videoConstraints: MediaTrackConstraints = {
      width,
      height,
      frameRate: { ideal: frameRate, max: frameRate },
    };

    if (deviceId) {
      videoConstraints.deviceId = { exact: deviceId };
    }

    const constraints: MediaStreamConstraints = {
      video: videoConstraints,
      audio: audioMuted
        ? false
        : {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
    };

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.activeStream = stream;
      this.currentDeviceId = deviceId || null;
      return stream;
    } catch (err) {
      console.warn('Could not acquire specific constraints, falling back to basic video', err);
      // Fallback without exact deviceId or high resolution
      const fallbackStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: !audioMuted,
      });
      this.activeStream = fallbackStream;
      return fallbackStream;
    }
  }

  /**
   * Stop active camera stream tracks cleanly
   */
  public stopCameraStream(): void {
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      this.activeStream = null;
    }
    this.currentDeviceId = null;
  }

  public getActiveStream(): MediaStream | null {
    return this.activeStream;
  }

  public getCurrentDeviceId(): string | null {
    return this.currentDeviceId;
  }

  /**
   * Capture instant high-resolution snapshot from video element with active filter and mirror applied
   */
  public captureSnapshot(
    videoElement: HTMLVideoElement,
    filter: WebcamStageFilter = 'none',
    isMirrored: boolean = false
  ): string | null {
    if (!videoElement || videoElement.videoWidth === 0) return null;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoElement.videoWidth;
      canvas.height = videoElement.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.save();

      // Mirror transform
      if (isMirrored) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }

      // Filter
      const filterConfig = WEBCAM_STAGE_FILTERS[filter];
      if (filterConfig && filterConfig.css !== 'none') {
        ctx.filter = filterConfig.css;
      }

      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
      ctx.restore();

      return canvas.toDataURL('image/png', 0.95);
    } catch (err) {
      console.warn('Failed to capture snapshot:', err);
      return null;
    }
  }
}

export const webcamEngine = new WebcamEngine();
