import { useRef, useState, type RefObject } from "react";
import { Dialog } from "./Dialog";

interface ShareDialogProps {
  ref: RefObject<HTMLDialogElement | null>;
  title: string;
  url: string;
}

export function ShareDialog({ ref, title, url }: ShareDialogProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copyLabel, setCopyLabel] = useState("Copy");

  const copy = async () => {
    try {
      // Missing on plain http, e.g. when opened from a phone on the local network
      if (navigator.clipboard) await navigator.clipboard.writeText(url);
      else {
        inputRef.current?.select();
        if (!document.execCommand("copy")) throw new Error("Copy refused");
      }
      setCopyLabel("Copied");
    } catch (error) {
      console.warn(error);
      inputRef.current?.select(); // Ready to be copied by hand
      setCopyLabel("Copy failed");
    }
  };

  const share = () =>
    navigator.share({ title, url }).catch((error: DOMException) => {
      if (error.name !== "AbortError") console.warn(error);
    });

  return (
    <Dialog
      ref={ref}
      title='Share video'
      onClose={() => setCopyLabel("Copy")}
    >
      <p className='share-title'>{title}</p>
      <input
        ref={inputRef}
        className='share-url'
        aria-label='Video URL'
        value={url}
        readOnly
        onFocus={(event) => event.target.select()}
      />
      <div className='share-actions'>
        <button type='button' className='text-button' onClick={copy}>
          <span role='status'>{copyLabel}</span>
        </button>
        {/* The system share sheet, where there is one */}
        {"share" in navigator && (
          <button type='button' className='text-button' onClick={share}>
            Share…
          </button>
        )}
      </div>
    </Dialog>
  );
}
