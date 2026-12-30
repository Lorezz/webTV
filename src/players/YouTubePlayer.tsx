import { useEffect, useImperativeHandle, useRef, useState } from "react";
import { nextSpeed, type PlayerProps } from "./types";
import {
  fetchYouTubeInfo,
  loadYouTubeApi,
  YT_STATE,
  type YTPlayer,
  type YTSubtitles,
} from "./youtubeApi";

const TIME_POLL_MS = 250;
const SEEK_SETTLE_MS = 2000;
const FALLBACK_ASPECT_RATIO = 16 / 9;

export function YouTubePlayer(props: PlayerProps) {
  const { ref, src, muted, subtitles } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null); // Set only once ready
  const propsRef = useRef(props);
  const pendingSeekRef = useRef<{ time: number; expires: number } | null>(null);
  const subtitlesRef = useRef<YTSubtitles | null>(null);
  // When even muted autoplay is blocked, only a tap inside YouTube can start it
  const [needsTap, setNeedsTap] = useState(false);

  // Lets the player events reach the latest callbacks without recreating it
  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    let cancelled = false;
    let player: YTPlayer | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;

    const reportTime = () => {
      if (!playerRef.current) return;
      const time = playerRef.current.getCurrentTime() || 0;
      // Just after a seek YouTube still reports the old position: skip it
      const seek = pendingSeekRef.current;
      if (seek && Math.abs(time - seek.time) > 1 && Date.now() < seek.expires)
        return;
      pendingSeekRef.current = null;
      propsRef.current.onTime(time, playerRef.current.getDuration() || 0);
    };

    // YouTube doesn't tell if subtitles are showing (it turns them on by itself
    // for muted videos), so the state is always set explicitly
    subtitlesRef.current = null;
    const applySubtitles = () => {
      if (cancelled || !player) return;
      const track = player.getOption("captions", "track");
      if (!subtitlesRef.current && track?.languageCode)
        subtitlesRef.current = track;
      if (subtitlesRef.current)
        player.setOption(
          "captions",
          "track",
          propsRef.current.subtitles ? subtitlesRef.current : {}
        );
    };

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !containerRef.current) return;
        // The API replaces this element with its iframe, so React must not own it
        const target = document.createElement("div");
        containerRef.current.replaceChildren(target);

        player = new YT.Player(target, {
          videoId: src,
          width: "100%",
          height: "100%",
          playerVars: {
            autoplay: 1,
            mute: propsRef.current.muted ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled || !player) return;
              playerRef.current = player;
              if (propsRef.current.muted) player.mute();
              else player.unMute();
              timer = setInterval(reportTime, TIME_POLL_MS);
              propsRef.current.onReady();
            },
            onStateChange: ({ data }) => {
              if (cancelled) return;
              if (data === YT_STATE.PLAYING) {
                setNeedsTap(false);
                propsRef.current.onPlay();
              }
              if (data === YT_STATE.PAUSED) propsRef.current.onPause();
              if (data === YT_STATE.ENDED) propsRef.current.onEnded();
            },
            onApiChange: applySubtitles,
            onAutoplayBlocked: () => {
              if (cancelled || !player) return;
              if (!propsRef.current.muted) {
                player.mute();
                propsRef.current.onForcedMute();
                player.playVideo();
              } else {
                setNeedsTap(true);
                propsRef.current.onPause();
              }
            },
            onError: ({ data }) => {
              if (cancelled) return;
              console.error(`YouTube error ${data} for video ${src}`);
              propsRef.current.onError();
            },
          },
        });
      })
      .catch((error) => {
        if (cancelled) return;
        console.error(error);
        propsRef.current.onError();
      });

    return () => {
      cancelled = true;
      clearInterval(timer);
      playerRef.current = null;
      player?.destroy();
    };
  }, [src]);

  useEffect(() => {
    const controller = new AbortController();
    fetchYouTubeInfo(src, controller.signal)
      .then(({ title, width, height }) => {
        if (controller.signal.aborted) return;
        if (title) propsRef.current.onTitle(title);
        propsRef.current.onAspectRatio(
          width > 0 && height > 0 ? width / height : FALLBACK_ASPECT_RATIO
        );
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.warn(error); // The video can still play without its info
        propsRef.current.onAspectRatio(FALLBACK_ASPECT_RATIO);
      });
    return () => controller.abort();
  }, [src]);

  useEffect(() => {
    if (muted) playerRef.current?.mute();
    else playerRef.current?.unMute();
  }, [muted]);

  useEffect(() => {
    if (subtitlesRef.current)
      playerRef.current?.setOption(
        "captions",
        "track",
        subtitles ? subtitlesRef.current : {}
      );
  }, [subtitles, muted]);

  useImperativeHandle(ref, () => ({
    togglePlay: () => {
      const player = playerRef.current;
      if (!player) return;
      const state = player.getPlayerState();
      if (state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING)
        player.pauseVideo();
      else player.playVideo();
    },
    restart: () => {
      playerRef.current?.seekTo(0, true);
      playerRef.current?.playVideo();
    },
    seek: (seconds) => {
      pendingSeekRef.current = {
        time: seconds,
        expires: Date.now() + SEEK_SETTLE_MS,
      };
      playerRef.current?.seekTo(seconds, true);
    },
    getCurrentTime: () =>
      pendingSeekRef.current?.time ?? playerRef.current?.getCurrentTime() ?? 0,
    changeSpeed: (step) => {
      const player = playerRef.current;
      if (!player) return 1;
      const speed = nextSpeed(player.getPlaybackRate(), step);
      player.setPlaybackRate(speed);
      return speed;
    },
    hasSubtitles: () => subtitlesRef.current !== null,
  }));

  return (
    <div
      ref={containerRef}
      className={`youtube-player ${needsTap ? "needs-tap" : ""}`}
    />
  );
}
