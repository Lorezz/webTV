import rawChannels from "./data.json";

export type VideoSource = "local" | "youtube";

// --- Format of data.json, and of the custom channels in localStorage ---
export interface VideoData {
  src: string; // local: path inside /public. youtube: video URL or 11-character id
  source?: VideoSource; // Overrides the channel source
  id?: string;
  title?: string;
  filename?: string;
}
export interface ChannelData {
  id: string;
  name: string;
  source?: VideoSource; // Source of all the videos in the channel. Default: "local"
  videos: VideoData[];
}

// --- Format used by the app ---
export interface Video {
  id: string;
  source: VideoSource;
  src: string; // local: file URL. youtube: video id
  title?: string;
}
export interface Channel {
  id: string;
  name: string;
  videos: Video[];
}

const YOUTUBE_ID = /^[\w-]{11}$/;

function parseYouTubeId(src: string): string | null {
  if (YOUTUBE_ID.test(src)) return src;
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const path = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined;
  if (host === "youtu.be") {
    id = path[0];
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = ["shorts", "embed", "live"].includes(path[0])
      ? path[1]
      : url.searchParams.get("v");
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

// Source of a link typed by the user, or null if it can't be played
export function detectSource(src: string): VideoSource | null {
  if (parseYouTubeId(src)) return "youtube";
  if (src.startsWith("/")) return "local";
  try {
    const { protocol, hostname } = new URL(src);
    // A YouTube page without a video, such as a channel or a playlist
    if (/(^|\.)(youtube(-nocookie)?\.com|youtu\.be)$/.test(hostname)) return null;
    return ["http:", "https:"].includes(protocol) ? "local" : null;
  } catch {
    return null;
  }
}

function toVideo(
  video: VideoData,
  channel: ChannelData,
  index: number
): Video | null {
  const source = video.source ?? channel.source ?? "local";
  const id = video.id ?? `${channel.id}-${index}`;

  switch (source) {
    case "local":
      return {
        id,
        source,
        src: video.src,
        title: video.title ?? video.filename ?? video.src.split("/").pop(),
      };
    case "youtube": {
      const youtubeId = parseYouTubeId(video.src);
      if (youtubeId)
        return { id, source, src: youtubeId, title: video.title };
      break;
    }
  }
  console.warn(
    `Channel '${channel.name}': skipping invalid ${source} video`,
    video.src
  );
  return null;
}

const toChannels = (data: ChannelData[]): Channel[] =>
  data
    .map((channel) => ({
      id: channel.id,
      name: channel.name,
      videos: channel.videos
        .map((video, index) => toVideo(video, channel, index))
        .filter((video) => video !== null),
    }))
    .filter((channel) => channel.videos.length > 0);

// --- Custom channels, edited in /config and saved in this browser ---
const STORAGE_KEY = "webtv-channels";

export const defaultChannels = rawChannels as ChannelData[];

const isChannelData = (value: unknown): value is ChannelData => {
  const channel = value as ChannelData | null;
  return (
    typeof channel?.id === "string" &&
    typeof channel.name === "string" &&
    Array.isArray(channel.videos) &&
    channel.videos.every((video) => typeof video?.src === "string")
  );
};

// null if there are none, or if they can't be used
export function loadCustomChannels(): ChannelData[] | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return null;
    const data: unknown = JSON.parse(saved);
    if (
      Array.isArray(data) &&
      data.every(isChannelData) &&
      toChannels(data).length > 0
    )
      return data;
    console.warn("Ignoring the custom channels: invalid or empty");
  } catch (error) {
    console.warn("Could not read the custom channels", error);
  }
  return null;
}

// These two throw if the browser blocks the storage or it is full
export const saveCustomChannels = (data: ChannelData[]) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

export const deleteCustomChannels = () => localStorage.removeItem(STORAGE_KEY);

export const channels: Channel[] = toChannels(
  loadCustomChannels() ?? defaultChannels
);
