import { useEffect } from "react";
import { rooms, zones } from "@/data/rooms";
import { bounds, placedRooms } from "../layout";
import { useGalleryStore } from "../store";
import MapView from "./MapView";
import ExhibitPanel from "./ExhibitPanel";
import { exhibitById } from "../exhibitLayout";
import { interactableById } from "../interactables";
import { autopilotRoomName } from "../player/pilot";
import { isTouchDevice } from "../player/touchInput";
import { doTrick, closeTop, nextRoom, primaryAction, toggleSound } from "../actions";
import TouchControls from "./TouchControls";

const touch = isTouchDevice();

/** Speaker on / off, top right beside the minimap. Its own text is 0.85em, so its offsets are in
 * those smaller units: 17em ≈ 14.4 HUD em, clear of the 12em minimap at 1.4em from the edge. */
const SoundButton = () => {
  const muted = useGalleryStore((state) => state.muted);
  const covered = useGalleryStore((state) => state.openExhibit !== null || state.mapOpen);
  if (covered) return null;
  return (
    <button
      type="button"
      onClick={toggleSound}
      aria-pressed={!muted}
      aria-label={muted ? "Turn sound on (N)" : "Turn sound off (N)"}
      className="pointer-events-auto absolute right-[1.65em] top-[12em] flex h-[3em] items-center gap-[0.45em] rounded-[0.9em] border-2 border-arcade-ink bg-white px-[0.8em] font-arcade text-[0.85em] font-semibold text-arcade-ink shadow-[0_0.25em_0_#1B1F33] sm:right-[17em] sm:top-[1.65em]"
    >
      <svg viewBox="0 0 24 24" className="h-[1.3em] w-[1.3em]" aria-hidden="true">
        <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
        {muted ? (
          <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        ) : (
          <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
        )}
      </svg>
      {/* Icon only on phones. */}
      <span className="hidden sm:inline">{muted ? "Sound off" : "Sound on"}</span>
    </button>
  );
};
import { HUD_FONT_SIZE, SAFE_AREA } from "./scale";
import PhotoViewer from "./PhotoViewer";

// Everything drawn over the 3D view. Real DOM, so it's readable by screen readers.

const zoneList = Object.values(zones);

const RoomCard = ({ roomId, visitedCount }: { roomId: string; visitedCount: number }) => {
  const placed = placedRooms.find((room) => room.def.id === roomId);
  const zone = zoneList.find((z) => z.id === roomId);
  const name = placed?.def.name ?? zone?.name ?? "";
  const subtitle = placed?.def.subtitle ?? zone?.subtitle ?? "";
  const accent = placed?.def.accent ?? zone?.accent ?? "#3A4060";
  const label = placed ? `Room ${placed.number} of ${rooms.length}` : "Main Hall";

  return (
    <div
      className="absolute left-[1.4em] top-[1.4em] max-w-[calc(100%-12em)] rounded-[1em] border-2 border-arcade-ink bg-white/95 px-[1em] py-[0.7em] shadow-[0_0.25em_0_#1B1F33] sm:min-w-[16em] sm:max-w-[24em] sm:px-[1.25em] sm:py-[0.9em]"
      aria-live="polite"
    >
      <div className="flex items-center gap-[0.5em] font-arcade text-[0.7em] font-bold uppercase tracking-[0.14em]" style={{ color: accent }}>
        <span className="inline-block h-[0.85em] w-[0.85em] rounded-full border border-arcade-ink" style={{ background: accent }} />
        {label}
      </div>
      <div className="mt-[0.2em] font-display text-[1.25em] font-bold leading-tight text-arcade-ink sm:text-[1.5em]">{name}</div>
      <div className="font-arcade text-[0.85em] text-arcade-slate">{subtitle}</div>
      {/* Phones keep the card short: the count is on the full map anyway. */}
      <div className="mt-[0.6em] hidden font-arcade text-[0.7em] text-arcade-slate sm:block">
        {visitedCount} of {rooms.length} rooms visited
      </div>
    </div>
  );
};

