// Loader and minimal types for the YouTube IFrame Player API
// https://developers.google.com/youtube/iframe_api_reference

export interface YTSubtitles {
  languageCode?: string;
}

export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  mute(): void;
  unMute(): void;
  getPlayerState(): number;
  getCurrentTime(): number;
  getDuration(): number;
  getPlaybackRate(): number;
  setPlaybackRate(rate: number): void;
  // Undocumented for subtitles: "track" is the current or default one
  getOption(module: "captions", option: "track"): YTSubtitles | undefined;
  setOption(
    module: "captions",
    option: "track",
    value: YTSubtitles | Record<string, never>
  ): void;
  destroy(): void;
}

interface YTApi {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width: string;
      height: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: () => void;
        onStateChange: (event: { data: number }) => void;
        onError: (event: { data: number }) => void;
        onAutoplayBlocked: () => void;
        onApiChange: () => void; // The subtitles are available
      };
    }
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YT_STATE = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 };

let apiPromise: Promise<YTApi> | null = null;

export function loadYouTubeApi(): Promise<YTApi> {
  // The ready callback fires only once per page, but this module can be
  // evaluated again (hot reload): in that case the API is already there
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise<YTApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      script.remove();
      apiPromise = null; // Allow a retry on the next video
      reject(new Error("Could not load the YouTube player"));
    };
    document.head.append(script);
  });
  return apiPromise;
}

// Title and size of a video, which the player API doesn't provide
export async function fetchYouTubeInfo(
  videoId: string,
  signal: AbortSignal
): Promise<{ title: string; width: number; height: number }> {
  const params = new URLSearchParams({
    format: "json",
    maxwidth: "1920", // The default size is tiny, so its ratio is imprecise
    maxheight: "1920",
    url: `https://www.youtube.com/watch?v=${videoId}`,
  });
  const response = await fetch(`https://www.youtube.com/oembed?${params}`, {
    signal,
  });
  if (!response.ok) throw new Error(`YouTube info: HTTP ${response.status}`);
  return response.json();
}
