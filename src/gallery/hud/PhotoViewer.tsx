import { useEffect, useRef } from "react";
import type { ViewedPhoto } from "../store";

// A photo shown large over the gallery, like a print pinned up close. E, Esc or a click closes it.

const PhotoViewer = ({ photo, onClose }: { photo: ViewedPhoto; onClose: () => void }) => {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => closeButton.current?.focus(), [photo]);

  return (
    <div
      className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-arcade-void/75 p-[2em] animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={photo.caption}
    >
      <figure
        className="flex max-h-full -rotate-1 flex-col items-center rounded-[0.4em] bg-white p-[0.8em] pb-[0.4em] shadow-[0_0.6em_2em_rgba(0,0,0,0.45)] animate-in zoom-in-95 duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        <img src={photo.src} alt={photo.caption} className="max-h-[calc(100vh-11em)] w-auto max-w-[80vw] rounded-[0.2em] object-contain" />
        <figcaption className="mt-[0.5em] flex w-full items-center justify-between gap-[1.5em] px-[0.2em]">
          <span className="font-sketch text-[1.8em] font-bold leading-none text-arcade-ink">{photo.caption}</span>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-[0.6em] border-2 border-arcade-ink px-[0.8em] py-[0.25em] font-arcade text-[0.85em] font-semibold text-arcade-ink shadow-[0_0.2em_0_#1B1F33]"
            style={{ background: `${photo.accent}33` }}
          >
            Close · E
          </button>
        </figcaption>
      </figure>
    </div>
  );
};

export default PhotoViewer;
