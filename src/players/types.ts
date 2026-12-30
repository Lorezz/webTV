import type { Ref } from "react";

// Commands the app can send to any player
export interface PlayerHandle {
  togglePlay: () => void;
  restart: () => void;
  seek: (seconds: number) => void;
  getCurrentTime: () => number;
  changeSpeed: (step: 1 | -1) => number; // Returns the new speed
  hasSubtitles: () => boolean;
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

export const nextSpeed = (speed: number, step: 1 | -1): number =>
  SPEEDS[SPEEDS.indexOf(speed) + step] ?? speed;

// Every player starts on mount and reports its state through these callbacks
export interface PlayerProps {
  ref: Ref<PlayerHandle>;
  src: string;
  muted: boolean;
  subtitles: boolean; // Shown when the video has them
  onReady: () => void;
  onPlay: () => void;
  onPause: () => void;
  onEnded: () => void;
  onError: () => void;
  onForcedMute: () => void; // The browser only allows muted playback
  onTime: (currentTime: number, duration: number) => void;
  onTitle: (title: string) => void;
  onAspectRatio: (ratio: number) => void; // width / height
}
