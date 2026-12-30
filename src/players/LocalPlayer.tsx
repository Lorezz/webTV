import { useImperativeHandle, useRef, useState } from "react";
import { getVideoSource } from "./preload";
import { nextSpeed, type PlayerProps } from "./types";

export function LocalPlayer({
  ref,
  src,
  muted,
  onReady,
  onPlay,
  onPause,
  onEnded,
  onError,
  onForcedMute,
  onTime,
  onAspectRatio,
}: PlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Chosen once: a preload finishing later must not reload the playing video
  const [resolvedSrc] = useState(() => getVideoSource(src));

  const play = () => {
    const video = videoRef.current;
    video?.play().catch((error: DOMException) => {
      // Other errors only mean that the play request was interrupted
      if (error.name !== "NotAllowedError") return;
      if (!video.muted) {
        video.muted = true;
        onForcedMute();
        play();
      } else {
        // Not even muted (e.g. iPhone in low power mode): wait for a tap
        onPause();
        onReady();
      }
    });
  };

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
    getCurrentTime: () => videoRef.current?.currentTime ?? 0,
    changeSpeed: (step) => {
      const video = videoRef.current;
      if (!video) return 1;
      video.playbackRate = nextSpeed(video.playbackRate, step);
      return video.playbackRate;
    },
    hasSubtitles: () => false,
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
      onLoadedMetadata={(event) => {
        const { videoWidth, videoHeight } = event.currentTarget;
        if (videoWidth && videoHeight) onAspectRatio(videoWidth / videoHeight);
        reportTime();
        if (event.currentTarget.paused) play();
      }}
      onTimeUpdate={reportTime}
      onLoadedData={onReady}
      onPlay={onPlay}
      onPause={onPause}
      onEnded={onEnded}
      onError={onError}
    />
  );
}
