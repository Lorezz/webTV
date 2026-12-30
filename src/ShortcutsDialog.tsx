import type { RefObject } from "react";
import { Dialog } from "./Dialog";

const SHORTCUTS: { keys: string[]; action: string }[] = [
  { keys: ["Space", "K"], action: "Play / pause" },
  { keys: ["←", "→"], action: "Previous / next video" },
  { keys: ["↑", "↓"], action: "Previous / next channel" },
  { keys: ["J", "L"], action: "Back / forward 10 seconds" },
  { keys: ["0", "–", "9"], action: "Jump to 0% – 90% of the video" },
  { keys: ["<", ">"], action: "Slower / faster" },
  { keys: ["C"], action: "Subtitles (YouTube only)" },
  { keys: ["M"], action: "Mute / unmute" },
  { keys: ["F"], action: "Fullscreen" },
  { keys: ["?"], action: "Show / hide this list" },
];

export function ShortcutsDialog({
  ref,
}: {
  ref: RefObject<HTMLDialogElement | null>;
}) {
  return (
    <Dialog ref={ref} title='Keyboard shortcuts'>
      <dl className='shortcuts'>
        {SHORTCUTS.map(({ keys, action }) => (
          <div key={action}>
            <dt>
              {keys.map((key) =>
                key === "–" ? key : <kbd key={key}>{key}</kbd>
              )}
            </dt>
            <dd>{action}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
