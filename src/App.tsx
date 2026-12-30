import React, { useState, useEffect, useRef, useCallback } from "react";
import { channels as channelsData } from "./channels";
import { LocalPlayer } from "./players/LocalPlayer";
import { YouTubePlayer } from "./players/YouTubePlayer";
import { preloadVideoAsBlob } from "./players/preload";
import type { Video } from "./channels";
import type { PlayerHandle } from "./players/types";

// --- Icons (simple SVG for example) ---
const PlayIcon = () => (
  <svg viewBox='0 0 24 24' width='48' height='48' fill='white'>
    <path d='M8 5v14l11-7z' />
  </svg>
);

const PauseIcon = () => (
  <svg viewBox='0 0 24 24' width='48' height='48' fill='white'>
    <path d='M6 19h4V5H6v14zm8-14v14h4V5h-4z' />
  </svg>
);

const FullscreenEnterIcon = () => (
  <svg viewBox='0 0 24 24' width='24' height='24' fill='white'>
    <path d='M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z' />
  </svg>
);

const FullscreenExitIcon = () => (
  <svg viewBox='0 0 24 24' width='24' height='24' fill='white'>
    <path d='M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z' />
  </svg>
);

const FADE_DURATION_MS = 300;
const PRELOAD_AHEAD_COUNT = 2;

const players = { local: LocalPlayer, youtube: YouTubePlayer };

