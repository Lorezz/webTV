import React, { useState, useEffect, useRef, useCallback } from "react";
import { channels as channelsData } from "./channels";
import { AboutDialog } from "./AboutDialog";
import { ShareDialog } from "./ShareDialog";
import { ShortcutsDialog } from "./ShortcutsDialog";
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

const ChevronIcon = ({ rotate = 0 }: { rotate?: number }) => (
  <svg
    viewBox='0 0 24 24'
    fill='currentColor'
    style={{ transform: `rotate(${rotate}deg)` }}
  >
    <path d='M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z' />
  </svg>
);

const VolumeOnIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z' />
  </svg>
);

const VolumeOffIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M3 9v6h4l5 5V4L7 9H3zM21 9.41 19.59 8 17 10.59 14.41 8 13 9.41 15.59 12 13 14.59 14.41 16 17 13.41 19.59 16 21 14.59 18.41 12z' />
  </svg>
);

const FullscreenEnterIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z' />
  </svg>
);

const FullscreenExitIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z' />
  </svg>
);

const ControlsShownIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z' />
  </svg>
);

const ControlsHiddenIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M12 7a5 5 0 0 1 4.64 6.83l2.92 2.92A11.8 11.8 0 0 0 23 12c-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.74 2.74A11.8 11.8 0 0 0 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55a3 3 0 0 0 3.57 3.57l1.55 1.55A5 5 0 0 1 7.53 9.8z' />
  </svg>
);

const KeyboardIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M20 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z' />
  </svg>
);

const ShareIcon = () => (
  <svg viewBox='0 0 24 24' fill='currentColor'>
    <path d='M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7a3.3 3.3 0 0 0 0-1.39l7.05-4.11A3 3 0 1 0 15 5c0 .24.04.47.09.7L8.04 9.81a3 3 0 1 0 0 4.38l7.12 4.16c-.05.21-.08.43-.08.65a2.92 2.92 0 1 0 2.92-2.92z' />
  </svg>
);

const FADE_DURATION_MS = 300;
const PRELOAD_AHEAD_COUNT = 2;
const FULLSCREEN_IDLE_MS = 1000;
const MESSAGE_MS = 1200;
const SEEK_STEP_SECONDS = 10;
const DEFAULT_ASPECT_RATIO = 16 / 9;

const players = { local: LocalPlayer, youtube: YouTubePlayer };

const getShareUrl = (video: Video): string =>
  video.source === "youtube"
    ? `https://www.youtube.com/watch?v=${video.src}`
    : new URL(video.src, window.location.href).href;

// Shown until a video is ready. Read from the metadata in index.html, because
// document.title already holds a video title after a hot reload
const DEFAULT_PAGE_TITLE =
  document.querySelector<HTMLMetaElement>('meta[property="og:title"]')
    ?.content ?? "Web TV";

