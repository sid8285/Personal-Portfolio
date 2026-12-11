import RoverArt from "./RoverArt";

interface TitleScreenProps {
  /** True once the 3D world's code has downloaded. */
  ready: boolean;
  onStart: () => void;
  onClassic: () => void;
}

const controls = [
  { key: "WASD", action: "drive" },
  { key: "E", action: "view exhibit" },
  { key: "M", action: "map" },
  { key: "Tab", action: "auto-drive to next room" },
];

const TitleScreen = ({ ready, onStart, onClassic }: TitleScreenProps) => (
  <main className="relative flex min-h-screen flex-col overflow-hidden bg-arcade-void font-arcade text-white">
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center gap-12 px-8 py-16 lg:flex-row lg:justify-between">
      <div className="flex max-w-xl flex-col gap-6">
        <span className="text-[13px] font-bold tracking-[0.2em] text-arcade-peach">
          THE SIDDHANT SRIVASTAVA COLLECTION
        </span>
        <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl">
          Take the rover for a spin.
        </h1>
        <p className="text-lg leading-relaxed text-arcade-haze">
          Drive through a gallery of themed rooms, one for each job, project and chapter of my story. Roll up to
          any frame to read the details.
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={onStart}
            disabled={!ready}
            className="h-[60px] rounded-2xl border-[3px] border-arcade-ink bg-arcade-rover px-8 font-display text-xl font-bold text-arcade-ink shadow-[0_6px_0_#0F1222] transition-transform enabled:hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
          >
            Start driving
          </button>
          <button
            onClick={onClassic}
            className="h-[60px] rounded-2xl border-[3px] border-white px-7 font-semibold text-white transition-colors hover:bg-white/10"
          >
            Classic site
          </button>
        </div>

        <div className="flex w-full max-w-sm flex-col gap-2" aria-live="polite">
          <div className="h-2.5 overflow-hidden rounded-full bg-arcade-slate">
            <div
              className={`h-full rounded-full bg-arcade-mint transition-all duration-700 ${ready ? "w-full" : "w-2/3 animate-pulse"}`}
            />
          </div>
          <span className="text-[13px] text-arcade-haze">{ready ? "Rover charged. Ready to go!" : "Charging the rover…"}</span>
        </div>
      </div>

      <div className="relative w-full max-w-md">
        <div className="absolute inset-x-6 bottom-6 h-1/2 -skew-y-12 rounded-3xl bg-arcade-sand/90" aria-hidden="true" />
        <RoverArt className="relative w-full drop-shadow-xl" />
      </div>
    </div>

    <footer className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-7 gap-y-3 px-8 pb-12 text-sm text-arcade-haze">
      {controls.map(({ key, action }) => (
        <span key={key} className="flex items-center gap-2">
          <kbd className="rounded-md bg-white px-2 py-0.5 text-xs font-bold text-arcade-ink">{key}</kbd>
          {action}
        </span>
      ))}
      <span>Sound starts muted</span>
    </footer>
  </main>
);

export default TitleScreen;
