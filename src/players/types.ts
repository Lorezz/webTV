import type { Ref } from "react";

// Commands the app can send to any player
export interface PlayerHandle {
  togglePlay: () => void;
  restart: () => void;
  seek: (seconds: number) => void;
}

// Every player starts on mount and reports its state through these callbacks
export interface PlayerProps {
  ref: Ref<PlayerHandle>;
  src: string;
  muted: boolean;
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
