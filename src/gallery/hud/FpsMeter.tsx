import { useEffect, useRef } from "react";

// A small frames-per-second readout for checking performance on a real phone: add ?fps to the
// address. Hidden otherwise.

export const showFps = () => new URLSearchParams(window.location.search).has("fps");

const FpsMeter = () => {
  const label = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frames = 0;
    let since = performance.now();
    let worst = 0;
    let last = since;
    let id = requestAnimationFrame(function tick(now) {
      frames++;
      worst = Math.max(worst, now - last);
      last = now;
      if (now - since >= 1000) {
        const canvas = document.querySelector("canvas");
        const size = canvas ? ` · ${canvas.width}×${canvas.height}` : "";
        if (label.current) label.current.textContent = `${Math.round((frames * 1000) / (now - since))} fps · worst ${Math.round(worst)} ms${size}`;
        frames = 0;
        worst = 0;
        since = now;
      }
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <div
      ref={label}
      className="pointer-events-none fixed left-1/2 top-[max(0.5em,env(safe-area-inset-top))] z-50 -translate-x-1/2 rounded bg-black/70 px-2 py-0.5 font-mono text-[12px] text-white"
    >
      … fps
    </div>
  );
};

export default FpsMeter;
