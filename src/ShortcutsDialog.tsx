import type { RefObject } from "react";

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
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      className='shortcuts-dialog'
      aria-labelledby='shortcuts-title'
      // The content covers the whole dialog, so this is a click on the backdrop
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className='shortcuts-content'>
        <div className='shortcuts-header'>
          <h2 id='shortcuts-title'>Keyboard shortcuts</h2>
          <button
            type='button'
            className='icon-button'
            onClick={close}
            aria-label='Close'
            title='Close (Esc)'
          >
            <svg viewBox='0 0 24 24' fill='currentColor'>
              <path d='M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z' />
            </svg>
          </button>
        </div>
        <dl>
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
      </div>
    </dialog>
  );
}
