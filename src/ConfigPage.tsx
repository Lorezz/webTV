import { useEffect, useState } from "react";
import {
  defaultChannels,
  deleteCustomChannels,
  detectSource,
  loadCustomChannels,
  saveCustomChannels,
  type ChannelData,
} from "./channels";

// What is being edited. The ids are also the React keys of the rows
interface DraftVideo {
  id: string;
  src: string;
  title: string;
}
interface DraftChannel {
  id: string;
  name: string;
  videos: DraftVideo[];
}

// crypto.randomUUID is missing when the page is opened over plain http
let lastId = 0;
const newId = () => `custom-${Date.now().toString(36)}-${++lastId}`;

const newVideo = (): DraftVideo => ({ id: newId(), src: "", title: "" });

const toDraft = (channels: ChannelData[]): DraftChannel[] =>
  channels.map(({ id, name, videos }) => ({
    id,
    name,
    videos: videos.map((video) => ({
      id: video.id ?? newId(),
      src: video.src,
      title: video.title ?? "",
    })),
  }));

const isBlank = (video: DraftVideo) => !video.src.trim() && !video.title.trim();

// Rows left blank are dropped
const toData = (draft: DraftChannel[]): ChannelData[] =>
  draft.map(({ id, name, videos }) => ({
    id,
    name: name.trim(),
    videos: videos
      .filter((video) => !isBlank(video))
      .map((video) => ({
        id: video.id,
        source: detectSource(video.src.trim()) ?? undefined,
        src: video.src.trim(),
        title: video.title.trim() || undefined,
      })),
  }));

const isInvalid = (video: DraftVideo) =>
  !isBlank(video) && !detectSource(video.src.trim());

function findProblem(draft: DraftChannel[]): string | null {
  if (draft.some((channel) => !channel.name.trim()))
    return "Not saved: every channel needs a name.";
  if (draft.some((channel) => channel.videos.some(isInvalid)))
    return "Not saved: some video links are not valid.";
  if (draft.every((channel) => channel.videos.every(isBlank)))
    return "Not saved: add at least one video.";
  return null;
}

const moveUp = <T,>(items: T[], index: number): T[] => {
  const moved = [...items];
  [moved[index - 1], moved[index]] = [moved[index], moved[index - 1]];
  return moved;
};

interface RowButtonsProps {
  label: string;
  isFirst: boolean;
  onMoveUp: () => void;
  onDelete: () => void;
}

const RowButtons = ({ label, isFirst, onMoveUp, onDelete }: RowButtonsProps) => (
  <>
    <button
      type='button'
      className='icon-button'
      disabled={isFirst}
      onClick={onMoveUp}
      aria-label={`Move ${label} up`}
      title='Move up'
    >
      <svg viewBox='0 0 24 24' fill='currentColor'>
        <path d='M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z' />
      </svg>
    </button>
    <button
      type='button'
      className='icon-button'
      onClick={onDelete}
      aria-label={`Delete ${label}`}
      title='Delete'
    >
      <svg viewBox='0 0 24 24' fill='currentColor'>
        <path d='M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z' />
      </svg>
    </button>
  </>
);

