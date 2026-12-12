import { create } from "zustand";
import { zones } from "@/data/rooms";

// Game state that the HUD renders. Changes rarely (room changes, prompts, panels), unlike
// playerState, which changes every frame and lives outside React.
export interface ViewedPhoto {
  src: string;
  caption: string;
  accent: string;
}

interface GalleryState {
  roomId: string;
  /** Room ids the rover has entered, in the order first visited. */
  visited: string[];
  mapOpen: boolean;
  /** The exhibit the rover is parked in front of, if any. */
  nearExhibit: string | null;
  /** The exhibit whose detail panel is open; driving pauses while it is. */
  openExhibit: string | null;
  /** The photo shown full size; driving pauses while it is. */
  openPhoto: ViewedPhoto | null;
  showPhoto: (photo: ViewedPhoto) => void;
  closePhoto: () => void;
  /** Sound starts on after Enter unless the visitor turned it off last time (remembered). */
  muted: boolean;
  setMuted: (muted: boolean) => void;
  /** The room Tab's auto-drive is heading to. */
  autopilotRoom: string | null;
  enterRoom: (id: string) => void;
  toggleMap: () => void;
  closeMap: () => void;
  setNearExhibit: (id: string | null) => void;
  openPanel: (id: string) => void;
  closePanel: () => void;
  setAutopilotRoom: (id: string | null) => void;
}

export const useGalleryStore = create<GalleryState>((set) => ({
  roomId: zones.lobby.id,
  visited: [],
  mapOpen: false,
  nearExhibit: null,
  openExhibit: null,
  autopilotRoom: null,
  openPhoto: null,
  muted: true,
  setMuted: (muted) => set({ muted }),
  showPhoto: (photo) => set({ openPhoto: photo, mapOpen: false }),
  closePhoto: () => set({ openPhoto: null }),
  enterRoom: (id) =>
    set((state) => ({
      roomId: id,
      visited: state.visited.includes(id) ? state.visited : [...state.visited, id],
    })),
  toggleMap: () => set((state) => ({ mapOpen: !state.mapOpen })),
  closeMap: () => set({ mapOpen: false }),
  setNearExhibit: (id) => set({ nearExhibit: id }),
  openPanel: (id) => set({ openExhibit: id, mapOpen: false }),
  closePanel: () => set({ openExhibit: null }),
  setAutopilotRoom: (id) => set({ autopilotRoom: id }),
}));
