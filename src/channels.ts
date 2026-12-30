import rawChannels from "./data.json";

export type VideoSource = "local" | "youtube";

// --- Format of data.json ---
interface VideoData {
  src: string; // local: path inside /public. youtube: video URL or 11-character id
  source?: VideoSource; // Overrides the channel source
  id?: string;
  title?: string;
  filename?: string;
}
interface ChannelData {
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

export const channels: Channel[] = (rawChannels as ChannelData[])
  .map((channel) => ({
    id: channel.id,
    name: channel.name,
    videos: channel.videos
      .map((video, index) => toVideo(video, channel, index))
      .filter((video) => video !== null),
  }))
  .filter((channel) => channel.videos.length > 0);