export function ConfigPage() {
  const [isCustom, setIsCustom] = useState(() => loadCustomChannels() !== null);
  const [draft, setDraft] = useState(() =>
    toDraft(loadCustomChannels() ?? defaultChannels)
  );
  const [isDirty, setIsDirty] = useState(false);
  const [status, setStatus] = useState("");
  // The field of a row just added gets the focus
  const [addedId, setAddedId] = useState("");

  useEffect(() => {
    document.title = "Edit channels - Web TV";
  }, []);

  // Ask before leaving with unsaved changes
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) =>
      event.preventDefault();
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const edit = (channels: DraftChannel[]) => {
    setDraft(channels);
    setIsDirty(true);
    setStatus("");
  };

  const editChannel = (id: string, changes: Partial<DraftChannel>) =>
    edit(
      draft.map((channel) =>
        channel.id === id ? { ...channel, ...changes } : channel
      )
    );

  const editVideo = (
    channel: DraftChannel,
    id: string,
    changes: Partial<DraftVideo>
  ) =>
    editChannel(channel.id, {
      videos: channel.videos.map((video) =>
        video.id === id ? { ...video, ...changes } : video
      ),
    });

  const addChannel = () => {
    const channel = { id: newId(), name: "", videos: [newVideo()] };
    edit([...draft, channel]);
    setAddedId(channel.id);
  };

  const addVideo = (channel: DraftChannel) => {
    const video = newVideo();
    editChannel(channel.id, { videos: [...channel.videos, video] });
    setAddedId(video.id);
  };

  const deleteChannel = (channel: DraftChannel) => {
    const count = channel.videos.filter((video) => !isBlank(video)).length;
    if (
      count > 0 &&
      !confirm(`Delete "${channel.name}" and its videos (${count})?`)
    )
      return;
    edit(draft.filter(({ id }) => id !== channel.id));
  };

  const save = () => {
    const problem = findProblem(draft);
    if (problem) return setStatus(problem);
    const data = toData(draft);
    try {
      saveCustomChannels(data);
    } catch {
      return setStatus("Not saved: the browser's storage is full or blocked.");
    }
    setDraft(toDraft(data));
    setIsCustom(true);
    setIsDirty(false);
    setStatus("Saved.");
  };

  const reset = () => {
    if (!confirm("Delete your channels and go back to the default ones?"))
      return;
    try {
      deleteCustomChannels();
    } catch {
      return setStatus("Not deleted: the browser's storage is blocked.");
    }
    setDraft(toDraft(defaultChannels));
    setIsCustom(false);
    setIsDirty(false);
    setStatus("Back to the default channels.");
  };

  return (
    <div className='config'>
      <main className='config-content'>
        <header className='config-header'>
          <h1>Edit channels</h1>
          <a href='/'>Back to the TV</a>
        </header>
        <p className='config-help'>
          Use a YouTube link, a direct link to a video file, or the path of a
          video on this site, such as /videos/yo/name.mp4. Changes are saved
          only in this browser.
        </p>

        {draft.map((channel, channelIndex) => (
          <section
            key={channel.id}
            className='config-channel'
            aria-label={channel.name || "New channel"}
          >
            <div className='config-row'>
              <input
                className='config-name'
                value={channel.name}
                onChange={(event) =>
                  editChannel(channel.id, { name: event.target.value })
                }
                autoFocus={channel.id === addedId}
                placeholder='Channel name'
                aria-label='Channel name'
              />
              <RowButtons
                label='channel'
                isFirst={channelIndex === 0}
                onMoveUp={() => edit(moveUp(draft, channelIndex))}
                onDelete={() => deleteChannel(channel)}
              />
            </div>
            <ul className='config-videos'>
              {channel.videos.map((video, videoIndex) => (
                <li key={video.id} className='config-row'>
                  <input
                    className='config-src'
                    value={video.src}
                    onChange={(event) =>
                      editVideo(channel, video.id, { src: event.target.value })
                    }
                    autoFocus={video.id === addedId}
                    placeholder='Video link'
                    aria-label='Video link'
                    aria-invalid={isInvalid(video)}
                    inputMode='url'
                    autoCapitalize='none'
                    autoCorrect='off'
                    spellCheck={false}
                  />
                  <input
                    value={video.title}
                    onChange={(event) =>
                      editVideo(channel, video.id, {
                        title: event.target.value,
                      })
                    }
                    placeholder='Title (optional)'
                    aria-label='Video title'
                  />
                  <RowButtons
                    label='video'
                    isFirst={videoIndex === 0}
                    onMoveUp={() =>
                      editChannel(channel.id, {
                        videos: moveUp(channel.videos, videoIndex),
                      })
                    }
                    onDelete={() =>
                      editChannel(channel.id, {
                        videos: channel.videos.filter(
                          ({ id }) => id !== video.id
                        ),
                      })
                    }
                  />
                  {isInvalid(video) && (
                    <p className='config-error'>
                      Not a YouTube video, a video link or a path starting with /
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <button
              type='button'
              className='text-button'
              onClick={() => addVideo(channel)}
            >
              Add video
            </button>
          </section>
        ))}
        <button type='button' className='text-button' onClick={addChannel}>
          Add channel
        </button>

        <footer className='config-footer'>
          <p className='config-status' role='status'>
            {status ||
              (isDirty
                ? "Unsaved changes."
                : isCustom
                  ? "You are using your own channels."
                  : "You are using the default channels.")}
          </p>
          <button
            type='button'
            className='text-button'
            onClick={reset}
            disabled={!isCustom && !isDirty}
          >
            Back to defaults
          </button>
          <button
            type='button'
            className='text-button primary'
            onClick={save}
            disabled={!isDirty}
          >
            Save
          </button>
        </footer>
      </main>
    </div>
  );
}
