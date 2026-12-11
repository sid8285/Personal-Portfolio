import { useEffect } from "react";
import { rooms, zones } from "@/data/rooms";
import { bounds, placedRooms } from "../layout";
import { useGalleryStore } from "../store";
import MapView from "./MapView";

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
      className="pointer-events-none absolute left-6 top-6 min-w-[240px] rounded-2xl border-2 border-arcade-ink bg-white/95 px-5 py-3.5 shadow-[0_4px_0_#1B1F33]"
      aria-live="polite"
    >
      <div className="flex items-center gap-2 font-arcade text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: accent }}>
        <span className="inline-block h-2.5 w-2.5 rounded-full border border-arcade-ink" style={{ background: accent }} />
        {label}
      </div>
      <div className="mt-1 font-display text-2xl font-bold leading-tight text-arcade-ink">{name}</div>
      <div className="font-arcade text-[13px] text-arcade-slate">{subtitle}</div>
      <div className="mt-2 font-arcade text-[11px] text-arcade-slate">
        {visitedCount} of {rooms.length} rooms visited
      </div>
    </div>
  );
};

const Hud = () => {
  const roomId = useGalleryStore((state) => state.roomId);
  const visited = useGalleryStore((state) => state.visited);
  const mapOpen = useGalleryStore((state) => state.mapOpen);
  const visitedRooms = visited.filter((id) => rooms.some((room) => room.id === id));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const { toggleMap, closeMap } = useGalleryStore.getState();
      if (event.code === "KeyM") toggleMap();
      if (event.code === "Escape") closeMap();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <RoomCard roomId={roomId} visitedCount={visitedRooms.length} />

      {/* Minimap. */}
      <button
        type="button"
        onClick={() => useGalleryStore.getState().toggleMap()}
        className="absolute right-6 top-6 h-[184px] w-[184px] overflow-hidden rounded-2xl border-2 border-arcade-ink bg-arcade-slate shadow-[0_4px_0_#1B1F33]"
        aria-label="Open the full map (M)"
      >
        <MapView mode="mini" currentRoom={roomId} visited={visited} />
        <span className="absolute bottom-1.5 right-2 rounded-md bg-arcade-ink/80 px-1.5 py-0.5 font-arcade text-[10px] font-bold text-white">
          M · map
        </span>
      </button>

      {/* Full map. */}
      {mapOpen && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-arcade-void/70 p-8"
          onClick={() => useGalleryStore.getState().closeMap()}
          role="dialog"
          aria-label="Gallery map"
        >
          <div
            className="flex h-full max-h-[760px] flex-col rounded-3xl border-2 border-arcade-ink bg-arcade-sand p-5 shadow-[0_6px_0_#1B1F33]"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-baseline justify-between gap-6 px-1">
              <h2 className="font-display text-xl font-bold text-arcade-ink">Gallery map</h2>
              <span className="font-arcade text-xs text-arcade-slate">M or Esc to close</span>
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

      <div className="pointer-events-none absolute bottom-7 left-8 flex gap-5 rounded-xl border-2 border-arcade-ink bg-white/90 px-4 py-2.5 font-arcade text-[13px] text-arcade-ink">
        <span>
          <b>WASD / arrows</b> drive
        </span>
        <span>
          <b>M</b> map
        </span>
      </div>
    </>
  );
};

export default Hud;
