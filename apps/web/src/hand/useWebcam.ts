import { useCallback, useEffect, useRef, useState } from 'react';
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
  retry: () => void;
};

const VIDEO_CONSTRAINTS: MediaStreamConstraints = {
  video: { facingMode: 'user', width: 640, height: 480 },
  audio: false,
};

/**
 * Chrome can reject getUserMedia with AbortError while the camera is busy or
 * slow to wake, so temporary failures are retried a couple of times.
 */
const START_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

export function useWebcam(enabled: boolean): UseWebcamResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<WebcamStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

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
      for (let tryIndex = 0; ; tryIndex += 1) {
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
          return;
        } catch (err) {
          if (cancelled) return;

          const name = (err as { name?: string } | null)?.name ?? '';

          if (
            name === 'NotAllowedError' ||
            name === 'PermissionDeniedError' ||
            name === 'SecurityError'
          ) {
            setStatus('denied');
            setError('Camera access was denied. Allow the camera in your browser and try again.');
            return;
          }

          if (
            name === 'NotFoundError' ||
            name === 'DevicesNotFoundError' ||
            name === 'OverconstrainedError'
          ) {
            setStatus('error');
            setError('No usable camera was found on this device.');
            return;
          }

          const temporary =
            name === 'AbortError' ||
            name === 'NotReadableError' ||
            name === 'TrackStartError';

          if (temporary && tryIndex < START_RETRIES) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
            if (cancelled) return;
            continue;
          }

          setStatus('error');
          setError(
            temporary
              ? "The camera didn't start. Close other apps or tabs using it."
              : "The camera didn't start.",
          );
          return;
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
  }, [enabled, attempt]);

  return { videoRef, status, error, retry };
}

export default useWebcam;
