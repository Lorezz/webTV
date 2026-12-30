import { useEffect, useImperativeHandle, useRef } from "react";
import type { PlayerProps } from "./types";
import { loadYouTubeApi, YT_STATE, type YTPlayer } from "./youtubeApi";

const TIME_POLL_MS = 250;

export function YouTubePlayer(props: PlayerProps) {
  const { ref, src, muted } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null); // Set only once ready
  const propsRef = useRef(props);

  // Lets the player events reach the latest callbacks without recreating it
  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    let cancelled = false;
    let player: YTPlayer | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;

    const reportTime = () => {
      if (playerRef.current)
        propsRef.current.onTime(
          playerRef.current.getCurrentTime() || 0,
          playerRef.current.getDuration() || 0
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
              const title = player.getVideoData?.().title;
              if (title) propsRef.current.onTitle(title);
              timer = setInterval(reportTime, TIME_POLL_MS);
              propsRef.current.onReady();
            },
            onStateChange: ({ data }) => {
              if (cancelled) return;
              if (data === YT_STATE.PLAYING) propsRef.current.onPlay();
              if (data === YT_STATE.PAUSED) propsRef.current.onPause();
              if (data === YT_STATE.ENDED) propsRef.current.onEnded();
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
    if (muted) playerRef.current?.mute();
    else playerRef.current?.unMute();
  }, [muted]);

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
    seek: (seconds) => playerRef.current?.seekTo(seconds, true),
  }));

  return <div ref={containerRef} className='youtube-player' />;
}
