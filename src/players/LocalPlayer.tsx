import { useImperativeHandle, useRef, useState } from "react";
import { getVideoSource } from "./preload";
import type { PlayerProps } from "./types";

export function LocalPlayer({
  ref,
  src,
  muted,
  onReady,
  onPlay,
  onPause,
  onEnded,
  onError,
  onTime,
}: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Chosen once: a preload finishing later must not reload the playing video
  const [resolvedSrc] = useState(() => getVideoSource(src));

  const play = () =>
    videoRef.current
      ?.play()
      .catch((e) => console.warn("Play prevented:", e));

  useImperativeHandle(ref, () => ({
    togglePlay: () => {
      if (videoRef.current?.paused) play();
      else videoRef.current?.pause();
    },
    restart: () => {
      if (videoRef.current) videoRef.current.currentTime = 0;
      play();
    },
    seek: (seconds) => {
      if (videoRef.current) videoRef.current.currentTime = seconds;
    },
  }));

  const reportTime = () => {
    const video = videoRef.current;
    if (video) onTime(video.currentTime, video.duration || 0);
  };

  return (
    <video
      ref={videoRef}
      src={resolvedSrc}
      muted={muted}
      autoPlay
      playsInline
      onLoadedMetadata={reportTime}
      onTimeUpdate={reportTime}
      onLoadedData={() => {
        if (videoRef.current?.paused) play();
        onReady();
      }}
      onPlay={onPlay}
      onPause={onPause}
      onEnded={onEnded}
      onError={onError}
    />
  );
}