const isDialogOpen = () => document.querySelector("dialog[open]") !== null;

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
  const [aspectRatio, setAspectRatio] = useState(DEFAULT_ASPECT_RATIO);
  const [isMuted, setIsMuted] = useState(true);
  const [areSubtitlesOn, setAreSubtitlesOn] = useState(false);
  // Short feedback for the shortcuts without a visible effect
  const [message, setMessage] = useState<{ text: string } | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  // Position under the pointer while dragging the progress bar
  const [dragTime, setDragTime] = useState<number | null>(null);

  // New state for play/pause and fullscreen
  const [isPlaying, setIsPlaying] = useState(true); // Assume autoplay initially
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [areControlsHidden, setAreControlsHidden] = useState(false); // By the user
  const [isIdle, setIsIdle] = useState(false); // No input for a while in fullscreen
  const [showControlsOverlay, setShowControlsOverlay] = useState(false);

  const playerRef = useRef<PlayerHandle>(null);
  const shortcutsRef = useRef<HTMLDialogElement>(null);
  const aboutRef = useRef<HTMLDialogElement>(null);
  const shareRef = useRef<HTMLDialogElement>(null);
  // Set on opening, so it doesn't change if the next video starts meanwhile
  const [shared, setShared] = useState({ title: "", url: "" });
  const appRef = useRef<HTMLDivElement>(null); // For fullscreen target
  const overlayTimeoutRef = useRef<ReturnType<typeof setTimeout>>(null);

  const currentChannel = channelsData[currentChannelIndex];
  const currentVideo = currentChannel?.videos[currentVideoIndex];

  // Preload upcoming local videos (YouTube handles its own buffering)
  useEffect(() => {
    if (!currentChannel) return;
    // Phones and tablets: whole videos would fill their memory and connection
    if (window.matchMedia("(pointer: coarse)").matches) return;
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
      // Only our own files: other sites can be slow, or refuse the download
      if (video.source === "local" && video.src.startsWith("/"))
        preloadVideoAsBlob(video.src);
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

  const knownTitle = currentVideo?.title ?? playerTitle;
  useEffect(() => {
    document.title =
      knownTitle && !showPlaceholder
        ? `${knownTitle} - Web TV`
        : DEFAULT_PAGE_TITLE;
  }, [knownTitle, showPlaceholder]);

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

  useEffect(
    () => () => {
      if (overlayTimeoutRef.current) clearTimeout(overlayTimeoutRef.current);
    },
    []
  );

  // Toggle Mute
  const toggleMute = useCallback(
    () => setIsMuted((prevMuted) => !prevMuted),
    []
  );

  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(null), MESSAGE_MS);
    return () => clearTimeout(timeout);
  }, [message]);

  const toggleSubtitles = useCallback(() => {
    if (!playerRef.current?.hasSubtitles()) {
      setMessage({ text: "No subtitles available" });
      return;
    }
    setAreSubtitlesOn(!areSubtitlesOn);
    setMessage({ text: `Subtitles ${areSubtitlesOn ? "off" : "on"}` });
  }, [areSubtitlesOn]);

  const changeSpeed = useCallback((step: 1 | -1) => {
    if (playerRef.current)
      setMessage({ text: `Speed ${playerRef.current.changeSpeed(step)}×` });
  }, []);

  const seekTo = useCallback(
    (time: number) => {
      if (!playerRef.current || !(duration > 0)) return;
      const target = Math.min(Math.max(time, 0), duration);
      playerRef.current.seek(target);
      setCurrentTime(target);
    },
    [duration]
  );

  const seekBy = useCallback(
    (seconds: number) => {
      if (playerRef.current) seekTo(playerRef.current.getCurrentTime() + seconds);
    },
    [seekTo]
  );

  const toggleShortcuts = useCallback(() => {
    const dialog = shortcutsRef.current;
    if (dialog?.open) dialog.close();
    else if (!isDialogOpen()) dialog?.showModal();
  }, []);

  // Channel and video navigation, wrapping around at both ends
  const selectChannel = useCallback((index: number) => {
    setCurrentChannelIndex((index + channelsData.length) % channelsData.length);
    setCurrentVideoIndex(0);
  }, []);

  const stepChannel = useCallback(
    (step: 1 | -1) => {
      if (channelsData.length > 1) selectChannel(currentChannelIndex + step);
    },
    [currentChannelIndex, selectChannel]
  );

  const stepVideo = useCallback(
    (step: 1 | -1) => {
      const count = currentChannel?.videos.length ?? 1;
      setCurrentVideoIndex((prevIndex) => (prevIndex + step + count) % count);
    },
    [currentChannel]
  );

  // Fullscreen Logic
  const toggleFullscreen = useCallback(() => {
    if (!appRef.current || !document.fullscreenEnabled) return;
    if (!document.fullscreenElement) {
      appRef.current.requestFullscreen().catch((err) => {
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

  // In fullscreen, hide everything but the video until the next input
  useEffect(() => {
    if (!isFullscreen) return;
    let idle = false;
    let ignoreClick = false;
    let lastPosition = "";
    let timer: ReturnType<typeof setTimeout>;

    const scheduleIdle = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Don't hide anything while the channel list or a dialog is open
        if (
          document.activeElement?.tagName === "SELECT" ||
          isDialogOpen()
        )
          return scheduleIdle();
        idle = true;
        setIsIdle(true);
      }, FULLSCREEN_IDLE_MS);
    };

    const handleInput = (event: Event) => {
      if (event instanceof PointerEvent) {
        if (event.type === "pointermove") {
          // Browsers can repeat the event when the page changes under a still mouse
          const position = `${event.screenX},${event.screenY}`;
          if (position === lastPosition) return;
          lastPosition = position;
          // Moving elsewhere means that the channel list was closed
          const focused = document.activeElement;
          if (focused instanceof HTMLSelectElement && focused !== event.target)
            focused.blur();
        }
        // The tap that brings the controls back must not press anything
        if (event.type === "pointerdown")
          ignoreClick = idle && event.pointerType === "touch";
      }
      idle = false;
      setIsIdle(false);
      scheduleIdle();
    };

    const handleClick = (event: MouseEvent) => {
      if (!ignoreClick) return;
      ignoreClick = false;
      event.preventDefault();
      event.stopPropagation();
    };

    const inputs = ["pointermove", "pointerdown", "pointerup", "keydown"];
    inputs.forEach((type) => window.addEventListener(type, handleInput, true));
    window.addEventListener("click", handleClick, true);
    scheduleIdle();
    return () => {
      inputs.forEach((type) =>
        window.removeEventListener(type, handleInput, true)
      );
      window.removeEventListener("click", handleClick, true);
      clearTimeout(timer);
      setIsIdle(false);
    };
  }, [isFullscreen]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement).tagName;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(tag)) return;

      // Leave browser shortcuts such as Cmd+C and Ctrl+F alone
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key.toLowerCase();
      if (key === "?") {
        if (!event.repeat) toggleShortcuts();
        return;
      }
      if (isDialogOpen()) return;
      // Holding a key down only makes sense for moving around
      if (event.repeat && !key.startsWith("arrow") && !"jl".includes(key))
        return;
      if (/^[0-9]$/.test(key)) return seekTo((duration * Number(key)) / 10);

      switch (key) {
        case "arrowup":
          stepChannel(-1);
          break;
        case "arrowdown":
          stepChannel(1);
          break;
        case "arrowleft":
          stepVideo(-1);
          break;
        case "arrowright":
          stepVideo(1);
          break;
        case " ":
          if (tag === "BUTTON") return; // Space presses the focused button
          event.preventDefault(); // Prevent page scroll
          return togglePlayPause();
        case "k":
          return togglePlayPause();
        case "j":
          return seekBy(-SEEK_STEP_SECONDS);
        case "l":
          return seekBy(SEEK_STEP_SECONDS);
        case "<":
          return changeSpeed(-1);
        case ">":
          return changeSpeed(1);
        case "c":
          return toggleSubtitles();
        case "f":
          return toggleFullscreen();
        case "m":
          return toggleMute();
        default:
          return;
      }
      setActiveKey(event.key); // Highlight the matching button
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
    };
  }, [
    changeSpeed,
    duration,
    seekBy,
    seekTo,
    stepChannel,
    stepVideo,
    toggleFullscreen,
    toggleMute,
    togglePlayPause,
    toggleShortcuts,
    toggleSubtitles,
  ]);

  // Seek: preview the position while dragging, move the video on release
  const getPointerTime = (event: React.PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - left) / width;
    return Math.min(Math.max(ratio, 0), 1) * duration;
  };

  const handleSeekStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !(duration > 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragTime(getPointerTime(event));
  };

  const handleSeekMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragTime !== null) setDragTime(getPointerTime(event));
  };

  const handleSeekEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragTime === null) return;
    const time = getPointerTime(event);
    seekTo(time);
    setDragTime(null);
  };

  const displayedTime = dragTime ?? currentTime;
  const progressPercentage =
    duration > 0 ? (displayedTime / duration) * 100 : 0;

  if (!currentChannel || !currentVideo) {
    return <div className='tv-app-loading'>Loading channels...</div>;
  }

  const Player = players[currentVideo.source];
  const videoTitle = knownTitle || currentVideo.src;
  const appClass = [
    "tv-app",
    isFullscreen && "fullscreen",
    areControlsHidden && "controls-hidden",
    isIdle && dragTime === null && "idle",
  ]
    .filter(Boolean)
    .join(" ");
  const buttonClass = (key?: string) =>
    `icon-button ${key && activeKey === key ? "active" : ""}`;

  return (
    <div className={appClass} ref={appRef}>
      <button
        type='button'
        className={`${buttonClass()} controls-toggle`}
        onClick={() => setAreControlsHidden((hidden) => !hidden)}
        aria-label={areControlsHidden ? "Show controls" : "Hide controls"}
        title={areControlsHidden ? "Show controls" : "Hide controls"}
      >
        {areControlsHidden ? <ControlsHiddenIcon /> : <ControlsShownIcon />}
      </button>
      <div className='top-bar'>
        <button
          type='button'
          className='logo-button'
          onClick={() => aboutRef.current?.showModal()}
          aria-label='About Web TV'
          title='About Web TV'
        >
          <img src='/logo.png' alt='' />
        </button>
        <div className='video-heading'>
          <span className='video-name' title={videoTitle}>
            {videoTitle}
          </span>
          <span
            className='video-position'
            aria-label={`Video ${currentVideoIndex + 1} of ${currentChannel.videos.length}`}
          >
            {currentVideoIndex + 1}/{currentChannel.videos.length}
          </span>
        </div>
        <button
          type='button'
          className={buttonClass("ArrowUp")}
          onClick={() => stepChannel(-1)}
          aria-label='Previous channel'
          title='Previous channel (↑)'
        >
          <ChevronIcon />
        </button>
        <select
          className='channel-select'
          aria-label='Channel'
          value={currentChannelIndex}
          onChange={(event) => {
            selectChannel(Number(event.target.value));
            event.target.blur(); // Give the arrow keys back to the app
          }}
        >
          {channelsData.map((channel, index) => (
            <option key={channel.id} value={index}>
              {channel.name}
            </option>
          ))}
        </select>
        <button
          type='button'
          className={buttonClass("ArrowDown")}
          onClick={() => stepChannel(1)}
          aria-label='Next channel'
          title='Next channel (↓)'
        >
          <ChevronIcon rotate={180} />
        </button>
        <button
          type='button'
          className={`${buttonClass()} shortcuts-button`}
          onClick={toggleShortcuts}
          aria-label='Keyboard shortcuts'
          title='Keyboard shortcuts (?)'
        >
          <KeyboardIcon />
        </button>
      </div>
      <div className='video-stage'>
      <div
        className='video-area'
        style={{ "--ratio": aspectRatio } as React.CSSProperties}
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
                subtitles={areSubtitlesOn}
                onReady={() => setShowPlaceholder(false)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={handleVideoEnded}
                onError={handleError}
                onForcedMute={() => setIsMuted(true)}
                onTime={handleTime}
                onTitle={setPlayerTitle}
                onAspectRatio={setAspectRatio}
              />
            )}
          </div>
          {!showPlaceholder && ((showControlsOverlay && !isIdle) || !isPlaying) && (
            <div className='video-overlay-controls'>
              {isPlaying ? <PauseIcon /> : <PlayIcon />}
            </div>
          )}
          <div className='message' role='status'>
            {message && <span>{message.text}</span>}
          </div>
        </div>
      </div>
      </div>
      <div className='bottom-bar'>
        <div className='seek-row'>
          <button
            type='button'
            className={buttonClass("ArrowLeft")}
            onClick={() => stepVideo(-1)}
            aria-label='Previous video'
            title='Previous video (←)'
          >
            <ChevronIcon rotate={-90} />
          </button>
          <div
            // Glide between time updates, but follow drags and resets at once
            className={`progress-seek-area ${
              dragTime === null && duration > 0 ? "gliding" : ""
            }`}
            onPointerDown={handleSeekStart}
            onPointerMove={handleSeekMove}
            onPointerUp={handleSeekEnd}
            onPointerCancel={() => setDragTime(null)}
          >
            <div className='progress-bar-container'>
              <div
                className='progress-bar'
                style={{ transform: `translateX(${progressPercentage - 100}%)` }}
              />
            </div>
            <div
              className='progress-thumb'
              style={{ transform: `translateX(${progressPercentage}%)` }}
            />
          </div>
          <button
            type='button'
            className={buttonClass("ArrowRight")}
            onClick={() => stepVideo(1)}
            aria-label='Next video'
            title='Next video (→)'
          >
            <ChevronIcon rotate={90} />
          </button>
        </div>
        <span className='time-display'>
          {formatTime(displayedTime)} / {formatTime(duration)}
        </span>
        <button
          type='button'
          className={buttonClass()}
          onClick={() => {
            setShared({ title: videoTitle, url: getShareUrl(currentVideo) });
            shareRef.current?.showModal();
          }}
          aria-label='Share'
          title='Share'
        >
          <ShareIcon />
        </button>
        <button
          type='button'
          className={`${buttonClass()} mute-button`}
          onClick={toggleMute}
          aria-label={isMuted ? "Unmute" : "Mute"}
          title={isMuted ? "Unmute (M)" : "Mute (M)"}
        >
          {isMuted ? <VolumeOffIcon /> : <VolumeOnIcon />}
        </button>
        {/* Not available on iPhone */}
        {document.fullscreenEnabled && (
          <button
            type='button'
            className={`${buttonClass()} fullscreen-button`}
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
          >
            {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
          </button>
        )}
      </div>
      <ShortcutsDialog ref={shortcutsRef} />
      <AboutDialog ref={aboutRef} />
      <ShareDialog ref={shareRef} {...shared} />
    </div>
  );
};

export default TVApp;
