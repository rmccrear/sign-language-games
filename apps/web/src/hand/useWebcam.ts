import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';

export type WebcamStatus =
  | 'idle'
  | 'requesting'
  | 'ready'
  | 'denied'
  | 'unsupported'
  | 'error';

export type UseWebcamResult = {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: WebcamStatus;
  error: string | null;
};

const VIDEO_CONSTRAINTS: MediaStreamConstraints = {
  video: { facingMode: 'user', width: 640, height: 480 },
  audio: false,
};

export function useWebcam(enabled: boolean): UseWebcamResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<WebcamStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) {
      setStatus('idle');
      setError(null);
      return;
    }

    const mediaDevices =
      typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;

    if (!mediaDevices || typeof mediaDevices.getUserMedia !== 'function') {
      setStatus('unsupported');
      setError('This device or browser does not support webcam access.');
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;

    setStatus('requesting');
    setError(null);

    const start = async () => {
      try {
        const media = await mediaDevices.getUserMedia(VIDEO_CONSTRAINTS);

        if (cancelled) {
          media.getTracks().forEach((track) => track.stop());
          return;
        }

        stream = media;

        const video = videoRef.current;
        if (video) {
          video.srcObject = media;
          video.muted = true;
          video.playsInline = true;
          try {
            await video.play();
          } catch {
            // Autoplay can be blocked until a user gesture; the stream is still attached.
          }
        }

        if (!cancelled) setStatus('ready');
      } catch (err) {
        if (cancelled) return;

        const name = (err as { name?: string } | null)?.name ?? '';
        const message = err instanceof Error ? err.message : null;

        if (
          name === 'NotAllowedError' ||
          name === 'PermissionDeniedError' ||
          name === 'SecurityError'
        ) {
          setStatus('denied');
          setError('Camera access was denied. Allow the camera in your browser and try again.');
        } else if (
          name === 'NotFoundError' ||
          name === 'DevicesNotFoundError' ||
          name === 'OverconstrainedError'
        ) {
          setStatus('error');
          setError('No usable camera was found on this device.');
        } else if (name === 'NotReadableError' || name === 'TrackStartError') {
          setStatus('error');
          setError('The camera is already in use by another app.');
        } else {
          setStatus('error');
          setError(message || 'Could not start the camera.');
        }
      }
    };

    void start();

    return () => {
      cancelled = true;

      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
      }

      const video = videoRef.current;
      if (video) {
        try {
          video.pause();
        } catch {
          // ignore
        }
        video.srcObject = null;
      }
    };
  }, [enabled]);

  return { videoRef, status, error };
}

export default useWebcam;