const Hud = () => {
  const roomId = useGalleryStore((state) => state.roomId);
  const visited = useGalleryStore((state) => state.visited);
  const mapOpen = useGalleryStore((state) => state.mapOpen);
  const nearId = useGalleryStore((state) => state.nearExhibit);
  const near = exhibitById(nearId);
  const link = interactableById(nearId);
  const open = exhibitById(useGalleryStore((state) => state.openExhibit));
  const photo = useGalleryStore((state) => state.openPhoto);
  const autopilotRoom = useGalleryStore((state) => state.autopilotRoom);
  // The word on the touch action button (and in the prompt on touch devices).
  const actionLabel = link ? (link.kind === "email" ? "Email" : link.verb) : near ? "View" : null;
  const visitedRooms = visited.filter((id) => rooms.some((room) => room.id === id));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Typing in a field (the guestbook's name box) isn't a shortcut; only Esc still closes.
      const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
      if (typing && event.code !== "Escape") return;
      const store = useGalleryStore.getState();
      // Tab would otherwise move keyboard focus around the page.
      if (event.code === "Tab" && !store.openExhibit) event.preventDefault();
      if (event.repeat) return;
      // While a photo is up, E or Esc closes it and nothing else happens.
      if (store.openPhoto) {
        if (event.code === "KeyE" || event.code === "Escape") closeTop();
        return;
      }
      switch (event.code) {
        case "KeyM":
          store.toggleMap();
          break;
        case "KeyE":
          primaryAction();
          break;
        case "Tab":
          nextRoom();
          break;
        case "Escape":
          closeTop();
          break;
        case "KeyN":
          toggleSound();
          break;
        case "KeyT":
          doTrick();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="pointer-events-none absolute" style={{ fontSize: HUD_FONT_SIZE, ...SAFE_AREA }}>
      <RoomCard roomId={roomId} visitedCount={visitedRooms.length} />

      {/* Minimap (hidden while a panel covers that side of the screen). */}
      <button
        hidden={open !== null}
        type="button"
        onClick={() => useGalleryStore.getState().toggleMap()}
        className="pointer-events-auto absolute right-[1.4em] top-[1.4em] h-[8em] w-[8em] overflow-hidden sm:h-[12em] sm:w-[12em] rounded-[1em] border-2 border-arcade-ink bg-arcade-slate shadow-[0_0.25em_0_#1B1F33]"
        aria-label="Open the full map (M)"
      >
        <MapView mode="mini" currentRoom={roomId} visited={visited} />
        <span className="absolute bottom-[0.6em] right-[0.7em] rounded-[0.4em] bg-arcade-ink/80 px-[0.5em] py-[0.15em] font-arcade text-[0.65em] font-bold text-white">
          M · map
        </span>
      </button>

      {/* Full map. */}
      {mapOpen && (
        <div
          className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-arcade-void/70 p-[2em]"
          onClick={() => useGalleryStore.getState().closeMap()}
          role="dialog"
          aria-label="Gallery map"
        >
          <div
            className="flex h-full flex-col rounded-[1.4em] border-2 border-arcade-ink bg-arcade-sand p-[1.2em] shadow-[0_0.35em_0_#1B1F33]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-[0.75em] flex items-baseline justify-between gap-[1.5em] px-[0.25em]">
              <h2 className="font-display text-[1.25em] font-bold text-arcade-ink">Gallery map</h2>
              <span className="font-arcade text-[0.75em] text-arcade-slate">{touch ? "Tap outside to close" : "M or Esc to close"}</span>
            </div>
            <div
              className="min-h-0 flex-1"
              style={{ aspectRatio: `${bounds.maxX - bounds.minX + 6} / ${bounds.maxZ - bounds.minZ + 6}` }}
            >
              <MapView mode="full" currentRoom={roomId} visited={visited} />
            </div>
          </div>
        </div>
      )}

      {/* Prompts: what E does here, or where auto-drive is heading. */}
      {!open && !photo && (autopilotRoom || near || link) && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 animate-in fade-in slide-in-from-bottom-2 duration-200 ${touch ? "bottom-[11.6em] w-max max-w-[calc(100%-2.8em)]" : "bottom-[5.2em]"}`}
        >
          {autopilotRoom ? (
            touch ? (
              <div className="rounded-full border-2 border-arcade-ink bg-arcade-ink px-[1em] py-[0.4em] text-center font-arcade text-[0.95em] text-white">
                Heading to <b className="text-arcade-peach">{autopilotRoomName(autopilotRoom)}</b>
              </div>
            ) : (
            <div className="rounded-[0.9em] border-2 border-arcade-ink bg-arcade-ink px-[1.1em] py-[0.6em] font-arcade text-[0.95em] text-white shadow-[0_0.25em_0_#000]">
              Heading to <b className="text-arcade-peach">{autopilotRoomName(autopilotRoom)}</b>
              <span className="text-white/70"> · any move key takes over</span>
            </div>
            )
          ) : touch ? (
            // Phones: just what the action button will open; the button itself says how.
            <div className="flex items-center gap-[0.5em] rounded-full border-2 border-arcade-ink bg-white px-[1em] py-[0.4em] font-arcade text-[1em] text-arcade-ink shadow-[0_0.2em_0_#1B1F33]">
              <span className="inline-block h-[0.7em] w-[0.7em] shrink-0 rounded-full border border-arcade-ink" style={{ background: (link ?? near)?.accent }} />
              <span className="truncate">
                {link ? link.verb : "View"} <b>{(link ?? near)?.title}</b>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-[0.8em] rounded-[1em] border-[3px] border-arcade-ink bg-white px-[1.2em] py-[0.7em] font-arcade text-[1.45em] shadow-[0_0.22em_0_#1B1F33]">
              <kbd
                className="animate-pulse rounded-[0.4em] border-2 border-arcade-ink px-[0.6em] py-[0.05em] font-display text-[1.15em] font-bold text-white"
                style={{ background: (link ?? near)?.accent }}
              >
                E
              </kbd>
              <span className="flex flex-col leading-tight text-arcade-ink">
                <span>
                  {link ? link.verb : "View"} <b>{(link ?? near)?.title}</b>
                </span>
                <span className="text-[0.62em] text-arcade-ink/60">
                  {link ? `Press E · ${link.hint}` : "Press E to learn more"}
                </span>
              </span>
            </div>
          )}
        </div>
      )}

      {photo && <PhotoViewer photo={photo} onClose={() => useGalleryStore.getState().closePhoto()} />}

      {open && <ExhibitPanel exhibit={open} onClose={() => useGalleryStore.getState().closePanel()} />}

      <SoundButton />

      {touch ? (
        <TouchControls actionLabel={actionLabel} actionAccent={(link ?? near)?.accent} />
      ) : (
        <div className="absolute bottom-[1.6em] left-[1.8em] flex gap-[1.2em] rounded-[0.75em] border-2 border-arcade-ink bg-white/90 px-[1em] py-[0.6em] font-arcade text-[0.85em] text-arcade-ink">
          <span>
            <b>WASD / arrows</b> walk
          </span>
          <span>
            <b>E</b> view
          </span>
          <span>
            <b>Tab</b> next room
          </span>
          <span>
            <b>M</b> map
          </span>
          <span>
            <b>N</b> sound
          </span>
          <span>
            <b>T</b> trick
          </span>
        </div>
      )}
    </div>
  );
};

export default Hud;
