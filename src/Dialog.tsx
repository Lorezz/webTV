import type { ReactNode, RefObject } from "react";

interface DialogProps {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  onClose?: () => void;
  children: ReactNode;
}

// Open it with ref.current.showModal()
export function Dialog({ ref, title, onClose, children }: DialogProps) {
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      className='dialog'
      aria-label={title}
      onClose={onClose}
      // The content covers the whole dialog, so this is a click on the backdrop
      onClick={(event) => event.target === event.currentTarget && close()}
    >
      <div className='dialog-content'>
        <div className='dialog-header'>
          <h2>{title}</h2>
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
        {children}
      </div>
    </dialog>
  );
}