const formatTime = (timeInSeconds: number): string => {
  /* ... same ... */
  if (isNaN(timeInSeconds) || timeInSeconds === Infinity || timeInSeconds < 0)
    return "00:00";
  const minutes = Math.floor(timeInSeconds / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(
    2,
    "0"
  )}`;
};

const TVApp: React.FC = () => {
  const [currentChannelIndex, setCurrentChannelIndex] = useState(0);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  // Set shortly after currentVideo, so quick zapping doesn't load every video
  const [mountedVideo, setMountedVideo] = useState<Video | null>(null);
  const [showPlaceholder, setShowPlaceholder] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [playerTitle, setPlayerTitle] = useState("");
  const [isMuted, setIsMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  // Position under the pointer while dragging the progress bar
  const [dragTime, setDragTime] = useState<number | null>(null);

  // New state for play/pause and fullscreen
  const [isPlaying, setIsPlaying] = useState(true); // Assume autoplay initially
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControlsOverlay, setShowControlsOverlay] = useState(false);

  const playerRef = useRef<PlayerHandle>(null);
  const videoAreaRef = useRef<HTMLDivElement>(null); // For fullscreen target
  const overlayTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null);

  const currentChannel = channelsData[currentChannelIndex];
  const currentVideo = currentChannel?.videos[currentVideoIndex];

  // Preload upcoming local videos (YouTube handles its own buffering)
  useEffect(() => {
    if (!currentChannel) return;
    const videosToPreload: Video[] = [];
    for (let i = 0; i < PRELOAD_AHEAD_COUNT; i++) {
      const nextVideoIdx =
        (currentVideoIndex + 1 + i) % currentChannel.videos.length;
      if (currentChannel.videos[nextVideoIdx])
        videosToPreload.push(currentChannel.videos[nextVideoIdx]);
    }
    const nextChannelIndex = (currentChannelIndex + 1) % channelsData.length;
    if (channelsData[nextChannelIndex]?.videos[0])
      videosToPreload.push(channelsData[nextChannelIndex].videos[0]);
    const prevChannelIndex =
      (currentChannelIndex - 1 + channelsData.length) % channelsData.length;
    if (channelsData[prevChannelIndex]?.videos[0])
      videosToPreload.push(channelsData[prevChannelIndex].videos[0]);
    videosToPreload.forEach((video) => {
      if (video.source === "local") preloadVideoAsBlob(video.src);
    });
  }, [currentChannelIndex, currentVideoIndex, currentChannel]);

  // Reset the UI and mount the new player when the video changes
  useEffect(() => {
    setShowPlaceholder(true);
    setHasError(false);
    setPlayerTitle("");
    setCurrentTime(0);
    setDuration(0);
    setDragTime(null);
    const timeout = setTimeout(
      () => setMountedVideo(currentVideo ?? null),
      FADE_DURATION_MS
    );
    return () => clearTimeout(timeout);
  }, [currentVideo]);

  const handleVideoEnded = () => {
    if (currentChannel.videos.length === 1) playerRef.current?.restart();
    else
      setCurrentVideoIndex(
        (prevIndex) => (prevIndex + 1) % currentChannel.videos.length
      );
  };

  const handleTime = (time: number, total: number) => {
    setCurrentTime(time);
    setDuration(total);
  };

  const handleError = () => {
    setHasError(true);
    setShowPlaceholder(true);
    setIsPlaying(false);
  };

  // Toggle Play/Pause
  const togglePlayPause = useCallback(() => {
    if (!playerRef.current) return;
    playerRef.current.togglePlay();
    // Briefly show overlay
    setShowControlsOverlay(true);
    if (overlayTimeoutRef.current) clearTimeout(overlayTimeoutRef.current);
    overlayTimeoutRef.current = setTimeout(
      () => setShowControlsOverlay(false),
      1500
    );
  }, []);

  // Toggle Mute
  const toggleMute = () => setIsMuted((prevMuted) => !prevMuted);

  // Fullscreen Logic
  const toggleFullscreen = useCallback(() => {
    if (!videoAreaRef.current) return;
    if (!document.fullscreenElement) {
      videoAreaRef.current.requestFullscreen().catch((err) => {
        alert(
          `Error attempting to enable full-screen mode: ${err.message} (${err.name})`
        );
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!currentChannel) return;

      // Allow space and 'f' if focus is not on an input/button (though we don't have many here)
      if (
        event.target &&
        ["INPUT", "BUTTON", "TEXTAREA"].includes(
          (event.target as HTMLElement).tagName
        )
      ) {
        if (event.key !== "Escape") return; // Allow Esc for fullscreen exit even from inputs
      }

      let newChannelIndex = currentChannelIndex;
      let newVideoIndex = currentVideoIndex;
      let shouldUpdateState = true;

      switch (event.key) {
        case "ArrowUp":
          newChannelIndex =
            (currentChannelIndex - 1 + channelsData.length) %
            channelsData.length;
          newVideoIndex = 0;
          break;
        case "ArrowDown":
          newChannelIndex = (currentChannelIndex + 1) % channelsData.length;
          newVideoIndex = 0;
          break;
        case "ArrowLeft":
          newVideoIndex =
            (currentVideoIndex - 1 + currentChannel.videos.length) %
            currentChannel.videos.length;
          break;
        case "ArrowRight":
          newVideoIndex =
            (currentVideoIndex + 1) % currentChannel.videos.length;
          break;
        case " ": // Space bar
          event.preventDefault(); // Prevent page scroll
          togglePlayPause();
          shouldUpdateState = false; // Handled by togglePlayPause
          break;
        case "f":
        case "F":
          toggleFullscreen();
          shouldUpdateState = false; // Handled by toggleFullscreen
          break;
        default:
          shouldUpdateState = false;
          return; // Do nothing for other keys
      }

      if (shouldUpdateState) {
        setActiveKey(event.key); // Show arrow key active state
        if (newChannelIndex !== currentChannelIndex) {
          setCurrentChannelIndex(newChannelIndex);
          setCurrentVideoIndex(newVideoIndex);
        } else if (newVideoIndex !== currentVideoIndex) {
          setCurrentVideoIndex(newVideoIndex);
        }
      }
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)
      ) {
        setActiveKey(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      if (overlayTimeoutRef.current) clearTimeout(overlayTimeoutRef.current);
    };
  }, [
    currentChannelIndex,
    currentVideoIndex,
    currentChannel,
    togglePlayPause,
    toggleFullscreen,
  ]);

  // Seek: preview the position while dragging, move the video on release
  const getPointerTime = (event: React.PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - left) / width;
    return Math.min(Math.max(ratio, 0), 1) * duration;
  };

  const handleSeekStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || showPlaceholder || !(duration > 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragTime(getPointerTime(event));
  };

  const handleSeekMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragTime !== null) setDragTime(getPointerTime(event));
  };

  const handleSeekEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragTime === null) return;
    const time = getPointerTime(event);
    playerRef.current?.seek(time);
    setCurrentTime(time);
    setDragTime(null);
  };

  const displayedTime = dragTime ?? currentTime;
  const progressPercentage =
    duration > 0 ? (displayedTime / duration) * 100 : 0;

  if (!currentChannel || !currentVideo) {
    return <div className='tv-app-loading'>Loading channels...</div>;
  }

  const Player = players[currentVideo.source];

  return (
    <div className='tv-app' ref={videoAreaRef}>
      {" "}
      {/* Fullscreen target */}
      <div
        className='video-area'
        onMouseEnter={() => setShowControlsOverlay(true)}
        onMouseLeave={() => {
          if (overlayTimeoutRef.current)
            clearTimeout(overlayTimeoutRef.current);
          overlayTimeoutRef.current = setTimeout(
            () => setShowControlsOverlay(false),
            500
          );
        }}
        onClick={togglePlayPause} // Click on video area toggles play/pause
      >
        <div className='video-container'>
          {showPlaceholder && (
            <div className='video-placeholder'>
              {hasError ? "Video unavailable" : "Video Loading..."}
            </div>
          )}
          <div
            className='player'
            style={{ opacity: showPlaceholder ? 0 : 1 }}
          >
            {mountedVideo === currentVideo && (
              <Player
                key={currentVideo.id}
                ref={playerRef}
                src={currentVideo.src}
                muted={isMuted}
                onReady={() => setShowPlaceholder(false)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={handleVideoEnded}
                onError={handleError}
                onTime={handleTime}
                onTitle={setPlayerTitle}
              />
            )}
          </div>
          {!showPlaceholder && (showControlsOverlay || !isPlaying) && (
            <div className='video-overlay-controls'>
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
            </div>
          )}
        </div>
      </div>
      <div className='video-playback-controls'>
        <div
          className='progress-seek-area'
          onPointerDown={handleSeekStart}
          onPointerMove={handleSeekMove}
          onPointerUp={handleSeekEnd}
          onPointerCancel={() => setDragTime(null)}
        >
          <div className='progress-bar-container'>
            <div
              className='progress-bar'
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
        <span className='time-display'>
          {formatTime(displayedTime)} / {formatTime(duration)}
        </span>
      </div>
      <div className='info-bar'>
        <div className='info-text'>
          <span className='channel-name'>Channel: {currentChannel.name}</span>
          <span className='video-name'>
            Video: {currentVideo.title ?? (playerTitle || currentVideo.src)}
          </span>
        </div>
        <div className='action-buttons'>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleMute();
            }}
            className='control-button mute-button'
          >
            {isMuted ? "Unmute (M)" : "Mute (M)"}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleFullscreen();
            }}
            className='control-button fullscreen-button'
          >
            {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
            <span className='button-text'>
              {isFullscreen ? "Exit FS (F)" : "Fullscreen (F)"}
            </span>
          </button>
        </div>
      </div>
      <div className='controls-display'>
        <div
          className={`key-indicator ${activeKey === "ArrowUp" ? "active" : ""}`}
        >
          ▲
        </div>
        <div className='key-group-middle'>
          <div
            className={`key-indicator ${
              activeKey === "ArrowLeft" ? "active" : ""
            }`}
          >
            ◄
          </div>
          <div
            className={`key-indicator ${
              activeKey === "ArrowDown" ? "active" : ""
            }`}
          >
            ▼
          </div>
          <div
            className={`key-indicator ${
              activeKey === "ArrowRight" ? "active" : ""
            }`}
          >
            ►
          </div>
        </div>
        {/* Optional: Display Play/Pause status text for keyboard users */}
        {/* <div className="play-pause-status-text">
          {isPlaying ? 'Playing' : 'Paused'}
        </div> */}
      </div>
    </div>
  );
};

export default TVApp;
