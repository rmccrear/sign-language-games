import { requireNativeModule, requireNativeView } from 'expo';
import type { ComponentType } from 'react';
import type { NativeSyntheticEvent, ViewProps } from 'react-native';

export type HandCameraStatus =
  | 'requesting'
  | 'denied'
  | 'unavailable'
  | 'loading'
  | 'ready'
  | 'interrupted'
  | 'error';

export type HandEvent = {
  /** 21 points as x, y, z, x, y, z ... in fractions of the whole picture, or empty when no hand is seen. */
  points: number[];
  handedness: string | null;
  /** Size of the picture the points are fractions of. */
  width: number;
  height: number;
  time: number;
};

export type StatsEvent = {
  fps: number;
  /** Average time to find the hand in one frame. */
  trackingMs: number;
  /** 0 nominal, 1 fair, 2 serious, 3 critical. */
  thermal: number;
};

type NativeProps = ViewProps & {
  showVideo: boolean;
  skeletonColor: string;
  trail: number[];
  onHand: (e: NativeSyntheticEvent<HandEvent>) => void;
  onStatus: (e: NativeSyntheticEvent<{ status: HandCameraStatus; message: string | null }>) => void;
  onStats: (e: NativeSyntheticEvent<StatsEvent>) => void;
};

/** iOS only. */
export const NativeHandCamera: ComponentType<NativeProps> = requireNativeView('HandCamera');

/** Hosts of the network requests the app has refused so far. iOS only. */
export function blockedHosts(): string[] {
  return requireNativeModule<{ blockedHosts(): string[] }>('HandCamera').blockedHosts();
}
