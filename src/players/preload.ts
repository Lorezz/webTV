const MAX_CONCURRENT_PRELOADS = 3;

const preloadedVideoBlobs = new Map<string, string>();
const pendingPreloads = new Map<string, Promise<string>>();
const blobUrlEvictionQueue: string[] = [];
export const preloadVideoAsBlob = async (videoSrc: string): Promise<string> => {
  if (preloadedVideoBlobs.has(videoSrc))
    return preloadedVideoBlobs.get(videoSrc)!;
  if (pendingPreloads.has(videoSrc)) return pendingPreloads.get(videoSrc)!;
  const promise = fetch(videoSrc)
    .then((response) =>
      response.ok
        ? response.blob()
        : Promise.reject(new Error(`Fetch failed: ${response.statusText}`))
    )
    .then((blob) => {
      const blobUrl = URL.createObjectURL(blob);
      if (blobUrlEvictionQueue.length >= MAX_CONCURRENT_PRELOADS) {
        const oldest = blobUrlEvictionQueue.shift();
        if (oldest) {
          URL.revokeObjectURL(preloadedVideoBlobs.get(oldest)!);
          preloadedVideoBlobs.delete(oldest);
        }
      }
      preloadedVideoBlobs.set(videoSrc, blobUrl);
      blobUrlEvictionQueue.push(videoSrc);
      return blobUrl;
    })
    .catch((error) => {
      console.error(`Preload error ${videoSrc}:`, error);
      return videoSrc;
    })
    .finally(() => {
      pendingPreloads.delete(videoSrc);
    });
  pendingPreloads.set(videoSrc, promise);
  return promise;
};

export const getVideoSource = (videoSrc: string): string =>
  preloadedVideoBlobs.get(videoSrc) ?? videoSrc;
